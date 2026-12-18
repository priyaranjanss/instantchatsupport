import nodemailer from "nodemailer";
import { getAppUrl } from "@/lib/app-url";

export type EmailSendResult = {
  sent: boolean;
};

// Create reusable transporter
const createTransporter = () => {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    return null;
  }

  const port = parseInt(process.env.SMTP_PORT || "587", 10);

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: process.env.SMTP_SECURE === "true" || port === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
    ...(port === 587 ? { requireTLS: true } : {}),
  });
};

function getFromAddress(siteName: string) {
  const smtpUser = process.env.SMTP_USER;
  const configuredFrom = process.env.EMAIL_FROM?.replace(/^["']|["']$/g, "");

  if (process.env.SMTP_HOST?.includes("gmail") && smtpUser) {
    return `"${siteName}" <${smtpUser}>`;
  }

  if (configuredFrom) {
    return configuredFrom.includes("<") ? configuredFrom : `"${siteName}" <${configuredFrom}>`;
  }

  return smtpUser ? `"${siteName}" <${smtpUser}>` : siteName;
}

// Dev-only: lets developers verify accounts without SMTP. Never log tokens in production.
function logDevVerificationEmail(email: string, verificationUrl: string) {
  if (process.env.NODE_ENV === "production") return;
  console.log(`\n[dev] Verification link for ${email}:\n${verificationUrl}\n`);
}

const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";

/**
 * Transactional letter. Visual language matches the product:
 * white sheet, brand-blue eyebrow and button, navy footer.
 * Callers pass text that may already contain escaped HTML.
 */
function buildEmailHtml(options: {
  siteName: string;
  preheader: string;
  badge?: string;
  title: string;
  greeting?: string;
  bodyParagraphs: string[];
  quote?: string;
  cta?: {
    label: string;
    url: string;
  };
  detailsGrid?: { label: string; value: string }[];
  secondaryLinkUrl?: string;
  noticeBox?: {
    title: string;
    text: string;
  };
  recipientEmail?: string;
}): string {
  const {
    siteName,
    preheader,
    badge,
    title,
    greeting,
    bodyParagraphs,
    quote,
    cta,
    detailsGrid,
    secondaryLinkUrl,
    noticeBox,
    recipientEmail,
  } = options;

  const year = new Date().getFullYear();
  const paragraphs = bodyParagraphs
    .map(
      (paragraph) =>
        `<p style="margin:0 0 14px;font-size:14px;line-height:22px;color:#475569;">${paragraph}</p>`
    )
    .join("");

  const quoteBlock = quote
    ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:4px 0 18px;">
        <tr>
          <td style="padding:14px 16px;background:#F7F8FB;border:1px solid #E6E8EE;border-radius:6px;font-size:14px;line-height:22px;color:#0F172A;white-space:pre-wrap;">${quote}</td>
        </tr>
      </table>`
    : "";

  const details =
    detailsGrid && detailsGrid.length > 0
      ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:6px 0 18px;">
          ${detailsGrid
            .map(
              (item) => `<tr>
                <td style="padding:10px 0;border-top:1px solid #E6E8EE;font-size:12px;line-height:18px;color:#656B78;width:38%;vertical-align:top;">${item.label}</td>
                <td style="padding:10px 0;border-top:1px solid #E6E8EE;font-size:14px;line-height:20px;font-weight:600;color:#0F172A;vertical-align:top;">${item.value}</td>
              </tr>`
            )
            .join("")}
        </table>`
      : "";

  const button = cta
    ? `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:8px 0 18px;">
        <tr>
          <td style="border-radius:6px;background:#436CF4;">
            <a href="${cta.url}" target="_blank" style="display:inline-block;padding:10px 16px;font-family:${FONT};font-size:14px;font-weight:500;line-height:20px;color:#ffffff;text-decoration:none;border-radius:6px;">${cta.label}</a>
          </td>
        </tr>
      </table>`
    : "";

  const fallback = secondaryLinkUrl
    ? `<p style="margin:0 0 6px;font-size:12px;line-height:18px;color:#656B78;">If the button does not open, paste this address into your browser.</p>
       <p style="margin:0 0 18px;font-size:13px;line-height:20px;word-break:break-all;"><a href="${secondaryLinkUrl}" style="color:#436CF4;text-decoration:none;">${secondaryLinkUrl}</a></p>`
    : "";

  const notice = noticeBox
    ? `<p style="margin:8px 0 4px;padding-top:14px;border-top:1px solid #E6E8EE;font-size:13px;line-height:20px;font-weight:600;color:#0F172A;">${noticeBox.title}</p>
       <p style="margin:0 0 8px;font-size:13px;line-height:20px;color:#656B78;">${noticeBox.text}</p>`
    : "";

  const eyebrow = badge
    ? `<p style="margin:0;font-size:11px;line-height:16px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;color:#436CF4;">${badge}</p>`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="color-scheme" content="light">
  <title>${title}</title>
</head>
<body style="margin:0;padding:0;background:#F7F8FB;">
  <div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${preheader}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#F7F8FB;">
    <tr>
      <td align="center" style="padding:32px 16px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;background:#ffffff;border:1px solid #E6E8EE;border-radius:8px;overflow:hidden;">
          <tr>
            <td style="padding:18px 28px;border-bottom:1px solid #E6E8EE;font-family:${FONT};">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td style="font-size:15px;line-height:22px;font-weight:600;letter-spacing:-0.02em;color:#0F172A;">Instant Chat Support</td>
                  <td align="right" style="font-family:${FONT};">${eyebrow}</td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 28px 20px;font-family:${FONT};">
              <h1 style="margin:0 0 16px;font-size:20px;line-height:28px;font-weight:600;letter-spacing:-0.02em;color:#0F172A;">${title}</h1>
              ${greeting ? `<p style="margin:0 0 14px;font-size:14px;line-height:22px;font-weight:600;color:#0F172A;">${greeting}</p>` : ""}
              ${paragraphs}
              ${quoteBlock}
              ${details}
              ${button}
              ${fallback}
              ${notice}
            </td>
          </tr>
          <tr>
            <td style="padding:20px 28px;background:#172554;font-family:${FONT};">
              <p style="margin:0 0 6px;font-size:14px;line-height:20px;font-weight:600;color:#ffffff;">Instant Chat Support</p>
              <p style="margin:0;font-size:12px;line-height:18px;color:#A7ACBE;">&copy; ${year} ${siteName}</p>
              ${recipientEmail ? `<p style="margin:4px 0 0;font-size:12px;line-height:18px;color:#7F87A1;">Sent to ${recipientEmail}</p>` : ""}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

// 1. Send Email Verification
export async function sendVerificationEmail(
  email: string,
  name: string | null,
  token: string
): Promise<EmailSendResult> {
  const verificationUrl = `${getAppUrl()}/confirm-email?token=${token}`;
  const siteName = "ICS";

  const transporter = createTransporter();

  if (!transporter) {
    console.warn("SMTP is not configured. Verification email was not sent.");
    logDevVerificationEmail(email, verificationUrl);
    return { sent: false };
  }

  const safeName = escapeHtml(name || "there");
  const safeEmail = escapeHtml(email);
  const emailHtml = buildEmailHtml({
    siteName,
    preheader: "Confirm your email to finish creating your account.",
    badge: "Verification",
    title: "Confirm your email",
    greeting: `Hello ${safeName},`,
    bodyParagraphs: ["Confirm this email to finish creating your account."],
    cta: {
      label: "Confirm email",
      url: verificationUrl,
    },
    detailsGrid: [
      { label: "Email", value: safeEmail },
      { label: "Expires", value: "In 24 hours" },
    ],
    secondaryLinkUrl: verificationUrl,
    noticeBox: {
      title: "Didn't create an account?",
      text: "Ignore this email. The link expires in 24 hours.",
    },
    recipientEmail: safeEmail,
  });

  try {
    const fromAddress = getFromAddress(siteName);

    const info = await transporter.sendMail({
      from: fromAddress,
      to: email,
      subject: `Confirm your email — ${siteName}`,
      html: emailHtml,
    });

    console.log("Email sent successfully. Message ID:", info.messageId);
    return { sent: true };
  } catch (error: any) {
    console.error("Failed to send verification email:", error?.message || error);
    logDevVerificationEmail(email, verificationUrl);
    return { sent: false };
  }
}

// 1b. Security notice to the existing account when a signup uses its email.
// The signup form tells the visitor the address is already registered.
export async function sendAlreadyRegisteredEmail(
  email: string,
  name: string | null
): Promise<EmailSendResult> {
  const siteName = "ICS";
  const transporter = createTransporter();

  if (!transporter) {
    console.warn("SMTP is not configured. Already-registered notice email was not sent.");
    return { sent: false };
  }

  const safeName = escapeHtml(name || "there");
  const safeEmail = escapeHtml(email);
  const signInUrl = `${getAppUrl()}/login`;
  const emailHtml = buildEmailHtml({
    siteName,
    preheader: "Someone tried to register with your email.",
    badge: "Security",
    title: "Registration attempt",
    greeting: `Hello ${safeName},`,
    bodyParagraphs: [
      "Someone tried to create an account with this email. Your password was not changed.",
      "If this was you, sign in. If not, ignore this email.",
    ],
    cta: {
      label: "Sign in",
      url: signInUrl,
    },
    noticeBox: {
      title: "Your account is unchanged",
      text: "No new account was created.",
    },
    recipientEmail: safeEmail,
  });

  try {
    const info = await transporter.sendMail({
      from: getFromAddress(siteName),
      to: email,
      subject: `Registration attempt — ${siteName}`,
      html: emailHtml,
    });
    console.log("Already-registered notice email sent. Message ID:", info.messageId);
    return { sent: true };
  } catch (error: any) {
    console.error("Failed to send already-registered notice email:", error?.message || error);
    return { sent: false };
  }
}

// 2. Send Password Reset Email
export async function sendPasswordResetEmail(
  email: string,
  name: string | null,
  token: string
) {
  const resetUrl = `${getAppUrl()}/reset-password?token=${token}`;
  const siteName = "ICS";

  const transporter = createTransporter();

  if (!transporter) {
    console.warn("SMTP is not configured. Password reset email will not work.");
    if (process.env.NODE_ENV === "development") {
      console.log("=== PASSWORD RESET (DEV MODE) ===");
      console.log(`To: ${email}`);
      console.log(`Reset URL: ${resetUrl}`);
      console.log("=================================");
      return;
    }
    throw new Error("Email service (SMTP) is not configured");
  }

  const safeName = escapeHtml(name || "there");
  const safeEmail = escapeHtml(email);
  const emailHtml = buildEmailHtml({
    siteName,
    preheader: "Reset your password. This link expires in 1 hour.",
    badge: "Security",
    title: "Reset your password",
    greeting: `Hello ${safeName},`,
    bodyParagraphs: ["We received a request to reset your password."],
    cta: {
      label: "Reset password",
      url: resetUrl,
    },
    detailsGrid: [
      { label: "Email", value: safeEmail },
      { label: "Expires", value: "In 1 hour" },
    ],
    secondaryLinkUrl: resetUrl,
    noticeBox: {
      title: "Didn't request this?",
      text: "Ignore this email. Your password stays the same.",
    },
    recipientEmail: safeEmail,
  });

  try {
    const info = await transporter.sendMail({
      from: process.env.EMAIL_FROM || process.env.SMTP_USER,
      to: email,
      subject: `Reset your password — ${siteName}`,
      html: emailHtml,
    });

    console.log("Password reset email sent successfully:", info.messageId);
    return info;
  } catch (error) {
    console.error("Failed to send password reset email:", error);
    if (process.env.NODE_ENV === "development") {
      console.log("=== PASSWORD RESET (DEV MODE) ===");
      console.log(`To: ${email}`);
      console.log(`Reset URL: ${resetUrl}`);
      console.log("=================================");
      return;
    }
    throw error;
  }
}

// 3. Send Support Ticket Reply Email
export async function sendTicketReplyEmail(
  email: string,
  name: string,
  ticketId: string,
  replyContent: string,
  chatbotId: string
) {
  const ticketUrl = `${getAppUrl()}/my-tickets/${ticketId}`;
  const siteName = "ICS";

  const transporter = createTransporter();

  if (!transporter) {
    console.warn("SMTP is not configured. Ticket reply email will not work.");
    if (process.env.NODE_ENV === "development") {
      console.log(`=== TICKET REPLY (DEV MODE) ===\nTo: ${email}\nTicket URL: ${ticketUrl}\nContent: ${replyContent}\n=================================`);
      return;
    }
    throw new Error("Email service (SMTP) is not configured");
  }

  const formattedTicketRef = `#${ticketId.slice(-6)}`;

  const emailHtml = buildEmailHtml({
    siteName,
    preheader: `Support agent update on ticket ${formattedTicketRef}`,
    badge: "Support Ticket",
    title: `Update on ticket ${formattedTicketRef}`,
    greeting: `Hello ${name},`,
    bodyParagraphs: [
      `A support representative has added a new reply to your support ticket.`,
    ],
    quote: escapeHtml(replyContent),
    detailsGrid: [
      { label: "Ticket ID", value: formattedTicketRef },
      { label: "Status", value: "Agent Replied" },
    ],
    cta: {
      label: "View Full Ticket",
      url: ticketUrl,
    },
    recipientEmail: email,
  });

  try {
    const info = await transporter.sendMail({
      from: process.env.EMAIL_FROM || process.env.SMTP_USER,
      to: email,
      subject: `Update on your ticket ${formattedTicketRef} - ${siteName}`,
      html: emailHtml,
    });
    console.log("Ticket reply email sent successfully:", info.messageId);
    return info;
  } catch (error) {
    console.error("Failed to send ticket reply email:", error);
    throw error;
  }
}

// 3b. Platform team replied to a customer's Help & support ticket
export async function sendPlatformTicketReplyEmail(
  email: string,
  name: string | null,
  ticketId: string,
  ticketTitle: string,
  replyContent: string
) {
  const ticketUrl = `${getAppUrl()}/dashboard/tickets`;
  const siteName = "ICS";
  const transporter = createTransporter();

  if (!transporter) {
    if (process.env.NODE_ENV === "development") {
      console.log(`=== PLATFORM TICKET REPLY (DEV MODE) ===\nTo: ${email}\nTicket: ${ticketTitle}\nContent: ${replyContent}\n=================================`);
      return;
    }
    throw new Error("Email service (SMTP) is not configured");
  }

  const formattedTicketRef = `#${ticketId.slice(-6)}`;
  const emailHtml = buildEmailHtml({
    siteName,
    preheader: `New reply on ${formattedTicketRef}: ${escapeHtml(ticketTitle)}`,
    badge: "Help & support",
    title: `New reply on ticket ${formattedTicketRef}`,
    greeting: `Hello ${escapeHtml(name || email.split("@")[0])},`,
    bodyParagraphs: [`Our support team replied to your ticket “${escapeHtml(ticketTitle)}”.`],
    quote: escapeHtml(replyContent),
    detailsGrid: [{ label: "Ticket", value: formattedTicketRef }],
    cta: { label: "Open Help & support", url: ticketUrl },
    recipientEmail: email,
  });

  return transporter.sendMail({
    from: process.env.EMAIL_FROM || process.env.SMTP_USER,
    to: email,
    subject: `Re: ${ticketTitle} [${formattedTicketRef}] - ${siteName}`,
    html: emailHtml,
  });
}

// 4. Send Product Return Ticket Email
export async function sendReturnTicketEmail(
  email: string,
  name: string,
  ticketId: string,
  productName: string,
  reason: string,
  accessToken: string
) {
  // Token travels only through this private email channel; the page strips it
  // from the URL on arrival and keeps it in the visitor's ticket session.
  const ticketUrl = `${getAppUrl()}/my-tickets/${ticketId}?access=${encodeURIComponent(accessToken)}`;
  const siteName = "ICS";

  const transporter = createTransporter();

  if (!transporter) {
    console.warn("SMTP is not configured. Return ticket email will not work.");
    if (process.env.NODE_ENV === "development") {
      console.log(`=== RETURN TICKET (DEV MODE) ===\nTo: ${email}\nTicket URL: ${ticketUrl}\n=================================`);
      return;
    }
    throw new Error("Email service (SMTP) is not configured");
  }

  const formattedTicketRef = `#${ticketId.slice(-6)}`;

  const emailHtml = buildEmailHtml({
    siteName,
    preheader: `Return request confirmation for ticket ${formattedTicketRef}`,
    badge: "Return Request",
    title: "Return request received",
    greeting: `Hello ${name},`,
    bodyParagraphs: [
      `We have received your product return request. A support ticket has been created to manage your request.`,
    ],
    detailsGrid: [
      { label: "Ticket Ref", value: formattedTicketRef },
      { label: "Product", value: escapeHtml(productName) },
      { label: "Reason", value: escapeHtml(reason) },
    ],
    cta: {
      label: "Track Return Request",
      url: ticketUrl,
    },
    recipientEmail: email,
  });

  try {
    const info = await transporter.sendMail({
      from: process.env.EMAIL_FROM || process.env.SMTP_USER,
      to: email,
      subject: `Product Return Request ${formattedTicketRef} - ${siteName}`,
      html: emailHtml,
    });
    console.log("Return ticket email sent successfully:", info.messageId);
    return info;
  } catch (error) {
    console.error("Failed to send return ticket email:", error);
    throw error;
  }
}

// 4b. Visitor ticket created from the widget. The access code is how they reopen it.
export async function sendVisitorTicketEmail(
  email: string,
  name: string | null,
  ticketId: string,
  subject: string,
  chatbotName: string,
  accessToken: string
) {
  const ticketUrl = `${getAppUrl()}/my-tickets/${ticketId}?access=${encodeURIComponent(accessToken)}`;
  const siteName = "ICS";
  const displayName = name || "there";
  const formattedTicketRef = `#${ticketId.slice(-6)}`;
  const transporter = createTransporter();

  if (!transporter) {
    console.warn("SMTP is not configured. Visitor ticket email will not be sent.");
    if (process.env.NODE_ENV === "development") {
      console.log(`=== VISITOR TICKET (DEV MODE) ===\nTo: ${email}\nTicket URL: ${ticketUrl}\n================================`);
    }
    return { sent: false };
  }

  const emailHtml = buildEmailHtml({
    siteName,
    preheader: `Your ticket ${formattedTicketRef} was received.`,
    badge: "Support ticket",
    title: "We received your ticket",
    greeting: `Hello ${escapeHtml(displayName)},`,
    bodyParagraphs: [
      `Your request “${escapeHtml(subject)}” was sent to ${escapeHtml(chatbotName)}.`,
      `Use this access code to open the ticket again: ${escapeHtml(accessToken)}`,
    ],
    detailsGrid: [
      { label: "Ticket", value: formattedTicketRef },
      { label: "Subject", value: escapeHtml(subject) },
    ],
    cta: { label: "View your ticket", url: ticketUrl },
    recipientEmail: email,
  });

  try {
    const info = await transporter.sendMail({
      from: process.env.EMAIL_FROM || process.env.SMTP_USER,
      to: email,
      subject: `Ticket received ${formattedTicketRef} - ${siteName}`,
      html: emailHtml,
    });
    console.log("Visitor ticket email sent:", info.messageId);
    return info;
  } catch (error) {
    console.error("Failed to send visitor ticket email:", error);
    throw error;
  }
}

// 5. Send Trial Expired Email
export async function sendTrialExpiredEmail(
  email: string,
  name: string | null
): Promise<EmailSendResult> {
  const upgradeUrl = `${getAppUrl()}/dashboard/settings`;
  const siteName = "ICS";
  const displayName = name || "there";

  const transporter = createTransporter();

  if (!transporter) {
    console.warn("SMTP is not configured. Trial expiry email will not be sent.");
    if (process.env.NODE_ENV === "development") {
      console.log(`=== TRIAL EXPIRED (DEV MODE) ===\nTo: ${email}\nUpgrade URL: ${upgradeUrl}\n================================`);
    }
    return { sent: false };
  }

  const emailHtml = buildEmailHtml({
    siteName,
    preheader: `Your free trial for ${siteName} has ended.`,
    badge: "Billing Update",
    title: "Your free trial has ended",
    greeting: `Hello ${escapeHtml(displayName)},`,
    bodyParagraphs: [
      `Your free trial for ${escapeHtml(
        siteName
      )} has ended, so your account is now on the Free plan. Your chatbot keeps answering visitors within the Free plan's limits.`,
      `Upgrade any time to get back more chatbots, conversations and the paid features you tried.`,
    ],
    cta: {
      label: "See plans",
      url: upgradeUrl,
    },
    recipientEmail: email,
  });

  try {
    await transporter.sendMail({
      from: getFromAddress(siteName),
      to: email,
      subject: `Your ${siteName} trial has ended`,
      html: emailHtml,
    });
    return { sent: true };
  } catch (error) {
    console.error("Failed to send trial expiry email:", error);
    throw error;
  }
}

// 5b. Subscription / trial expiring soon reminder
export async function sendSubscriptionExpiringEmail(
  email: string,
  name: string | null,
  planLabel: string,
  daysLeft: number,
  periodEnd: Date,
  isTrial: boolean
): Promise<EmailSendResult> {
  const renewUrl = `${getAppUrl()}/dashboard/settings`;
  const siteName = "ICS";
  const displayName = name || "there";

  const transporter = createTransporter();

  if (!transporter) {
    console.warn("SMTP is not configured. Subscription expiry reminder will not be sent.");
    if (process.env.NODE_ENV === "development") {
      console.log(`=== SUBSCRIPTION EXPIRING (DEV MODE) ===\nTo: ${email}\nPlan: ${planLabel}\nDays left: ${daysLeft}\n================================`);
    }
    return { sent: false };
  }

  const endDate = periodEnd.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });

  const emailHtml = buildEmailHtml({
    siteName,
    preheader: isTrial
      ? `Your ${planLabel} trial ends in ${daysLeft} day${daysLeft === 1 ? "" : "s"}.`
      : `Your ${planLabel} plan renews or expires in ${daysLeft} day${daysLeft === 1 ? "" : "s"}.`,
    badge: isTrial ? "Trial Ending" : "Billing Reminder",
    title: isTrial
      ? `Your free trial ends soon`
      : `Your subscription period ends soon`,
    greeting: `Hello ${escapeHtml(displayName)},`,
    bodyParagraphs: [
      isTrial
        ? `Your ${escapeHtml(siteName)} trial (${escapeHtml(planLabel)} plan) ends on ${escapeHtml(endDate)} — in ${daysLeft} day${daysLeft === 1 ? "" : "s"}. After that your account moves to the Free plan. Pay for a plan before then to keep everything you use now.`
        : `Your ${escapeHtml(planLabel)} plan's current period ends on ${escapeHtml(endDate)} — in ${daysLeft} day${daysLeft === 1 ? "" : "s"}. Renew before then to keep it. If you don't, your account moves to the Free plan.`,
    ],
    cta: {
      label: isTrial ? "Choose a Plan" : "Renew Plan",
      url: renewUrl,
    },
    recipientEmail: email,
  });

  try {
    await transporter.sendMail({
      from: getFromAddress(siteName),
      to: email,
      subject: `${isTrial ? "Trial" : "Subscription"} ending in ${daysLeft} day${daysLeft === 1 ? "" : "s"} - ${siteName}`,
      html: emailHtml,
    });
    return { sent: true };
  } catch (error) {
    console.error("Failed to send subscription expiring email:", error);
    throw error;
  }
}

/** Contact-page inquiry, sent to the support inbox with the visitor as reply-to. */
export async function sendContactInquiryEmail(
  to: string,
  inquiry: { name: string; email: string; company?: string | null; topic: string; message: string }
): Promise<EmailSendResult> {
  const siteName = "ICS";
  const transporter = createTransporter();

  if (!transporter) {
    if (process.env.NODE_ENV !== "production") {
      console.log(
        `
=== CONTACT INQUIRY (DEV MODE, SMTP not configured) ===
To: ${to}
From: ${inquiry.name} <${inquiry.email}>
Topic: ${inquiry.topic}
${inquiry.message}
=================================
`
      );
      return { sent: false };
    }
    throw new Error("Email service (SMTP) is not configured");
  }

  const emailHtml = buildEmailHtml({
    siteName,
    preheader: `${inquiry.topic} from ${escapeHtml(inquiry.name)}`,
    badge: "Contact form",
    title: `New message: ${escapeHtml(inquiry.topic)}`,
    bodyParagraphs: [`${escapeHtml(inquiry.name)} sent a message from the contact page. Reply to this email to answer them directly.`],
    quote: escapeHtml(inquiry.message),
    detailsGrid: [
      { label: "Name", value: escapeHtml(inquiry.name) },
      { label: "Email", value: escapeHtml(inquiry.email) },
      ...(inquiry.company ? [{ label: "Company", value: escapeHtml(inquiry.company) }] : []),
      { label: "Topic", value: escapeHtml(inquiry.topic) },
    ],
    recipientEmail: to,
  });

  await transporter.sendMail({
    from: getFromAddress(siteName),
    to,
    replyTo: `"${inquiry.name.replace(/"/g, "")}" <${inquiry.email}>`,
    subject: `[Contact] ${inquiry.topic} — ${inquiry.name}`,
    html: emailHtml,
  });
  return { sent: true };
}

// Helper to escape HTML entities
function escapeHtml(unsafe: string) {
  if (!unsafe) return "";
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// Owner alert: a chat needs a person (customer asked, or the plan's AI replies ran out).
export async function sendHandoffAlertEmail(options: {
  to: string;
  ownerName: string | null;
  chatbotName: string;
  visitorName: string | null;
  lastMessage: string | null;
  reason: "requested" | "ai_limit" | "conversation_limit" | "message_limit" | "ai_unavailable";
  conversationId: string;
}): Promise<EmailSendResult> {
  const transporter = createTransporter();
  if (!transporter) {
    if (process.env.NODE_ENV !== "production") {
      console.log(`[dev] Handoff alert for ${options.to}: ${options.chatbotName} / ${options.conversationId}`);
    }
    return { sent: false };
  }

  const siteName = "ICS";
  const inboxUrl = `${getAppUrl()}/dashboard/conversations?id=${encodeURIComponent(options.conversationId)}`;
  const visitor = options.visitorName || "A visitor";
  const reasonText =
    options.reason === "requested"
      ? `${visitor} asked to talk to a person.`
      : options.reason === "ai_limit"
        ? `${visitor} is waiting for a reply. Your plan's AI replies for this month are used up, so the chatbot handed the chat to you.`
        : options.reason === "message_limit"
          ? `${visitor} has written more messages than your plan allows in one chat, so the chatbot handed the chat to you.`
          : options.reason === "ai_unavailable"
            ? `${visitor} is waiting. The AI could not answer in time, so the chatbot handed the chat to you.`
          : `${visitor} started a new chat. Your plan's conversations for this month are used up, so the chatbot took their message and handed the chat to you.`;

  const html = buildEmailHtml({
    siteName,
    preheader: `${visitor} is waiting in ${options.chatbotName}`,
    badge: "Chat waiting",
    title: `A customer is waiting in ${escapeHtml(options.chatbotName)}`,
    greeting: `Hello ${escapeHtml(options.ownerName || "there")},`,
    bodyParagraphs: [escapeHtml(reasonText), "Reply from your inbox and the customer sees it in the chat."],
    ...(options.lastMessage ? { quote: escapeHtml(options.lastMessage.slice(0, 500)) } : {}),
    cta: { label: "Open the chat", url: inboxUrl },
    recipientEmail: options.to,
  });

  try {
    await transporter.sendMail({
      from: getFromAddress(siteName),
      to: options.to,
      subject: `${visitor} is waiting for a reply - ${options.chatbotName}`,
      html,
    });
    return { sent: true };
  } catch (error) {
    console.error("Failed to send handoff alert email:", error);
    return { sent: false };
  }
}

export async function sendUsageAlertEmail(options: {
  to: string;
  ownerName: string | null;
  meterLabel: string;
  used: number;
  max: number;
  threshold: number;
}): Promise<EmailSendResult> {
  const transporter = createTransporter();
  if (!transporter) return { sent: false };

  const siteName = "ICS";
  const atLimit = options.threshold >= 100;
  const usageUrl = `${getAppUrl()}/dashboard/limits`;
  const used = options.used.toLocaleString("en-IN");
  const max = options.max.toLocaleString("en-IN");
  const title = atLimit
    ? `Your ${options.meterLabel} for this month are used up`
    : `You have used ${options.threshold}% of this month's ${options.meterLabel}`;
  const html = buildEmailHtml({
    siteName,
    preheader: `${used} of ${max} ${options.meterLabel} used`,
    badge: "Usage",
    title: escapeHtml(title),
    greeting: `Hello ${escapeHtml(options.ownerName || "there")},`,
    bodyParagraphs: [
      escapeHtml(`${used} of ${max} ${options.meterLabel} are used this month.`),
      atLimit
        ? "Your chatbot does not go silent. From now until the 1st, it takes each visitor's details and hands the chat to your inbox, so you can reply yourself."
        : "Nothing is charged extra and nothing switches off. If you reach the limit, chats are handed to you instead of the chatbot answering.",
    ],
    cta: { label: "See usage", url: usageUrl },
    recipientEmail: options.to,
  });

  try {
    await transporter.sendMail({ from: getFromAddress(siteName), to: options.to, subject: title, html });
    return { sent: true };
  } catch (error) {
    console.error("Failed to send usage alert email:", error);
    return { sent: false };
  }
}

export async function sendCancellationEmail(options: {
  to: string;
  name: string | null;
  accessUntil: Date | null;
  refundedPaise: number;
  pendingPaise: number;
  creditNotes: string[];
}): Promise<EmailSendResult> {
  const transporter = createTransporter();
  if (!transporter) return { sent: false };

  const siteName = "ICS";
  const rupees = (paise: number) =>
    `₹${(paise / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const until = options.accessUntil
    ? options.accessUntil.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" })
    : null;
  const paragraphs = [
    options.refundedPaise > 0 || options.pendingPaise > 0
      ? "Your plan has ended today. You will not be charged again."
      : until
        ? `Your plan stays active until ${until}. You will not be charged again.`
        : "Your plan is cancelled. You will not be charged again.",
  ];
  if (options.refundedPaise > 0) {
    paragraphs.push(
      `We have refunded ${rupees(options.refundedPaise)} for the unused days to the card or UPI account you paid with. Banks usually show it within 5 to 7 working days.`
    );
  }
  if (options.pendingPaise > 0) {
    paragraphs.push(
      `${rupees(options.pendingPaise)} could not be refunded automatically. Our team has been alerted and will send it; you do not need to do anything.`
    );
  }
  if (options.creditNotes.length > 0) {
    paragraphs.push(`GST credit note${options.creditNotes.length > 1 ? "s" : ""}: ${options.creditNotes.join(", ")}.`);
  }
  paragraphs.push("Your chatbots, chats and leads stay in your account. You can download all of it from Settings at any time.");

  const html = buildEmailHtml({
    siteName,
    preheader: "Your plan is cancelled",
    badge: "Billing",
    title: "Your plan is cancelled",
    greeting: `Hello ${escapeHtml(options.name || "there")},`,
    bodyParagraphs: paragraphs.map((text) => escapeHtml(text)),
    cta: { label: "Download your data", url: `${getAppUrl()}/dashboard/settings` },
    recipientEmail: options.to,
  });

  try {
    await transporter.sendMail({ from: getFromAddress(siteName), to: options.to, subject: "Your ICS plan is cancelled", html });
    return { sent: true };
  } catch (error) {
    console.error("Failed to send cancellation email:", error);
    return { sent: false };
  }
}
