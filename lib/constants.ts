// Trial ve Plan Sabitleri
export const TRIAL_DAYS = parseInt(process.env.TRIAL_DAYS || "14");
export const TRIAL_ENABLED = process.env.TRIAL_ENABLED !== "false"; // Default true

// Plan Seviyeleri
export const PLAN_LEVELS = {
    FREE: 0,
    STARTER: 1,
    PROFESSIONAL: 2,
    ENTERPRISE: 3,
} as const;

// Stripe Price IDs — must be set via env (no shared hardcoded IDs)
export const STRIPE_PRICE_IDS = {
    STARTER: process.env.STRIPE_STARTER_PRICE_ID || "",
    PROFESSIONAL: process.env.STRIPE_PROFESSIONAL_PRICE_ID || "",
    ENTERPRISE: process.env.STRIPE_ENTERPRISE_PRICE_ID || "",
} as const;

// Email Settings
export const EMAIL_SETTINGS = {
    TRIAL_REMINDER_DAYS: parseInt(process.env.TRIAL_REMINDER_DAYS || "3"),
    TRIAL_REMINDER_ENABLED: process.env.TRIAL_REMINDER_ENABLED !== "false",
    PAYMENT_FAILED_EMAIL_ENABLED: process.env.PAYMENT_FAILED_EMAIL_ENABLED !== "false",
} as const;
