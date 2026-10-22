import nodemailer from "nodemailer";

const createTransporter = () => {
    if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
        return null;
    }

    return nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT || "587"),
        secure: process.env.SMTP_SECURE === "true" || process.env.SMTP_PORT === "465",
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
        },
    });
};

function collectEmails(value: unknown, into: Set<string>, depth = 0) {
    if (depth > 3 || value == null) return;
    if (typeof value === "string") {
        if (/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(value.trim())) into.add(value.trim().toLowerCase());
        return;
    }
    if (typeof value === "object") {
        for (const child of Object.values(value as Record<string, unknown>)) collectEmails(child, into, depth + 1);
    }
}

export async function sendEmail(
    config: Record<string, any>,
    triggerData: any,
    workflow: any
): Promise<any> {
    const { to, subject, body } = config;

    const transporter = createTransporter();

    if (!transporter) {
        console.warn("SMTP not configured, skipping email");
        return { success: false, error: "SMTP not configured" };
    }

    try {
        // Only the workflow owner or people in the triggering event, so workflows can't relay mail to arbitrary addresses.
        const allowed = new Set<string>();
        if (workflow.user?.email) allowed.add(String(workflow.user.email).toLowerCase());
        collectEmails(triggerData?.data, allowed);

        const recipients = typeof to === "string" && to.trim()
            ? to.split(/[,;]/).map((addr: string) => addr.trim().toLowerCase()).filter(Boolean)
            : [String(workflow.user?.email || "").toLowerCase()].filter(Boolean);

        if (recipients.length === 0 || recipients.some((addr: string) => !allowed.has(addr))) {
            return { success: false, error: "Recipient must be the workflow owner or a contact from the triggering event" };
        }

        const emailTo = recipients.join(", ");

        await transporter.sendMail({
            from: process.env.EMAIL_FROM || process.env.SMTP_USER,
            to: emailTo,
            subject: String(subject || "Workflow Notification").replace(/[\r\n]+/g, " ").slice(0, 200),
            html: body || `<p>A workflow has been triggered.</p>`,
        });

        return { success: true, message: `Email sent to ${emailTo}` };
    } catch (error: any) {
        console.error("Workflow send_email failed:", error);
        return { success: false, error: "Failed to send email" };
    }
}
