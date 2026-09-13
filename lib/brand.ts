/** Default product name — set SITE_NAME / NEXT_PUBLIC_SITE_NAME in .env */
export function getDefaultSiteName(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_NAME ||
    process.env.SITE_NAME ||
    "ICS"
  );
}

/** Use env-based default only when DB value is empty */
export function resolveSiteName(stored: string | null | undefined): string {
  if (!stored || stored === "LaconAI") return getDefaultSiteName();
  return stored;
}
