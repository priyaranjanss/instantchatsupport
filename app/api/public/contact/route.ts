import { NextResponse } from "next/server";
import { jsonError } from "@/lib/api-route";
import { rateLimited } from "@/lib/rate-limit";
import { getPublicSite } from "@/lib/public-data.server";
import { sendContactInquiryEmail } from "@/lib/email";
import { CONTACT_TOPICS } from "@/lib/contact";

export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");

/** Contact-page form: validates, rate-limits per visitor and emails the published support address. */
export async function POST(req: Request) {
  const limited = await rateLimited(req, "contact:send", 5, 60 * 60_000);
  if (limited) return limited;

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return jsonError("Invalid request", 400);

  // Honeypot: real visitors never see or fill this field. Pretend success so bots learn nothing.
  if (text(body.website, 200)) return NextResponse.json({ ok: true });

  const name = text(body.name, 100);
  const email = text(body.email, 254).toLowerCase();
  const company = text(body.company, 120) || null;
  const topic = (CONTACT_TOPICS as readonly string[]).includes(body.topic) ? (body.topic as string) : "Something else";
  const message = text(body.message, 5000);

  const errors: Record<string, string> = {};
  if (!name) errors.name = "Enter your name.";
  if (!EMAIL_RE.test(email)) errors.email = "Enter a valid email address.";
  if (message.length < 10) errors.message = "Tell us a little more (at least 10 characters).";
  if (Object.keys(errors).length) {
    return NextResponse.json({ error: "Please check the highlighted fields.", fields: errors }, { status: 400 });
  }

  const site = await getPublicSite();
  // Published support address first; otherwise a private inbox from the environment.
  const inbox = site.contactEmail || process.env.CONTACT_INBOX?.trim() || null;
  if (!inbox) {
    return jsonError("Messages can't be sent right now. Please try again later.", 503);
  }

  try {
    await sendContactInquiryEmail(inbox, { name, email, company, topic, message });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Contact inquiry email failed:", error);
    return NextResponse.json(
      {
        error: site.contactEmail
          ? `We couldn't send your message. Please email us at ${site.contactEmail} instead.`
          : "We couldn't send your message. Please try again in a few minutes.",
      },
      { status: 502 }
    );
  }
}
