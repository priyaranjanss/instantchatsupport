import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { assertCronAuthorized } from "@/lib/cron-auth";
import { sendTrialExpiredEmail, sendSubscriptionExpiringEmail } from "@/lib/email";
import { deleteUserAccount } from "@/lib/account-deletion";
import { isPaidPlan } from "@/lib/plan-pricing";

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Cron Job: Moves expired trial users to FREE plan (access blocked) and sends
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

    const expiredTrials = await prisma.subscription.findMany({
      where: { status: "TRIALING", currentPeriodEnd: { lte: now } },
      include: { user: { select: { id: true, email: true, name: true } } },
    });

    const updatedUsers = [];

    for (const sub of expiredTrials) {
      // Free is not a trial. Older rows were stored as TRIALING and would lose access here.
      if (sub.plan === "FREE") {
        await prisma.subscription.update({
          where: { id: sub.id },
          data: { status: "ACTIVE", currentPeriodEnd: null },
        });
        continue;
      }

      // Plan stays FREE but the user has no access until they upgrade
      await prisma.subscription.update({
        where: { id: sub.id },
        data: { status: "CANCELED" },
      });

      updatedUsers.push({ userId: sub.userId, email: sub.user.email, name: sub.user.name });

      console.log(`Trial expired for user ${sub.userId} - access blocked, upgrade required`);

      try {
        await sendTrialExpiredEmail(sub.user.email, sub.user.name);
      } catch (emailError) {
        console.error(`Failed to send trial expiry email for user ${sub.userId}:`, emailError);
      }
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
      message: `Processed ${expiredTrials.length} expired trials, sent ${remindersSent} expiry reminders`,
      count: expiredTrials.length,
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
