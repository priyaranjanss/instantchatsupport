import crypto from "crypto";
import path from "path";
import { isEphemeralDiskHost } from "@/lib/runtime-host";

const FILE_SEG = /^[A-Za-z0-9._-]+$/;

export function getUploadDir(): string {
  if (process.env.UPLOAD_DIR) {
    return path.resolve(/* turbopackIgnore: true */ process.env.UPLOAD_DIR);
  }
  // Serverless disks other than Vercel can accept a file, but only under /tmp,
  // and only until that instance is replaced.
  if (isEphemeralDiskHost()) {
    return path.resolve(/* turbopackIgnore: true */ "/tmp/ics-uploads");
  }
  return path.resolve(/* turbopackIgnore: true */ process.cwd(), "storage/uploads");
}

function signingSecret(): string {
  return process.env.UPLOAD_SIGNING_SECRET || process.env.JWT_SECRET || "";
}

function ttlSeconds(): number {
  const n = parseInt(process.env.UPLOAD_URL_TTL_SECONDS || "", 10);
  return Number.isFinite(n) && n > 0 ? n : 3600;
}

function hmac(file: string, exp: string | number): string {
  return crypto
    .createHmac("sha256", signingSecret())
    .update(`${file}|${exp}`)
    .digest("hex");
}

/** Extracts the bare filename from /uploads/x, /api/uploads/x (with query) or a plain name. */
export function extractUploadFile(ref: string | null | undefined): string | null {
  if (!ref) return null;
  const withoutQuery = ref.split("?")[0];
  const name = withoutQuery.substring(withoutQuery.lastIndexOf("/") + 1);
  if (!name || !FILE_SEG.test(name) || name.includes("..")) return null;
  return name;
}

/** Canonical stored form for DB references. */
export function canonicalUploadUrl(ref: string | null | undefined): string | null {
  const file = extractUploadFile(ref);
  return file ? `/uploads/${file}` : null;
}

/** Wraps any upload reference (stored or signed) into a fresh signed URL. */
export function signUploadUrl(ref: string | null | undefined): string | null {
  const file = extractUploadFile(ref);
  if (!file) return null;
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds();
  return `/api/uploads/${file}?exp=${exp}&sig=${hmac(file, exp)}`;
}

export function verifyUploadSig(file: string, expRaw: string, sig: string): boolean {
  const exp = Number(expRaw);
  if (!Number.isFinite(exp) || exp * 1000 < Date.now()) return false;
  if (!FILE_SEG.test(file)) return false;
  const expected = Buffer.from(hmac(file, expRaw));
  const given = Buffer.from(sig);
  return expected.length === given.length && crypto.timingSafeEqual(expected, given);
}

/** Rewrites every /uploads/<file> occurrence inside free text (HTML/email bodies). */
export function rewriteStoredUploadRefs(text: string | null | undefined): string | null | undefined {
  if (!text || typeof text !== "string") return text;
  if (!text.includes("/uploads/")) return text;
  return text.replace(/\/uploads\/([A-Za-z0-9._-]+)/g, (_m, file: string) => signUploadUrl(file) || _m);
}
