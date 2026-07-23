import nodemailer from "nodemailer";
import { getSiteSettings } from "@/lib/site-settings.server";
import { getDefaultSiteName } from "@/lib/brand";
import { brand } from "@/tailwind.config";

export type EmailSendResult = {
  sent: boolean;
  verificationUrl?: string;
  resetUrl?: string;
};

// Create reusable transporter
const createTransporter = () => {
  // Check if SMTP is configured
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

  // Gmail requires the From address to match the authenticated account
  if (process.env.SMTP_HOST?.includes("gmail") && smtpUser) {
    return `"${siteName}" <${smtpUser}>`;
  }

  if (configuredFrom) {
    return configuredFrom.includes("<") ? configuredFrom : `"${siteName}" <${configuredFrom}>`;
  }

  return smtpUser ? `"${siteName}" <${smtpUser}>` : siteName;
}

function logDevVerificationEmail(email: string, name: string | null, verificationUrl: string) {
  console.log("\n=== EMAIL VERIFICATION (not sent via SMTP) ===");
  console.log(`To: ${email}`);
  console.log(`Name: ${name || "N/A"}`);
  console.log(`Verification URL: ${verificationUrl}`);
  console.log("============================================\n");
}

export async function sendVerificationEmail(
  email: string,
  name: string | null,
  token: string
): Promise<EmailSendResult> {
  const siteSettings = await getSiteSettings();
  const baseUrl = siteSettings.appBaseUrl || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const verificationUrl = `${baseUrl}/verify-email?token=${token}`;
  const siteName = siteSettings.siteName || getDefaultSiteName();

  const transporter = createTransporter();

  if (!transporter) {
    console.warn("SMTP is not configured. Email verification will not be sent.");
    logDevVerificationEmail(email, name, verificationUrl);
    return { sent: false, verificationUrl };
  }

  const emailHtml = `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <meta http-equiv="X-UA-Compatible" content="IE=edge">
        <title>Verify Your Email - ${siteName}</title>
        <!--[if mso]>
        <style type="text/css">
          table {border-collapse:collapse;border-spacing:0;margin:0;}
          div, td {padding:0;}
          div {margin:0 !important;}
        </style>
        <![endif]-->
      </head>
      <body style="margin: 0; padding: 0; background-color: #f5f7fa; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
        <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color: #f5f7fa; padding: 40px 20px;">
          <tr>
            <td align="center">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="600" style="max-width: 600px; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);">
                
                <!-- Header with Gradient -->
                <tr>
                  <td style="background: linear-gradient(135deg, ${brand.blue} 0%, ${brand.purple} 50%, #f093fb 100%); padding: 50px 40px; text-align: center; position: relative; overflow: hidden;">
                    <!-- Decorative circles -->
                    <div style="position: absolute; top: -50px; right: -50px; width: 200px; height: 200px; background: rgba(255, 255, 255, 0.1); border-radius: 50%;"></div>
                    <div style="position: absolute; bottom: -30px; left: -30px; width: 150px; height: 150px; background: rgba(255, 255, 255, 0.08); border-radius: 50%;"></div>
                    
                    <!-- Logo/Icon -->
                    <div style="position: relative; z-index: 1; margin-bottom: 20px;">
                      <div style="width: 80px; height: 80px; background: rgba(255, 255, 255, 0.2); border-radius: 20px; margin: 0 auto; display: flex; align-items: center; justify-content: center; backdrop-filter: blur(10px); border: 2px solid rgba(255, 255, 255, 0.3);">
                        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style="color: white;">
                          <path d="M21 15.46l-5.27-.61-2.52 2.52a15.045 15.045 0 01-6.59-6.59l2.53-2.53L8.54 3H3.03C2.45 13.18 10.82 21.55 21 20.97v-5.51z" fill="currentColor"/>
                        </svg>
                      </div>
                    </div>
                    
                    <!-- Title -->
                    <h1 style="position: relative; z-index: 1; color: #ffffff; margin: 0; font-size: 32px; font-weight: 700; letter-spacing: -0.5px; text-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);">
                      Welcome to ${siteName}! 🎉
                    </h1>
                    <p style="position: relative; z-index: 1; color: rgba(255, 255, 255, 0.95); margin: 12px 0 0 0; font-size: 16px; font-weight: 400;">
                      Let's get you started
                    </p>
                  </td>
                </tr>
                
                <!-- Main Content -->
                <tr>
                  <td style="padding: 50px 40px;">
                    <!-- Greeting -->
                    <h2 style="margin: 0 0 20px 0; font-size: 24px; font-weight: 600; color: #1a202c; line-height: 1.3;">
                      Hi ${name || "there"}! 👋
                    </h2>
                    
                    <p style="margin: 0 0 24px 0; font-size: 16px; line-height: 1.6; color: #4a5568;">
                      Thank you for signing up for ${siteName}! We're excited to have you on board. To complete your registration and start using our AI-powered customer support platform, please verify your email address.
                    </p>
                    
                    <!-- Verification Button -->
                    <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin: 40px 0;">
                      <tr>
                        <td align="center" style="padding: 0;">
                          <a href="${verificationUrl}" style="display: inline-block; padding: 16px 40px; background: linear-gradient(135deg, ${brand.blue} 0%, ${brand.purple} 100%); color: #ffffff; text-decoration: none; border-radius: 12px; font-weight: 600; font-size: 16px; box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4); transition: all 0.3s ease;">
                            ✨ Verify Email Address
                          </a>
                        </td>
                      </tr>
                    </table>
                    
                    <!-- Alternative Link -->
                    <div style="background-color: #f7fafc; border-left: 4px solid ${brand.blue}; padding: 16px 20px; border-radius: 8px; margin: 32px 0;">
                      <p style="margin: 0 0 8px 0; font-size: 13px; font-weight: 600; color: #2d3748; text-transform: uppercase; letter-spacing: 0.5px;">
                        Or copy this link:
                      </p>
                      <p style="margin: 0; font-size: 13px; color: ${brand.blue}; word-break: break-all; font-family: 'Courier New', monospace;">
                        ${verificationUrl}
                      </p>
                    </div>
                    
                    <!-- Info Box -->
                    <div style="background: linear-gradient(135deg, #f6f8fb 0%, #e9ecef 100%); border-radius: 12px; padding: 24px; margin: 32px 0; border: 1px solid #e2e8f0;">
                      <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                        <tr>
                          <td width="40" valign="top">
                            <div style="width: 32px; height: 32px; background: linear-gradient(135deg, ${brand.blue} 0%, ${brand.purple} 100%); border-radius: 8px; display: flex; align-items: center; justify-content: center;">
                              <span style="color: white; font-size: 18px;">⏰</span>
                            </div>
                          </td>
                          <td valign="top" style="padding-left: 16px;">
                            <p style="margin: 0 0 4px 0; font-size: 14px; font-weight: 600; color: #2d3748;">
                              Link Expires in 24 Hours
                            </p>
                            <p style="margin: 0; font-size: 13px; color: #718096; line-height: 1.5;">
                              For security reasons, this verification link will expire after 24 hours. If you need a new link, please register again.
                            </p>
                          </td>
                        </tr>
                      </table>
                    </div>
                    
                    <!-- Security Note -->
                    <div style="margin-top: 32px; padding-top: 24px; border-top: 1px solid #e2e8f0;">
                      <p style="margin: 0; font-size: 13px; color: #a0aec0; line-height: 1.6; text-align: center;">
                        🔒 If you didn't create an account with ${siteName}, you can safely ignore this email. Your account will not be activated without verification.
                      </p>
                    </div>
                  </td>
                </tr>
                
                <!-- Footer -->
                <tr>
                  <td style="background-color: #f7fafc; padding: 32px 40px; text-align: center; border-top: 1px solid #e2e8f0;">
                    <p style="margin: 0 0 16px 0; font-size: 14px; font-weight: 600; color: #2d3748;">
                      Need Help?
                    </p>
                    <p style="margin: 0 0 24px 0; font-size: 13px; color: #718096; line-height: 1.6;">
                      If you're having trouble verifying your email, please contact our support team and we'll be happy to help.
                    </p>
                    
                    <!-- Social Links (Optional) -->
                    <table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center" style="margin: 0 auto 24px;">
                      <tr>
                        <td style="padding: 0 8px;">
                          <a href="#" style="display: inline-block; width: 36px; height: 36px; background-color: ${brand.blue}; border-radius: 8px; text-align: center; line-height: 36px; text-decoration: none;">
                            <span style="color: white; font-size: 16px;">📧</span>
                          </a>
                        </td>
                        <td style="padding: 0 8px;">
                          <a href="#" style="display: inline-block; width: 36px; height: 36px; background-color: ${brand.blue}; border-radius: 8px; text-align: center; line-height: 36px; text-decoration: none;">
                            <span style="color: white; font-size: 16px;">💬</span>
                          </a>
                        </td>
                        <td style="padding: 0 8px;">
                          <a href="#" style="display: inline-block; width: 36px; height: 36px; background-color: ${brand.blue}; border-radius: 8px; text-align: center; line-height: 36px; text-decoration: none;">
                            <span style="color: white; font-size: 16px;">🌐</span>
                          </a>
                        </td>
                      </tr>
                    </table>
                    
                    <p style="margin: 0; font-size: 12px; color: #a0aec0; line-height: 1.6;">
                      © ${new Date().getFullYear()} ${siteName}. All rights reserved.<br>
                      This email was sent to ${email}
                    </p>
                  </td>
                </tr>
                
              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>
  `;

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
    return { sent: true, verificationUrl };
  } catch (error: any) {
    console.error("Failed to send verification email:", error?.message || error);

    logDevVerificationEmail(email, name, verificationUrl);

    if (process.env.NODE_ENV === "development") {
      return { sent: false, verificationUrl };
    }

    throw error;
  }
}

export async function sendPasswordResetEmail(
  email: string,
  name: string | null,
  token: string
) {
  const siteSettings = await getSiteSettings();
  const baseUrl = siteSettings.appBaseUrl || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const resetUrl = `${baseUrl}/reset-password?token=${token}`;
  const siteName = siteSettings.siteName || getDefaultSiteName();

  // Check if SMTP is configured
  const transporter = createTransporter();

  if (!transporter) {
    console.warn("SMTP is not configured. Password reset email will not work.");
    console.log("Reset URL:", resetUrl);
    // In development, log the URL instead of failing
    if (process.env.NODE_ENV === "development") {
      console.log("=== PASSWORD RESET (DEV MODE) ===");
      console.log(`To: ${email}`);
      console.log(`Reset URL: ${resetUrl}`);
      console.log("=================================");
      return;
    }
    throw new Error("Email service (SMTP) is not configured");
  }

  const emailHtml = `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <meta http-equiv="X-UA-Compatible" content="IE=edge">
        <title>Reset Your Password - ${siteName}</title>
        <!--[if mso]>
        <style type="text/css">
          table {border-collapse:collapse;border-spacing:0;margin:0;}
          div, td {padding:0;}
          div {margin:0 !important;}
        </style>
        <![endif]-->
      </head>
      <body style="margin: 0; padding: 0; background-color: #f5f7fa; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
        <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color: #f5f7fa; padding: 40px 20px;">
          <tr>
            <td align="center">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="600" style="max-width: 600px; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);">
                
                <!-- Header with Gradient -->
                <tr>
                  <td style="background: linear-gradient(135deg, #f093fb 0%, #f5576c 50%, #4facfe 100%); padding: 50px 40px; text-align: center; position: relative; overflow: hidden;">
                    <!-- Decorative circles -->
                    <div style="position: absolute; top: -50px; right: -50px; width: 200px; height: 200px; background: rgba(255, 255, 255, 0.1); border-radius: 50%;"></div>
                    <div style="position: absolute; bottom: -30px; left: -30px; width: 150px; height: 150px; background: rgba(255, 255, 255, 0.08); border-radius: 50%;"></div>
                    
                    <!-- Logo/Icon -->
                    <div style="position: relative; z-index: 1; margin-bottom: 20px;">
                      <div style="width: 80px; height: 80px; background: rgba(255, 255, 255, 0.2); border-radius: 20px; margin: 0 auto; display: flex; align-items: center; justify-content: center; backdrop-filter: blur(10px); border: 2px solid rgba(255, 255, 255, 0.3);">
                        <span style="color: white; font-size: 40px;">🔐</span>
                      </div>
                    </div>
                    
                    <!-- Title -->
                    <h1 style="position: relative; z-index: 1; color: #ffffff; margin: 0; font-size: 32px; font-weight: 700; letter-spacing: -0.5px; text-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);">
                      Reset Your Password
                    </h1>
                    <p style="position: relative; z-index: 1; color: rgba(255, 255, 255, 0.95); margin: 12px 0 0 0; font-size: 16px; font-weight: 400;">
                      We'll help you get back into your account
                    </p>
                  </td>
                </tr>
                
                <!-- Main Content -->
                <tr>
                  <td style="padding: 50px 40px;">
                    <!-- Greeting -->
                    <h2 style="margin: 0 0 20px 0; font-size: 24px; font-weight: 600; color: #1a202c; line-height: 1.3;">
                      Hi ${name || "there"}! 👋
                    </h2>
                    
                    <p style="margin: 0 0 24px 0; font-size: 16px; line-height: 1.6; color: #4a5568;">
                      We received a request to reset your password for your ${siteName} account. Click the button below to create a new password. If you didn't request this, you can safely ignore this email.
                    </p>
                    
                    <!-- Reset Button -->
                    <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin: 40px 0;">
                      <tr>
                        <td align="center" style="padding: 0;">
                          <a href="${resetUrl}" style="display: inline-block; padding: 16px 40px; background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); color: #ffffff; text-decoration: none; border-radius: 12px; font-weight: 600; font-size: 16px; box-shadow: 0 4px 15px rgba(245, 87, 108, 0.4); transition: all 0.3s ease;">
                            🔑 Reset Password
                          </a>
                        </td>
                      </tr>
                    </table>
                    
                    <!-- Alternative Link -->
                    <div style="background-color: #f7fafc; border-left: 4px solid #f5576c; padding: 16px 20px; border-radius: 8px; margin: 32px 0;">
                      <p style="margin: 0 0 8px 0; font-size: 13px; font-weight: 600; color: #2d3748; text-transform: uppercase; letter-spacing: 0.5px;">
                        Or copy this link:
                      </p>
                      <p style="margin: 0; font-size: 13px; color: #f5576c; word-break: break-all; font-family: 'Courier New', monospace;">
                        ${resetUrl}
                      </p>
                    </div>
                    
                    <!-- Info Box -->
                    <div style="background: linear-gradient(135deg, #fff5f5 0%, #fed7d7 100%); border-radius: 12px; padding: 24px; margin: 32px 0; border: 1px solid #fc8181;">
                      <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                        <tr>
                          <td width="40" valign="top">
                            <div style="width: 32px; height: 32px; background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); border-radius: 8px; display: flex; align-items: center; justify-content: center;">
                              <span style="color: white; font-size: 18px;">⏰</span>
                            </div>
                          </td>
                          <td valign="top" style="padding-left: 16px;">
                            <p style="margin: 0 0 4px 0; font-size: 14px; font-weight: 600; color: #2d3748;">
                              Link Expires in 1 Hour
                            </p>
                            <p style="margin: 0; font-size: 13px; color: #718096; line-height: 1.5;">
                              For security reasons, this password reset link will expire after 1 hour. If you need a new link, please request another password reset.
                            </p>
                          </td>
                        </tr>
                      </table>
                    </div>
                    
                    <!-- Security Note -->
                    <div style="margin-top: 32px; padding-top: 24px; border-top: 1px solid #e2e8f0;">
                      <p style="margin: 0; font-size: 13px; color: #a0aec0; line-height: 1.6; text-align: center;">
                        🔒 If you didn't request a password reset, please ignore this email. Your password will remain unchanged.
                      </p>
                    </div>
                  </td>
                </tr>
                
                <!-- Footer -->
                <tr>
                  <td style="background-color: #f7fafc; padding: 32px 40px; text-align: center; border-top: 1px solid #e2e8f0;">
                    <p style="margin: 0 0 16px 0; font-size: 14px; font-weight: 600; color: #2d3748;">
                      Need Help?
                    </p>
                    <p style="margin: 0 0 24px 0; font-size: 13px; color: #718096; line-height: 1.6;">
                      If you're having trouble resetting your password, please contact our support team and we'll be happy to help.
                    </p>
                    
                    <p style="margin: 0; font-size: 12px; color: #a0aec0; line-height: 1.6;">
                      © ${new Date().getFullYear()} ${siteName}. All rights reserved.<br>
                      This email was sent to ${email}
                    </p>
                  </td>
                </tr>
                
              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>
  `;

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
    // In development, log the URL instead of failing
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

export async function sendTicketReplyEmail(
  email: string,
  name: string,
  ticketId: string,
  replyContent: string,
  chatbotId: string
) {
  const siteSettings = await getSiteSettings();
  const baseUrl = siteSettings.appBaseUrl || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const ticketUrl = `${baseUrl}/my-tickets/${ticketId}`;
  const siteName = siteSettings.siteName || getDefaultSiteName();

  const transporter = createTransporter();

  if (!transporter) {
    console.warn("SMTP is not configured. Ticket reply email will not work.");
    if (process.env.NODE_ENV === "development") {
      console.log(`=== TICKET REPLY (DEV MODE) ===\nTo: ${email}\nTicket URL: ${ticketUrl}\nContent: ${replyContent}\n=================================`);
      return;
    }
    throw new Error("Email service (SMTP) is not configured");
  }

  const emailHtml = `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="utf-8">
        <title>New Reply to Your Ticket - ${siteName}</title>
      </head>
      <body style="margin: 0; padding: 0; background-color: #f5f7fa; font-family: -apple-system, BlinkMacSystemFont, Arial, sans-serif;">
        <div style="max-width: 600px; margin: 40px auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);">
          <div style="background: linear-gradient(135deg, ${brand.blue} 0%, ${brand.violet} 100%); padding: 40px; text-align: center;">
            <h1 style="color: #ffffff; margin: 0; font-size: 28px;">Ticket Update</h1>
          </div>
          <div style="padding: 40px;">
            <p style="font-size: 16px; color: #4a5568;">Hi ${name},</p>
            <p style="font-size: 16px; color: #4a5568;">An agent has replied to your ticket (<strong>#${ticketId.slice(-6)}</strong>):</p>
            
            <div style="background-color: #f7fafc; border-left: 4px solid ${brand.blue}; padding: 20px; border-radius: 8px; margin: 24px 0; font-style: italic; color: #2d3748; white-space: pre-wrap;">${escapeHtml(replyContent)}</div>
            
            <a href="${ticketUrl}" style="display: inline-block; padding: 14px 32px; background: linear-gradient(135deg, ${brand.blue} 0%, ${brand.violet} 100%); color: #ffffff; text-decoration: none; border-radius: 8px; font-weight: 600; text-align: center; margin-top: 10px;">View Full Ticket</a>
          </div>
          <div style="background-color: #f7fafc; padding: 24px; text-align: center; border-top: 1px solid #e2e8f0; font-size: 13px; color: #a0aec0;">
            © ${new Date().getFullYear()} ${siteName}. All rights reserved.
          </div>
        </div>
      </body>
    </html>
  `;

  try {
    const info = await transporter.sendMail({
      from: process.env.EMAIL_FROM || process.env.SMTP_USER,
      to: email,
      subject: `Update on your ticket #${ticketId.slice(-6)} - ${siteName}`,
      html: emailHtml,
    });
    console.log("Ticket reply email sent successfully:", info.messageId);
    return info;
  } catch (error) {
    console.error("Failed to send ticket reply email:", error);
    throw error;
  }
}

export async function sendReturnTicketEmail(
  email: string,
  name: string,
  ticketId: string,
  productName: string,
  reason: string,
  chatbotId: string
) {
  const siteSettings = await getSiteSettings();
  const baseUrl = siteSettings.appBaseUrl || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const queryParams = new URLSearchParams({
    chatbot: chatbotId,
    email: email,
    name: name
  }).toString();
  const ticketUrl = `${baseUrl}/my-tickets?${queryParams}`;
  const siteName = siteSettings.siteName || getDefaultSiteName();

  const transporter = createTransporter();

  if (!transporter) {
    console.warn("SMTP is not configured. Return ticket email will not work.");
    if (process.env.NODE_ENV === "development") {
      console.log(`=== RETURN TICKET (DEV MODE) ===\nTo: ${email}\nTicket URL: ${ticketUrl}\n=================================`);
      return;
    }
    throw new Error("Email service (SMTP) is not configured");
  }

  const emailHtml = `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="utf-8">
        <title>Product Return Request - ${siteName}</title>
      </head>
      <body style="margin: 0; padding: 0; background-color: #f5f7fa; font-family: -apple-system, BlinkMacSystemFont, Arial, sans-serif;">
        <div style="max-width: 600px; margin: 40px auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);">
          <div style="background: linear-gradient(135deg, ${brand.emerald} 0%, ${brand["emerald-dark"]} 100%); padding: 40px; text-align: center;">
            <h1 style="color: #ffffff; margin: 0; font-size: 28px;">Return Request Received</h1>
          </div>
          <div style="padding: 40px;">
            <p style="font-size: 16px; color: #4a5568;">Hi ${name},</p>
            <p style="font-size: 16px; color: #4a5568;">We have received your product return request. A support ticket (<strong>#${ticketId.slice(-6)}</strong>) has been automatically created for you.</p>
            
            <div style="background-color: #f7fafc; padding: 20px; border-radius: 8px; margin: 24px 0; border: 1px solid #e2e8f0;">
              <p style="margin: 0 0 8px 0; font-size: 14px; color: #718096; text-transform: uppercase;">Product</p>
              <p style="margin: 0 0 16px 0; font-size: 16px; color: #2d3748; font-weight: 600;">${escapeHtml(productName)}</p>
              
              <p style="margin: 0 0 8px 0; font-size: 14px; color: #718096; text-transform: uppercase;">Reason</p>
              <p style="margin: 0; font-size: 16px; color: #2d3748;">${escapeHtml(reason)}</p>
            </div>
            
            <p style="font-size: 16px; color: #4a5568;">You can track the status of your return request using the link below:</p>
            
            <a href="${ticketUrl}" style="display: inline-block; padding: 14px 32px; background: linear-gradient(135deg, ${brand.emerald} 0%, ${brand["emerald-dark"]} 100%); color: #ffffff; text-decoration: none; border-radius: 8px; font-weight: 600; text-align: center; margin-top: 10px;">Track Return Request</a>
          </div>
          <div style="background-color: #f7fafc; padding: 24px; text-align: center; border-top: 1px solid #e2e8f0; font-size: 13px; color: #a0aec0;">
            © ${new Date().getFullYear()} ${siteName}. All rights reserved.
          </div>
        </div>
      </body>
    </html>
  `;

  try {
    const info = await transporter.sendMail({
      from: process.env.EMAIL_FROM || process.env.SMTP_USER,
      to: email,
      subject: `Product Return Request #${ticketId.slice(-6)} - ${siteName}`,
      html: emailHtml,
    });
    console.log("Return ticket email sent successfully:", info.messageId);
    return info;
  } catch (error) {
    console.error("Failed to send return ticket email:", error);
    throw error;
  }
}

export async function sendTrialExpiredEmail(
  email: string,
  name: string | null
): Promise<EmailSendResult> {
  const siteSettings = await getSiteSettings();
  const baseUrl = siteSettings.appBaseUrl || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const upgradeUrl = `${baseUrl}/dashboard/billing`;
  const siteName = siteSettings.siteName || getDefaultSiteName();
  const displayName = name || "there";

  const transporter = createTransporter();

  if (!transporter) {
    console.warn("SMTP is not configured. Trial expiry email will not be sent.");
    if (process.env.NODE_ENV === "development") {
      console.log(`=== TRIAL EXPIRED (DEV MODE) ===\nTo: ${email}\nUpgrade URL: ${upgradeUrl}\n================================`);
    }
    return { sent: false };
  }

  const emailHtml = `
    <!DOCTYPE html>
    <html lang="en">
      <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
      <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
        <div style="max-width: 560px; margin: 0 auto; padding: 24px;">
          <h2>Your ${escapeHtml(siteName)} trial has ended</h2>
          <p>Hi ${escapeHtml(displayName)},</p>
          <p>Your free trial has expired and access to paid features is now paused. Upgrade to continue using your chatbots and knowledge base.</p>
          <p><a href="${upgradeUrl}" style="display:inline-block;padding:12px 20px;background:#2563eb;color:#fff;text-decoration:none;border-radius:6px;">Upgrade now</a></p>
          <p style="color:#666;font-size:14px;">If you already upgraded, you can ignore this email.</p>
        </div>
      </body>
    </html>
  `;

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

// Simple helper to escape HTML entities
function escapeHtml(unsafe: string) {
  if (!unsafe) return '';
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
