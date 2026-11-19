import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendVerificationEmail } from "@/lib/email";
import { apiErrorResponse } from "@/lib/api-errors";
import { jsonError } from "@/lib/api-route";
import { findUserByEmail } from "@/lib/user-lookup";
import { normalizeEmail } from "@/lib/roles";
import { createAccessSecret, hashAccessSecret } from "@/lib/access-secret";
import { rateLimited } from "@/lib/rate-limit";
import { authMessages } from "@/lib/auth-messages";
import { readJsonObject, INVALID_BODY_MESSAGE, EMAIL_MAX_LENGTH } from "@/lib/request-body";

/** Same reply whether or not the account exists, so it can't be used to enumerate emails. */
const RESEND_OK = {
  success: true,
  message: authMessages.verify.resendOk,
};

export async function POST(request: NextRequest) {
  try {
    const body = await readJsonObject(request);
    if (!body) return jsonError(INVALID_BODY_MESSAGE, 400);
    const { email } = body;
    const normalizedEmail = normalizeEmail(typeof email === "string" ? email : "");
    if (!normalizedEmail) {
      return jsonError(authMessages.verify.resendMissing, 400);
    }
    if (normalizedEmail.length > EMAIL_MAX_LENGTH) {
      return jsonError("Enter a valid email address.", 400);
    }

    const limited = await rateLimited(request, `auth:resend:${normalizedEmail}`, 1, 60_000);
    if (limited) return limited;

    const user = await findUserByEmail(normalizedEmail);

    if (!user || user.emailVerified) {
      return NextResponse.json(RESEND_OK);
    }

    // 60 seconds between sends per account, across all IPs (silent, to avoid enumeration).
    const cooldownWindowInMs = 60 * 1000;
    const twentyFourHoursInMs = 24 * 60 * 60 * 1000;

    if (user.emailVerificationExpires) {
      const timeUntilExpiry = user.emailVerificationExpires.getTime() - Date.now();
      if (twentyFourHoursInMs - timeUntilExpiry < cooldownWindowInMs) {
        return NextResponse.json(RESEND_OK);
      }
    }

    const verificationToken = createAccessSecret();
    const verificationExpires = new Date();
    verificationExpires.setHours(verificationExpires.getHours() + 24);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        emailVerificationToken: hashAccessSecret(verificationToken),
        emailVerificationExpires: verificationExpires,
      },
    });

    const emailResult = await sendVerificationEmail(user.email, user.name, verificationToken);
    if (!emailResult.sent) {
      // Don't reveal account state through the response when SMTP fails.
      console.error(`Verification email delivery failed for account ${user.id}`);
    }
    return NextResponse.json(RESEND_OK);
  } catch (error) {
    return apiErrorResponse(error, authMessages.verify.resendFailed);
  }
}
