import { prisma } from "@/lib/prisma";
import type { User } from "@prisma/client";
import { hashAccessSecret } from "@/lib/access-secret";
import {
  ensureLegacyRolesMigrated,
  fixUserRole,
  isLegacyCustomerRole,
  normalizeStoredRole,
} from "@/lib/legacy-user-roles";

type RawUserDoc = Record<string, unknown>;

function mapRawUser(doc: RawUserDoc): User {
  const id = String(doc._id ?? doc.id ?? "");
  const storedRole = String(doc.role ?? "ADMIN");

  return {
    id,
    email: String(doc.email ?? ""),
    password: String(doc.password ?? ""),
    name: doc.name != null ? String(doc.name) : null,
    role: normalizeStoredRole(storedRole) as User["role"],
    organizationId:
      doc.organizationId != null ? String(doc.organizationId) : null,
    createdAt: doc.createdAt ? new Date(doc.createdAt as string | Date) : new Date(),
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt as string | Date) : new Date(),
    isSuspended: Boolean(doc.isSuspended),
    suspendedAt: doc.suspendedAt ? new Date(doc.suspendedAt as string | Date) : null,
    suspensionReason: doc.suspensionReason != null ? String(doc.suspensionReason) : null,
    emailVerificationExpires: doc.emailVerificationExpires
      ? new Date(doc.emailVerificationExpires as string | Date)
      : null,
    emailVerificationToken:
      doc.emailVerificationToken != null ? String(doc.emailVerificationToken) : null,
    emailVerified: Boolean(doc.emailVerified),
    pendingEmail: doc.pendingEmail != null ? String(doc.pendingEmail) : null,
    passwordResetExpires: doc.passwordResetExpires
      ? new Date(doc.passwordResetExpires as string | Date)
      : null,
    passwordResetToken:
      doc.passwordResetToken != null ? String(doc.passwordResetToken) : null,
    lockedUntil: doc.lockedUntil ? new Date(doc.lockedUntil as string | Date) : null,
    deletionScheduledAt: doc.deletionScheduledAt ? new Date(doc.deletionScheduledAt as string | Date) : null,
    trialUsedAt: doc.trialUsedAt ? new Date(doc.trialUsedAt as string | Date) : null,
    tokenVersion: typeof doc.tokenVersion === "number" ? doc.tokenVersion : null,
    excludedFromCounts: typeof doc.excludedFromCounts === "boolean" ? doc.excludedFromCounts : null,
    excludedFromCountsAt: doc.excludedFromCountsAt ? new Date(doc.excludedFromCountsAt as string | Date) : null,
  };
}

async function findRawUser(filter: Record<string, unknown>): Promise<User | null> {
  const rows = (await prisma.user.findRaw({
    filter: filter as object,
    options: { limit: 1 },
  })) as unknown as RawUserDoc[] | null;

  if (!rows?.length) return null;

  const doc = rows[0];
  const user = mapRawUser(doc);
  const storedRole = String(doc.role ?? "");

  if (isLegacyCustomerRole(storedRole)) {
    await fixUserRole(user.id, normalizeStoredRole(storedRole));
  }

  return user;
}

async function findUserSafe(
  lookup: () => Promise<User | null>,
  rawFilter: Record<string, unknown>
): Promise<User | null> {
  await ensureLegacyRolesMigrated();

  try {
    const user = await lookup();
    if (user) return user;
  } catch (error) {
    console.error("Prisma user lookup failed, trying raw query:", error);
  }

  return findRawUser(rawFilter);
}

const isLookupValue = (value: unknown): value is string =>
  typeof value === "string" && value.length > 0 && value.length <= 512;

export async function findUserByEmail(email: unknown): Promise<User | null> {
  if (!isLookupValue(email)) return null;
  return findUserSafe(
    () => prisma.user.findUnique({ where: { email } }),
    { email }
  );
}

/** Tokens are stored as sha256 hashes; pass the raw token from the email link. */
export async function findUserByPasswordResetToken(token: unknown): Promise<User | null> {
  if (!isLookupValue(token)) return null;
  const passwordResetToken = hashAccessSecret(token);
  return findUserSafe(
    () => prisma.user.findFirst({ where: { passwordResetToken } }),
    { passwordResetToken }
  );
}

export async function findUserByEmailVerificationToken(token: unknown): Promise<User | null> {
  if (!isLookupValue(token)) return null;
  const emailVerificationToken = hashAccessSecret(token);
  return findUserSafe(
    () => prisma.user.findFirst({ where: { emailVerificationToken } }),
    { emailVerificationToken }
  );
}
