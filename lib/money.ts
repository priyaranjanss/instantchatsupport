/** Rupees with Indian grouping. Shared by Leads, Analytics, and the operator dashboard. */
export function formatInr(value?: number | null): string {
  const amount = typeof value === "number" && Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}
