import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";
import { getDemoAccount, type DemoAccount } from "@/lib/demo-credentials";

/** Create or update a demo user from lib/demo-credentials.ts definitions. */
export async function syncDemoUserFromCode(demo: DemoAccount) {
  const hashedPassword = await hashPassword(demo.password);

  const user = await prisma.user.upsert({
    where: { email: demo.email },
    create: {
      email: demo.email,
      password: hashedPassword,
      name: demo.label,
      role: demo.role,
      emailVerified: true,
    },
    update: {
      password: hashedPassword,
      name: demo.label,
      role: demo.role,
      emailVerified: true,
      isSuspended: false,
      lockedUntil: null,
      emailVerificationToken: null,
      emailVerificationExpires: null,
    },
  });

  if (demo.role === "ADMIN") {
    await ensureDemoProSubscription(user.id, demo.plan);
  }

  return user;
}

/** Called on login / subscription-check for existing demo sessions. */
export async function refreshDemoAccess(userId: string, email: string) {
  const demo = getDemoAccount(email);
  if (!demo || demo.role !== "ADMIN") return null;
  return ensureDemoProSubscription(userId, demo.plan);
}

async function ensureDemoProSubscription(userId: string, plan: DemoAccount["plan"]) {
  const existing = await prisma.subscription.findUnique({ where: { userId } });

  if (existing) {
    return prisma.subscription.update({
      where: { userId },
      data: { plan, status: "ACTIVE", currentPeriodEnd: null },
    });
  }

  return prisma.subscription.create({
    data: { userId, plan, status: "ACTIVE" },
  });
}
