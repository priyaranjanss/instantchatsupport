import dns from "dns";
import http from "http";
import https from "https";
import net from "net";
import zlib from "zlib";
import type { Readable } from "stream";

/** Server-side fetch for user-supplied URLs: blocks private/internal targets at connect time. */

const blocked = new net.BlockList();
for (const [address, prefix] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
] as const) {
  blocked.addSubnet(address, prefix, "ipv4");
}
// IPv4-mapped IPv6 (::ffff:a.b.c.d) is matched against the IPv4 rules by BlockList itself.
for (const [address, prefix] of [
  ["::", 128],
  ["::1", 128],
  ["64:ff9b::", 96],
  ["100::", 64],
  ["2001:db8::", 32],
  ["fc00::", 7],
  ["fe80::", 10],
  ["ff00::", 8],
] as const) {
  blocked.addSubnet(address, prefix, "ipv6");
}

export function isBlockedAddress(ip: string) {
  const family = net.isIP(ip);
  if (family === 0) return true;
  return blocked.check(ip, family === 4 ? "ipv4" : "ipv6");
}

export class UnsafeUrlError extends Error {}

type LookupCallback = (
  err: NodeJS.ErrnoException | null,
  address: string | dns.LookupAddress[],
  family?: number
) => void;

function safeLookup(hostname: string, options: dns.LookupOptions, callback: LookupCallback) {
  dns.lookup(hostname, { ...options, all: true }, (err, addresses) => {
    if (err) return callback(err, "");
    const allowed = addresses.filter((entry) => !isBlockedAddress(entry.address));
    if (allowed.length === 0) {
      return callback(new UnsafeUrlError("URL resolves to a private or internal address"), "");
    }
    if (options.all) return callback(null, allowed);
    callback(null, allowed[0].address, allowed[0].family);
  });
}

export function assertPublicUrl(raw: string, { httpsOnly = false } = {}) {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new UnsafeUrlError("URL is invalid");
  }
  if (url.protocol !== "https:" && (httpsOnly || url.protocol !== "http:")) {
    throw new UnsafeUrlError(httpsOnly ? "URL must use HTTPS" : "URL must use HTTP or HTTPS");
  }
  if (url.username || url.password) {
    throw new UnsafeUrlError("URL must not contain credentials");
  }
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (net.isIP(host) && isBlockedAddress(host)) {
    throw new UnsafeUrlError("URL cannot target a private or internal address");
  }
  return url;
}

export interface SafeFetchOptions {
  method?: string;
  headers?: Record<string, string>;
  body?: string;
  timeoutMs?: number;
  maxBytes?: number;
  maxRedirects?: number;
  httpsOnly?: boolean;
}

export interface SafeFetchResponse {
  url: string;
  status: number;
  ok: boolean;
  headers: http.IncomingHttpHeaders;
  text: string;
}

function decode(res: http.IncomingMessage): Readable {
  switch (String(res.headers["content-encoding"] || "").toLowerCase()) {
    case "gzip":
      return res.pipe(zlib.createGunzip());
    case "deflate":
      return res.pipe(zlib.createInflate());
    case "br":
      return res.pipe(zlib.createBrotliDecompress());
    default:
      return res;
  }
}

function requestOnce(
  url: URL,
  opts: Required<Pick<SafeFetchOptions, "method" | "timeoutMs" | "maxBytes">> & SafeFetchOptions
): Promise<SafeFetchResponse> {
  return new Promise((resolve, reject) => {
    const client = url.protocol === "https:" ? https : http;
    const req = client.request(
      url,
      {
        method: opts.method,
        headers: { "accept-encoding": "gzip, deflate, br", ...opts.headers },
        lookup: safeLookup as unknown as net.LookupFunction,
        timeout: opts.timeoutMs,
      },
      (res) => {
        const status = res.statusCode || 0;
        const isRedirect = status >= 300 && status < 400 && res.headers.location;
        if (isRedirect) {
          res.resume();
          return resolve({ url: url.toString(), status, ok: false, headers: res.headers, text: "" });
        }

        const stream = decode(res);
        const chunks: Buffer[] = [];
        let size = 0;
        stream.on("data", (chunk: Buffer) => {
          size += chunk.length;
          if (size > opts.maxBytes) {
            req.destroy();
            stream.destroy();
            reject(new Error("Response is too large"));
            return;
          }
          chunks.push(chunk);
        });
        stream.on("end", () =>
          resolve({
            url: url.toString(),
            status,
            ok: status >= 200 && status < 300,
            headers: res.headers,
            text: Buffer.concat(chunks).toString("utf8"),
          })
        );
        stream.on("error", reject);
      }
    );
    req.on("timeout", () => req.destroy(new Error("Request timed out")));
    req.on("error", reject);
    if (opts.body !== undefined) req.write(opts.body);
    req.end();
  });
}

export async function safeFetch(
  rawUrl: string,
  options: SafeFetchOptions = {}
): Promise<SafeFetchResponse> {
  const opts = {
    ...options,
    method: (options.method || "GET").toUpperCase(),
    timeoutMs: options.timeoutMs ?? 10_000,
    maxBytes: options.maxBytes ?? 5 * 1024 * 1024,
  };
  const maxRedirects = options.maxRedirects ?? 0;
  let url = assertPublicUrl(rawUrl, { httpsOnly: options.httpsOnly });

  for (let hop = 0; ; hop++) {
    const response = await requestOnce(url, opts);
    const location = response.headers.location;
    if (!(response.status >= 300 && response.status < 400 && location) || hop >= maxRedirects) {
      return response;
    }
    url = assertPublicUrl(new URL(location, url).toString(), { httpsOnly: options.httpsOnly });
    if (response.status === 303 || ((response.status === 301 || response.status === 302) && opts.method === "POST")) {
      opts.method = "GET";
      opts.body = undefined;
    }
  }
}
