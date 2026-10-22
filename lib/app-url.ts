export function getAppUrl(): string {
  const url = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, "");
  if (!url) {
    throw new Error(
      "NEXT_PUBLIC_APP_URL is not set. Add it to .env as a full origin, e.g. http://localhost:3000"
    );
  }
  return url;
}
