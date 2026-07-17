export type DemoAccount = {
  label: string;
  email: string;
  password: string;
};

export const DEMO_ADMIN: DemoAccount = {
  label: "Admin",
  email: "demo@demo.com",
  password: "1234567",
};

export const DEMO_SUPER_ADMIN: DemoAccount = {
  label: "Super Admin",
  email: "admin@example.com",
  password: "admin123",
};

/** @deprecated use DEMO_ADMIN */
export const DEMO_USER = DEMO_ADMIN;

export const DEMO_ACCOUNTS: DemoAccount[] = [DEMO_ADMIN, DEMO_SUPER_ADMIN];
