/** Fixed demo accounts — edit here to change credentials, roles, or plans. */
export type DemoAccount = {
  label: string;
  email: string;
  password: string;
  role: "ADMIN" | "SUPER_ADMIN";
  plan: "PROFESSIONAL" | "ENTERPRISE";
};

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    label: "Admin Demo",
    email: "admin@demo.com",
    password: "admin123",
    role: "ADMIN",
    plan: "ENTERPRISE",
  },
  {
    label: "Super Admin Demo",
    email: "superadmin@demo.com",
    password: "superadmin123",
    role: "SUPER_ADMIN",
    plan: "ENTERPRISE",
  },
];

export const DEMO_WRITE_RESTRICTION_MESSAGE =
  "Demo accounts have full Pro access to explore the product, but account credentials and billing cannot be changed.";

function normalize(email: string) {
  return email.trim().toLowerCase();
}

export function getDemoAccount(email: string | null | undefined): DemoAccount | undefined {
  if (!email) return undefined;
  const key = normalize(email);
  return DEMO_ACCOUNTS.find((a) => normalize(a.email) === key);
}

export function isDemoEmail(email: string | null | undefined): boolean {
  return !!getDemoAccount(email);
}

export function demoWriteForbiddenResponse() {
  return { error: DEMO_WRITE_RESTRICTION_MESSAGE, isDemoAccount: true };
}
