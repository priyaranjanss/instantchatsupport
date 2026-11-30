import crypto from "crypto";

/**
 * Encrypts small secrets (store API passwords) before they are saved.
 *
 * Key: STORE_CREDENTIALS_KEY if set (any string; it is hashed to 32 bytes),
 * otherwise a key derived from JWT_SECRET so existing deployments keep working.
 * Values saved before encryption was added have no prefix and are returned as-is.
 */

const PREFIX = "enc:v1:";

function key(): Buffer {
  const source = process.env.STORE_CREDENTIALS_KEY || process.env.JWT_SECRET;
  if (!source) throw new Error("STORE_CREDENTIALS_KEY or JWT_SECRET must be set to store credentials");
  return crypto.createHash("sha256").update(`ics-store-credentials:${source}`).digest();
}

export function sealSecret(plain: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key(), iv);
  const body = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return PREFIX + Buffer.concat([iv, tag, body]).toString("base64");
}

export function openSecret(stored: string | null | undefined): string | null {
  if (!stored) return null;
  if (!stored.startsWith(PREFIX)) return stored;
  try {
    const raw = Buffer.from(stored.slice(PREFIX.length), "base64");
    const decipher = crypto.createDecipheriv("aes-256-gcm", key(), raw.subarray(0, 12));
    decipher.setAuthTag(raw.subarray(12, 28));
    return Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}
