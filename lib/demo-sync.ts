import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";
import { ROLES } from "@/lib/roles";
import { getDemoAccount, type DemoAccount } from "@/lib/demo-credentials";

/** Create or update the public admin demo user. */
export async function syncDemoUserFromCode(demo: DemoAccount) {
  const hashedPassword = await hashPassword(demo.password);

  const user = await prisma.user.upsert({
    where: { email: demo.email },
    create: {
      email: demo.email,
      password: hashedPassword,
      name: demo.label,
      role: ROLES.ADMIN,
      emailVerified: true,
    },
    update: {
      password: hashedPassword,
      name: demo.label,
      role: ROLES.ADMIN,
      emailVerified: true,
      isSuspended: false,
      lockedUntil: null,
      emailVerificationToken: null,
      emailVerificationExpires: null,
    },
  });

  try {
    await prisma.subscription.upsert({
      where: { userId: user.id },
      create: { userId: user.id, plan: demo.plan, status: "ACTIVE" },
      update: { plan: demo.plan, status: "ACTIVE", currentPeriodEnd: null },
    });
  } catch (error) {
    // Login should still succeed even if subscription sync fails.
    console.error("Demo subscription sync failed:", error);
  }

  return user;
}

/** Called on login / subscription-check for existing demo sessions. */
export async function refreshDemoAccess(userId: string, email: string) {
  const demo = getDemoAccount(email);
  if (!demo) return null;

  try {
    return await prisma.subscription.upsert({
      where: { userId },
      create: { userId, plan: demo.plan, status: "ACTIVE" },
      update: { plan: demo.plan, status: "ACTIVE", currentPeriodEnd: null },
    });
  } catch (error) {
    console.error("Demo subscription refresh failed:", error);
    return null;
  }
}
