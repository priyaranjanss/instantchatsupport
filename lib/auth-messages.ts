/** Shared wording for sign-in, registration, and email verification. */

export function waitLabel(seconds: number): string {
  const safe = Math.max(1, Math.round(seconds));
  if (safe < 60) return safe === 1 ? "1 second" : `${safe} seconds`;
  const minutes = Math.ceil(safe / 60);
  return minutes === 1 ? "1 minute" : `${minutes} minutes`;
}

export const authMessages = {
  login: {
    missing: "Enter your email and password.",
    rejected: "Email or password is incorrect.",
    locked: (seconds: number) => `Too many attempts. Try again in ${waitLabel(seconds)}.`,
    suspended: "This account is suspended. Contact support.",
    unverified: "Confirm your email before signing in.",
    failed: "Sign-in failed. Try again.",
  },
  register: {
    missing: "Enter your email and password.",
    passwordShort: "Use at least 8 characters.",
    passwordLong: "Password is too long.",
    taken: "An account with this email already exists.",
    pending: "We sent a confirmation link. It expires in 24 hours.",
    createdWithoutEmail: "Account created. The confirmation email did not send.",
    failed: "Could not create the account. Try again.",
  },
  verify: {
    missing: "This link is incomplete. Request a new one.",
    invalid: "This link has expired or was already used.",
    expired: "This link has expired. Request a new one.",
    taken: "This email is already in use.",
    success: "Email confirmed.",
    failed: "Could not confirm your email. Request a new link.",
    resendMissing: "Enter your email.",
    resendOk: "If this email needs confirmation, a new link is on its way.",
    resendFailed: "Could not send the email. Try again.",
  },
  reset: {
    missingEmail: "Enter your email.",
    sent: "If an account exists for this email, we sent a reset link. It expires in 1 hour.",
    sendFailed: "Could not send the email. Try again.",
    missingToken: "This link is incomplete. Request a new one.",
    invalid: "This link has expired or was already used.",
    expired: "This link has expired. Request a new one.",
    checkFailed: "Could not check this link. Try again.",
    missingPassword: "Enter a new password.",
    mismatch: "Passwords don't match.",
    success: "Password updated. You can sign in.",
    failed: "Could not update the password. Request a new link.",
  },
} as const;
