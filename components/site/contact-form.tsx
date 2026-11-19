"use client";

import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/console/page";
import { CONTACT_TOPICS, type ContactTopic } from "@/lib/contact";
import { cn } from "@/lib/utils";

type FieldErrors = Partial<Record<"name" | "email" | "message", string>>;

const EMPTY = { name: "", email: "", company: "", message: "", website: "" };

/** Contact form: posts to /api/public/contact, which emails the support inbox. */
export default function ContactForm({ email, canSend }: { email: string | null; canSend: boolean }) {
  const [form, setForm] = useState(EMPTY);
  const [topic, setTopic] = useState<ContactTopic>(CONTACT_TOPICS[0]);
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [sentTo, setSentTo] = useState("");

  const update = (key: keyof typeof EMPTY) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((current) => ({ ...current, [key]: event.target.value }));
    if (key in fieldErrors) setFieldErrors((current) => ({ ...current, [key]: undefined }));
  };

  if (!canSend) {
    return (
      <div className="rounded-2xl border border-border bg-white p-6 text-sm text-muted-foreground">
        A contact address has not been configured yet. Existing customers can open a ticket from Help &amp; support in their dashboard.
      </div>
    );
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setState("sending");
    setError(null);
    setFieldErrors({});
    try {
      const res = await fetch("/api/public/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, topic }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFieldErrors(data.fields || {});
        setError(data.error || "Something went wrong. Please try again.");
        setState("idle");
        return;
      }
      setSentTo(form.email);
      setForm(EMPTY);
      setState("sent");
    } catch {
      setError(email ? `We couldn't reach the server. Please email us at ${email} instead.` : "We couldn't reach the server. Please try again.");
      setState("idle");
    }
  };

  if (state === "sent") {
    return (
      <div className="flex flex-col items-center rounded-2xl border border-border bg-white px-6 py-14 text-center shadow-sm" role="status">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="h-6 w-6" />
        </span>
        <h3 className="mt-4 text-lg font-semibold">Message sent</h3>
        <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
          Thanks for getting in touch. We&apos;ll reply to <span className="font-medium text-foreground">{sentTo}</span> within one business day.
        </p>
        <Button variant="outline" className="mt-6" onClick={() => setState("idle")}>
          Send another message
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="rounded-2xl border border-border bg-white p-6 shadow-sm sm:p-8">
      <fieldset>
        <legend className="text-sm font-medium">What can we help with?</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {CONTACT_TOPICS.map((item) => {
            const active = item === topic;
            return (
              <button
                key={item}
                type="button"
                aria-pressed={active}
                onClick={() => setTopic(item)}
                className={cn(
                  "h-9 rounded-full border px-4 text-sm transition-colors",
                  active ? "border-navy bg-navy font-medium text-white" : "border-border text-muted-foreground hover:border-slate-300 hover:text-foreground"
                )}
              >
                {item}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <Field label="Your name" htmlFor="contact-name" error={fieldErrors.name}>
          <Input
            id="contact-name"
            required
            value={form.name}
            onChange={update("name")}
            autoComplete="name"
            aria-invalid={Boolean(fieldErrors.name)}
          />
        </Field>
        <Field label="Work email" htmlFor="contact-email" error={fieldErrors.email}>
          <Input
            id="contact-email"
            type="email"
            required
            value={form.email}
            onChange={update("email")}
            autoComplete="email"
            aria-invalid={Boolean(fieldErrors.email)}
          />
        </Field>
      </div>

      <Field label="Company" htmlFor="contact-company" hint="Optional" className="mt-4">
        <Input id="contact-company" value={form.company} onChange={update("company")} autoComplete="organization" />
      </Field>

      <Field label="Message" htmlFor="contact-message" error={fieldErrors.message} className="mt-4">
        <Textarea
          id="contact-message"
          required
          rows={6}
          value={form.message}
          onChange={update("message")}
          placeholder="Tell us about your business and what you'd like to do."
          aria-invalid={Boolean(fieldErrors.message)}
        />
      </Field>

      {/* Honeypot for bots. hidden removes it from the accessibility tree. */}
      <div hidden>
        <label htmlFor="contact-website">Website</label>
        <input
          id="contact-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={form.website}
          onChange={update("website")}
        />
      </div>

      {error ? (
        <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted-foreground">We only use your details to reply to this message.</p>
        <Button type="submit" size="lg" disabled={state === "sending"}>
          {state === "sending" ? "Sending…" : "Send message"}
        </Button>
      </div>
    </form>
  );
}
