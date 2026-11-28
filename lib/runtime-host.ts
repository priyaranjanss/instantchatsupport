/** Vercel is the production host. Its deployment filesystem is read-only. */
export function isVercelHost(): boolean {
  return Boolean(process.env.VERCEL);
}

/**
 * Netlify functions, and other Lambda hosts, can write under /tmp only.
 * That directory belongs to one instance and is cleared when the instance
 * goes away, so a file saved there is not a durable upload.
 */
export function isEphemeralDiskHost(): boolean {
  if (isVercelHost()) return false;
  return Boolean(process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME);
}
