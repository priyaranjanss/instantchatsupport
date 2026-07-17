import { prisma } from "@/lib/prisma";
import { ROLES, LEGACY_CUSTOMER_ROLE, type PlatformRole } from "@/lib/roles";

let migrationPromise: Promise<void> | null = null;

/** Maps stored DB role strings to current platform roles. */
export function normalizeStoredRole(role: string): PlatformRole {
  if (role === ROLES.SUPER_ADMIN) return ROLES.SUPER_ADMIN;
  if (role === LEGACY_CUSTOMER_ROLE || role === ROLES.ADMIN) return ROLES.ADMIN;
  return ROLES.ADMIN;
}

export function isLegacyCustomerRole(role: string): boolean {
  return role === LEGACY_CUSTOMER_ROLE;
}

/** Fix USER → ADMIN in MongoDB (Prisma enum no longer includes USER). */
export async function migrateLegacyUserRoles(): Promise<void> {
  try {
    await prisma.$runCommandRaw({
      update: "users",
      updates: [
        {
          q: { role: LEGACY_CUSTOMER_ROLE },
          u: { $set: { role: ROLES.ADMIN } },
          multi: true,
        },
      ],
    });
  } catch (error) {
    console.error("Legacy USER → ADMIN migration failed:", error);
  }
}

export function scheduleLegacyRoleMigration(): void {
  if (migrationPromise) return;
  migrationPromise = migrateLegacyUserRoles();
}

export async function ensureLegacyRolesMigrated(): Promise<void> {
  scheduleLegacyRoleMigration();
  if (migrationPromise) {
    await migrationPromise;
  }
}

export async function fixUserRole(userId: string, role: PlatformRole): Promise<void> {
  await prisma.user.update({
    where: { id: userId },
    data: { role },
  });
}
