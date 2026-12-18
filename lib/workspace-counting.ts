/*
 * Which workspaces count as real customers in the super admin numbers.
 *
 * A super admin can mark any customer workspace as testing (left out of every
 * count) or real (counted). Super admin accounts are always testing and their
 * setting cannot be changed. A workspace nobody has marked counts as real.
 *
 * Pure functions only, so tests can run without a database.
 */

const SUPER_ADMIN_ROLE = "SUPER_ADMIN";

export type CountableWorkspace = {
  role: string;
  excludedFromCounts?: boolean | null;
};

/** True when the workspace counts as a real customer in platform numbers. */
export function countsAsReal(workspace: CountableWorkspace): boolean {
  if (workspace.role === SUPER_ADMIN_ROLE) return false;
  return workspace.excludedFromCounts !== true;
}

/** Super admin accounts are always testing; every other workspace can be switched. */
export function canChangeCounting(workspace: Pick<CountableWorkspace, "role">): boolean {
  return workspace.role !== SUPER_ADMIN_ROLE;
}

export type PayingSubscriptionLike = {
  plan?: string | null;
  status?: string | null;
  currentPeriodEnd?: Date | string | null;
  razorpayPaymentId?: string | null;
};

/**
 * A paying customer is on a paid plan that was paid through Razorpay and is
 * still running. Free plans, no-card trials and ended plans are not paying.
 */
export function isPayingSubscription(
  subscription: PayingSubscriptionLike | null | undefined,
  now: number = Date.now()
): boolean {
  if (!subscription) return false;
  if (!subscription.plan || subscription.plan === "FREE") return false;
  if (!subscription.razorpayPaymentId) return false;
  const end = subscription.currentPeriodEnd ? new Date(subscription.currentPeriodEnd).getTime() : null;
  if (end !== null && now > end) return false;
  if (subscription.status === "ACTIVE") return true;
  // A cancelled paid plan keeps its access, and its payment, until the period ends.
  return subscription.status === "CANCELED" && end !== null;
}

/** Parses the counting switch from a request body. Returns null when it is missing or not a boolean. */
export function parseCountingUpdate(body: unknown): { countAsReal: boolean } | null {
  if (!body || typeof body !== "object") return null;
  const value = (body as { countAsReal?: unknown }).countAsReal;
  return typeof value === "boolean" ? { countAsReal: value } : null;
}
