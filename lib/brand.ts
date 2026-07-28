/** Default product name — set SITE_NAME / NEXT_PUBLIC_SITE_NAME in .env */
export function getDefaultSiteName(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_NAME ||
    process.env.SITE_NAME ||
    "Support"
  );
}

/** Use env-based name when DB still has the old template default */
export function resolveSiteName(stored: string | null | undefined): string {
  const custom = getDefaultSiteName();
  if (!stored || stored.toLowerCase() === "laconai") return custom;
  return stored;
}
