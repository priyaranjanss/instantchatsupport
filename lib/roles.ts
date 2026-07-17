/**
 * Platform role hierarchy:
 * - SUPER_ADMIN: platform operator — manages the SaaS, sees all admins
 * - ADMIN: paying customer — configures chatbots, feeds AI, owns their site
 * - Customer: end visitor on an admin's website (not a UserRole; chat/widget only)
 *
 * Each email has exactly one platform role, chosen at signup and never changed.
 */

export const ROLES = {
  SUPER_ADMIN: "SUPER_ADMIN",
  ADMIN: "ADMIN",
} as const;

export type PlatformRole = (typeof ROLES)[keyof typeof ROLES];

const PLATFORM_ROLES = new Set<string>([ROLES.SUPER_ADMIN, ROLES.ADMIN]);

/** @deprecated pre-migration DB/JWT value — run scripts/migrate-user-roles.js */
const LEGACY_ADMIN = "USER";

/** @deprecated pre-migration MongoDB customer role */
export const LEGACY_CUSTOMER_ROLE = "USER";

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isPlatformRole(role: string): role is PlatformRole {
  return PLATFORM_ROLES.has(role);
}

export function isSuperAdmin(role: string): boolean {
  return role === ROLES.SUPER_ADMIN;
}

export function isAdmin(role: string): boolean {
  return role === ROLES.ADMIN || role === LEGACY_ADMIN;
}

export function getRoleLabel(role: string): string {
  if (isSuperAdmin(role)) return "Super Admin";
  if (isAdmin(role)) return "Admin";
  return role;
}

export function normalizeRole(role: string): PlatformRole {
  if (role === ROLES.SUPER_ADMIN) return ROLES.SUPER_ADMIN;
  return ROLES.ADMIN;
}

export function getPostLoginPath(role: string): "/super-admin" | "/dashboard" {
  return isSuperAdmin(role) ? "/super-admin" : "/dashboard";
}

export function getDuplicateEmailError(existingRole: string): string {
  if (isSuperAdmin(existingRole)) {
    return "This email is already registered as a super-admin. Sign in or use a different email.";
  }
  if (isAdmin(existingRole)) {
    return "This email is already registered as an admin. Sign in or use a different email.";
  }
  return "This email address is already in use.";
}

export function assertSignupRoleMatch(
  existingRole: string,
  signupAs: "admin" | "super-admin"
): string | null {
  const normalized = normalizeRole(existingRole);
  if (signupAs === "super-admin" && normalized === ROLES.ADMIN) {
    return "This email is already registered as an admin. Use the Admin tab to sign in, or choose a different email for super-admin.";
  }
  if (signupAs === "admin" && normalized === ROLES.SUPER_ADMIN) {
    return "This email is already registered as a super-admin. Use the Super Admin tab to sign in, or choose a different email for admin.";
  }
  return getDuplicateEmailError(existingRole);
}
