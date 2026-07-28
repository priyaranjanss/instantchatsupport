import { prisma } from "@/lib/prisma";
import { getDemoAccount } from "@/lib/demo-credentials";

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
