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

// Master HTML Layout Builder with Project Dark Navy Header & Footer
function buildEmailHtml(options: {
  siteName: string;
  preheader: string;
  badge?: string;
  title: string;
  greeting?: string;
  bodyParagraphs: string[];
  customBlockHtml?: string;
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
    customBlockHtml,
    cta,
    detailsGrid,
    secondaryLinkUrl,
    noticeBox,
    recipientEmail,
  } = options;

  const currentYear = new Date().getFullYear();

  return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <title>${title} - ${siteName}</title>
    <!--[if mso]>
    <style type="text/css">
      table {border-collapse:collapse;border-spacing:0;margin:0;}
      div, td {padding:0;}
      div {margin:0 !important;}
    </style>
    <![endif]-->
  </head>
  <body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; -webkit-font-smoothing: antialiased;">
    
    <!-- Hidden Preheader Snippet -->
    <div style="display: none; font-size: 1px; line-height: 1px; max-height: 0px; max-width: 0px; opacity: 0; overflow: hidden; mso-hide: all;">
      ${preheader}
    </div>

    <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color: #f1f5f9; padding: 40px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="max-width: 560px; background-color: #ffffff; border-radius: 12px; border: 1px solid #cbd5e1; overflow: hidden; box-shadow: 0 10px 25px -5px rgba(11, 15, 25, 0.08);">
            
            <!-- Dark Navy Brand Header -->
            <tr>
              <td style="padding: 28px 36px; background-color: #0b0f19;">
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                  <tr>
                    <td>
                      <span style="font-size: 20px; font-weight: 700; color: #ffffff; letter-spacing: -0.5px;">
                        ${siteName}
                      </span>
                    </td>
                    ${
                      badge
                        ? `<td align="right">
                      <span style="display: inline-block; padding: 4px 10px; background-color: rgba(67, 108, 244, 0.2); border: 1px solid rgba(96, 165, 250, 0.3); border-radius: 4px; font-size: 11px; font-weight: 600; color: #60a5fa; letter-spacing: 0.5px; text-transform: uppercase;">
                        ${badge}
                      </span>
                    </td>`
                        : ""
                    }
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Main Content Area -->
            <tr>
              <td style="padding: 36px;">
                
                <h1 style="margin: 0 0 20px 0; font-size: 22px; font-weight: 700; color: #0f172a; letter-spacing: -0.4px; line-height: 1.3;">
                  ${title}
                </h1>

                ${
                  greeting
                    ? `<p style="margin: 0 0 16px 0; font-size: 15px; font-weight: 600; color: #1e293b;">
                  ${greeting}
                </p>`
                    : ""
                }

                ${bodyParagraphs
                  .map(
                    (p) =>
                      `<p style="margin: 0 0 16px 0; font-size: 15px; line-height: 1.6; color: #334155;">${p}</p>`
                  )
                  .join("")}

                ${customBlockHtml || ""}

                ${
                  detailsGrid && detailsGrid.length > 0
                    ? `<table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin: 24px 0; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
                  ${detailsGrid
                    .map(
                      (item, idx) => `
                    <tr>
                      <td style="padding: 12px 16px; font-size: 12px; font-weight: 600; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; width: 35%; border-bottom: ${
                        idx < detailsGrid.length - 1 ? "1px solid #e2e8f0" : "none"
                      };">
                        ${item.label}
                      </td>
                      <td style="padding: 12px 16px; font-size: 14px; font-weight: 500; color: #0f172a; border-bottom: ${
                        idx < detailsGrid.length - 1 ? "1px solid #e2e8f0" : "none"
                      };">
                        ${item.value}
                      </td>
                    </tr>
                  `
                    )
                    .join("")}
                </table>`
                    : ""
                }

                ${
                  cta
                    ? `<table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin: 32px 0 24px 0;">
                  <tr>
                    <td align="left">
                      <a href="${cta.url}" target="_blank" style="display: inline-block; padding: 13px 28px; background-color: #436cf4; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 15px; text-align: center; box-shadow: 0 2px 4px rgba(67, 108, 244, 0.25);">
                        ${cta.label}
                      </a>
                    </td>
                  </tr>
                </table>`
                    : ""
                }

                ${
                  secondaryLinkUrl
                    ? `<div style="margin: 24px 0 0 0; padding: 16px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px;">
                  <p style="margin: 0 0 6px 0; font-size: 12px; font-weight: 600; color: #475569; text-transform: uppercase; letter-spacing: 0.5px;">
                    Or copy and paste this link into your browser:
                  </p>
                  <p style="margin: 0; font-size: 13px; color: #436cf4; word-break: break-all; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;">
                    ${secondaryLinkUrl}
                  </p>
                </div>`
                    : ""
                }

                ${
                  noticeBox
                    ? `<div style="margin: 24px 0 0 0; padding: 14px 16px; background-color: #f8fafc; border-left: 3px solid #436cf4; border-radius: 4px;">
                  <p style="margin: 0 0 4px 0; font-size: 13px; font-weight: 600; color: #0f172a;">
                    ${noticeBox.title}
                  </p>
                  <p style="margin: 0; font-size: 13px; color: #64748b; line-height: 1.5;">
                    ${noticeBox.text}
                  </p>
                </div>`
                    : ""
                }

              </td>
            </tr>

            <!-- Dark Navy Brand Footer -->
            <tr>
              <td style="padding: 24px 36px; background-color: #0b0f19; border-top: 1px solid #1e293b; text-align: center;">
                <p style="margin: 0 0 6px 0; font-size: 12px; color: #94a3b8; line-height: 1.5;">
                  &copy; ${currentYear} ${siteName}. All rights reserved.
                </p>
                ${
                  recipientEmail
                    ? `<p style="margin: 0; font-size: 12px; color: #64748b;">
                  This email was sent to <span style="color: #94a3b8;">${recipientEmail}</span>
                </p>`
                    : ""
                }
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
  const verificationUrl = `${getAppUrl()}/verification?token=${token}`;
  const siteName = "ICS";

  const transporter = createTransporter();

  if (!transporter) {
    console.warn("SMTP is not configured. Verification email was not sent.");
    logDevVerificationEmail(email, verificationUrl);
    return { sent: false };
  }

  const emailHtml = buildEmailHtml({
    siteName,
    preheader: `Confirm your email address to complete your account setup.`,
    badge: "Account Security",
    title: "Verify your email address",
    greeting: `Hello ${name || "there"},`,
    bodyParagraphs: [
      `Welcome to ${siteName}. To finalize your registration and activate your secure account workspace, please confirm your email address below.`,
    ],
    cta: {
      label: "Verify Email Address",
      url: verificationUrl,
    },
    detailsGrid: [
      { label: "Account Email", value: email },
      { label: "Link Validity", value: "24 Hours" },
    ],
    secondaryLinkUrl: verificationUrl,
    noticeBox: {
      title: "Security Notice",
      text: `This link is valid for 24 hours. If you did not create an account with ${siteName}, no further action is required.`,
    },
    recipientEmail: email,
  });

  try {
    const fromAddress = getFromAddress(siteName);
    console.log(`Sending email from: ${fromAddress} to: ${email}`);

    const info = await transporter.sendMail({
      from: fromAddress,
      to: email,
      subject: `Verify your email address - ${siteName}`,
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

// 1b. Security notice when a signup attempt uses an already-registered email.
// The registration response itself stays generic; this email is the only signal.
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

  const emailHtml = buildEmailHtml({
    siteName,
    preheader: `Someone tried to create an account using your email address.`,
    badge: "Account Security",
    title: "Account registration attempt",
    greeting: `Hello ${name || "there"},`,
    bodyParagraphs: [
      `Someone tried to create a new ${siteName} account using this email address. Your existing account and password were not changed.`,
      `If this wasn't you, you can safely ignore this email.`,
    ],
    noticeBox: {
      title: "No action required",
      text: `For your privacy, we don't include account details or links in this notice.`,
    },
    recipientEmail: email,
  });

  try {
    const info = await transporter.sendMail({
      from: getFromAddress(siteName),
      to: email,
      subject: `Registration attempt on your ${siteName} account`,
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

  const emailHtml = buildEmailHtml({
    siteName,
    preheader: `Reset password request for your ${siteName} account.`,
    badge: "Password Reset",
    title: "Reset your password",
    greeting: `Hello ${name || "there"},`,
    bodyParagraphs: [
      `We received a request to reset the password associated with your ${siteName} account. Click the button below to choose a new password.`,
    ],
    cta: {
      label: "Reset Password",
      url: resetUrl,
    },
    detailsGrid: [
      { label: "Account Email", value: email },
      { label: "Link Validity", value: "1 Hour" },
    ],
    secondaryLinkUrl: resetUrl,
    noticeBox: {
      title: "Security Notice",
      text: `This link will expire in 1 hour. If you did not request a password reset, your account remains secure and no further action is needed.`,
    },
    recipientEmail: email,
  });

  try {
    const info = await transporter.sendMail({
      from: process.env.EMAIL_FROM || process.env.SMTP_USER,
      to: email,
      subject: `Reset your password - ${siteName}`,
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
    customBlockHtml: `
      <div style="margin: 20px 0; padding: 18px 20px; background-color: #f8fafc; border-left: 3px solid #436cf4; border-radius: 4px; color: #1e293b; font-size: 14px; line-height: 1.6; white-space: pre-wrap;">${escapeHtml(replyContent)}</div>
    `,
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
    customBlockHtml: `
      <div style="margin: 20px 0; padding: 18px 20px; background-color: #f8fafc; border-left: 3px solid #436cf4; border-radius: 4px; color: #1e293b; font-size: 14px; line-height: 1.6; white-space: pre-wrap;">${escapeHtml(replyContent)}</div>
    `,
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
      )} has expired. Access to your active workspace, knowledge base training, and live support routing is currently paused.`,
      `Upgrade your plan to resume service without interruption.`,
    ],
    cta: {
      label: "Upgrade Account",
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
        ? `Your ${escapeHtml(siteName)} trial (${escapeHtml(planLabel)} plan) ends on ${escapeHtml(endDate)} — in ${daysLeft} day${daysLeft === 1 ? "" : "s"}. Add a plan to keep your chatbots, knowledge base and live support running without interruption.`
        : `Your ${escapeHtml(planLabel)} plan's current period ends on ${escapeHtml(endDate)} — in ${daysLeft} day${daysLeft === 1 ? "" : "s"}. Renew before then to avoid service pauses.`,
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
    customBlockHtml: `
      <div style="margin: 20px 0; padding: 18px 20px; background-color: #f8fafc; border-left: 3px solid #436cf4; border-radius: 4px; color: #1e293b; font-size: 14px; line-height: 1.6; white-space: pre-wrap;">${escapeHtml(inquiry.message)}</div>
    `,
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
