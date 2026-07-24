/** Public demo — admin dashboard only (not super-admin). */
export type DemoAccount = {
  label: string;
  email: string;
  password: string;
  plan: "PROFESSIONAL" | "ENTERPRISE";
};

export const DEMO_ACCOUNT: DemoAccount = {
  label: "Admin Demo",
  email: "admin@demo.com",
  password: "admin123",
  plan: "ENTERPRISE",
};

export const DEMO_WRITE_RESTRICTION_MESSAGE =
  "Demo accounts have full Pro access to explore the product, but account credentials and billing cannot be changed.";

function normalize(email: string) {
  return email.trim().toLowerCase();
}

export function getDemoAccount(email: string | null | undefined): DemoAccount | undefined {
  if (!email) return undefined;
  return normalize(email) === normalize(DEMO_ACCOUNT.email) ? DEMO_ACCOUNT : undefined;
}

export function isDemoEmail(email: string | null | undefined): boolean {
  return !!getDemoAccount(email);
}

export function demoWriteForbiddenResponse() {
  return { error: DEMO_WRITE_RESTRICTION_MESSAGE, isDemoAccount: true };
}
