import { prisma } from "@/lib/prisma";
import { crossedThresholds, usagePeriod } from "@/lib/billing-rules";
import { sendUsageAlertEmail } from "@/lib/email";

export type UsageMeterName = "ai_replies" | "conversations";

const LABEL: Record<UsageMeterName, string> = {
  ai_replies: "AI replies",
  conversations: "conversations",
};

/**
 * Tells the owner, once per month, when a meter reaches 80% and 100%: in the
 * dashboard and by email. A unique row per (owner, meter, threshold, month) makes
 * sure a racing second request never sends a second alert.
 *
 * Never throws: an alert must not break a chat.
 */
export async function alertIfThresholdCrossed(
  userId: string,
  meter: UsageMeterName,
  before: number,
  after: number,
  max: number
): Promise<void> {
  const crossed = crossedThresholds(before, after, max);
  if (crossed.length === 0) return;
  const threshold = crossed[crossed.length - 1];
  const period = usagePeriod();

  try {
    await prisma.usageAlert.create({ data: { userId, meter, threshold, period } });
  } catch {
    return; // already sent this month
  }

  const label = LABEL[meter];
  const atLimit = threshold >= 100;
  const title = atLimit ? `Your ${label} for this month are used up` : `You have used ${threshold}% of this month's ${label}`;
  const message = atLimit
    ? `New chats still reach you: the chatbot takes the visitor's details and hands the chat to your inbox. Upgrade or wait for the reset on the 1st.`
    : `${after.toLocaleString("en-IN")} of ${max.toLocaleString("en-IN")} ${label} used. Nothing stops at the limit: chats are handed to you instead.`;

  await prisma.notification
    .create({ data: { userId, type: "USAGE_ALERT", title, message } })
    .catch((error) => console.error("Usage alert notification failed:", error));

  const owner = await prisma.user.findUnique({ where: { id: userId }, select: { email: true, name: true } }).catch(() => null);
  if (owner?.email) {
    await sendUsageAlertEmail({
      to: owner.email,
      ownerName: owner.name,
      meterLabel: label,
      used: after,
      max,
      threshold,
    }).catch(() => undefined);
  }
}
