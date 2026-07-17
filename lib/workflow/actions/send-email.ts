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
        const emailTo = to || workflow.user.email;

        await transporter.sendMail({
            from: process.env.EMAIL_FROM || process.env.SMTP_USER,
            to: emailTo,
            subject: subject || "Workflow Notification",
            html: body || `<p>A workflow has been triggered.</p>`,
        });

        return { success: true, message: `Email sent to ${emailTo}` };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}
