import Stripe from "stripe";

/**
 * Shared Stripe client — requires STRIPE_SECRET_KEY from env (no hardcoded fallbacks).
 */
export function getStripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    throw new Error(
      "STRIPE_SECRET_KEY is not configured. Set it in your environment variables."
    );
  }
  return new Stripe(key, {
    apiVersion: "2023-10-16",
  });
}
