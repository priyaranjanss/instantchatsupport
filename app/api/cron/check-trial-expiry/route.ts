import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { assertCronAuthorized } from "@/lib/cron-auth";
import { sendSubscriptionExpiringEmail } from "@/lib/email";
import { settleEndedPlan } from "@/lib/subscription-access";
import { deleteUserAccount } from "@/lib/account-deletion";
import { isPaidPlan } from "@/lib/plan-pricing";

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Cron Job: Moves ended trials and ended paid periods to the Free plan and sends
 * expiring-soon reminders for trials and paid periods.
 * Vercel Cron / crontab: should run daily around 00:00.
 */
export async function GET(request: NextRequest) {
  try {
    const authError = assertCronAuthorized(request);
    if (authError) return authError;

    const now = new Date();

    const dueDeletions = await prisma.user.findMany({
      where: { deletionScheduledAt: { lte: now } },
      select: { id: true },
    });
    for (const row of dueDeletions) {
      await deleteUserAccount(row.id);
    }

    // Ended trials and ended paid periods drop to Free; nothing locks an account.
    const endedPlans = await prisma.subscription.findMany({
      where: {
        OR: [
          { status: "TRIALING", currentPeriodEnd: { lte: now } },
          { plan: { not: "FREE" }, currentPeriodEnd: { lte: now } },
        ],
      },
      select: { userId: true, plan: true, status: true, user: { select: { email: true, name: true } } },
    });

    const updatedUsers = [];

    for (const sub of endedPlans) {
      await settleEndedPlan(sub.userId);
      if (sub.plan === "FREE") continue;
      updatedUsers.push({ userId: sub.userId, email: sub.user.email, name: sub.user.name });
      console.log(`${sub.status === "TRIALING" ? "Trial" : "Paid period"} ended for user ${sub.userId} - moved to Free`);
    }

    // Expiry reminders (trials + paid periods) — idempotent per billing period
    let remindersSent = 0;
    try {
      const settings = await prisma.siteSettings.findFirst();
      const reminderEnabled = settings?.trialReminderEnabled ?? true;
      const reminderDays = Math.max(1, settings?.trialReminderDays ?? 3);
      // A paid plan never renews by itself. Its owner hears 7 days ahead, so the
      // end of a period is never a surprise; trials use the super-admin setting.
      const PAID_REMINDER_DAYS = 7;

      if (reminderEnabled) {
        const windowEnd = new Date(now.getTime() + Math.max(reminderDays, PAID_REMINDER_DAYS) * DAY_MS);
        const upcoming = await prisma.subscription.findMany({
          where: {
            currentPeriodEnd: { gt: now, lte: windowEnd },
            OR: [{ status: "TRIALING" }, { status: "ACTIVE" }],
          },
          include: { user: { select: { email: true, name: true } } },
        });

        for (const sub of upcoming) {
          if (!sub.currentPeriodEnd) continue;
          if (sub.status !== "TRIALING" && !isPaidPlan(sub.plan)) continue;
          if (sub.lastReminderPeriodEnd?.getTime() === sub.currentPeriodEnd.getTime()) continue;
          const leadDays = sub.status === "TRIALING" ? reminderDays : PAID_REMINDER_DAYS;
          if (sub.currentPeriodEnd.getTime() > now.getTime() + leadDays * DAY_MS) continue;

          const daysLeft = Math.max(1, Math.ceil((sub.currentPeriodEnd.getTime() - now.getTime()) / DAY_MS));
          try {
            await sendSubscriptionExpiringEmail(
              sub.user.email,
              sub.user.name,
              String(sub.plan),
              daysLeft,
              sub.currentPeriodEnd,
              sub.status === "TRIALING"
            );
            await prisma.subscription.update({
              where: { id: sub.id },
              data: { lastReminderPeriodEnd: sub.currentPeriodEnd },
            });
            remindersSent++;
          } catch (emailError) {
            console.error(`Failed to send expiry reminder for user ${sub.userId}:`, emailError);
          }
        }
      }
    } catch (reminderError) {
      console.error("Expiry reminder pass failed:", reminderError);
    }

    return NextResponse.json({
      success: true,
      message: `Moved ${updatedUsers.length} ended plans to Free, sent ${remindersSent} expiry reminders`,
      count: updatedUsers.length,
      remindersSent,
      users: updatedUsers,
      timestamp: now.toISOString(),
    });
  } catch (error: any) {
    console.error("❌ Trial expiry check error:", error);
    return NextResponse.json(
      { error: "Failed to check trial expiry", message: error.message },
      { status: 500 }
    );
  }
}
