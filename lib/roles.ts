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
