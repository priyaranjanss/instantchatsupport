"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { SiteLogo } from "@/components/site/site-header";
import { cn } from "@/lib/utils";

/* ---------- Left-panel content ---------- */

function AsideIntro({ eyebrow, title, body }: { eyebrow: string; title: string; body: string }) {
  return (
    <div>
      <p className="eyebrow text-primary-yellow">{eyebrow}</p>
      <h2 className="mt-3 text-3xl font-semibold leading-tight tracking-tight text-white text-balance xl:text-4xl">
        {title}
      </h2>
      <p className="mt-4 max-w-md text-base leading-7 text-white/70">{body}</p>
    </div>
  );
}

/** Label + description rows separated by thin rules. */
function AsideRows({ rows, numbered = false }: { rows: { title: string; body: string }[]; numbered?: boolean }) {
  return (
    <ol className="mt-10 max-w-md">
      {rows.map((row, index) => (
        <li key={row.title} className="flex gap-4 border-t border-white/15 py-4">
          {numbered ? (
            <span className="w-6 shrink-0 text-sm font-semibold tabular-nums text-primary-yellow">
              {String(index + 1).padStart(2, "0")}
            </span>
          ) : null}
          <div>
            <p className="text-sm font-semibold text-white">{row.title}</p>
            <p className="mt-1 text-sm leading-6 text-white/65">{row.body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function SignInAside() {
  return (
    <>
      <AsideIntro
        eyebrow="Welcome back"
        title="Your assistant kept working while you were away."
        body="Sign in to see what it handled, step into chats that need a person, and follow up on new leads."
      />
      <AsideRows
        rows={[
          { title: "Inbox", body: "Every conversation in one place, with AI and team replies in the same thread." },
          { title: "Leads", body: "Names and contact details collected during chats, ready for follow-up." },
          { title: "Tickets", body: "Questions the assistant couldn't answer, routed to your team." },
        ]}
      />
    </>
  );
}

export function RegisterAside({ trialDays }: { trialDays?: number }) {
  return (
    <>
      <AsideIntro
        eyebrow={trialDays ? `${trialDays}-day free trial` : "Free to start"}
        title="Answer customers instantly, from day one."
        body="Setup takes about ten minutes. No credit card, and no code beyond a single script tag."
      />
      <AsideRows
        numbered
        rows={[
          { title: "Create your workspace", body: "Name your assistant and choose how it should sound." },
          { title: "Add your content", body: "Upload documents, paste your FAQs or import pages from your website." },
          { title: "Go live", body: "Paste one script tag on your site, or install the WordPress plugin." },
        ]}
      />
    </>
  );
}

function DefaultAside() {
  return (
    <>
      <AsideIntro
        eyebrow="Instant Chat Support"
        title="Support that answers itself, and hands off when it should."
        body="AI answers from your own content, and your team takes over whenever a customer needs a person."
      />
      <AsideRows
        rows={[
          { title: "Trained on your content", body: "Documents, FAQs and web pages become instant, accurate answers." },
          { title: "Human handoff", body: "Take over any conversation from a shared inbox." },
          { title: "Leads and tickets", body: "Captured automatically, so nothing slips through." },
        ]}
      />
    </>
  );
}

/* ---------- Shell ---------- */

/**
 * Split auth layout: navy content panel on the left, form on the right.
 * The form comes first in the DOM (screen readers and mobile reach it first); the panel is moved left visually.
 * Every auth screen uses this so headings, widths and spacing stay identical.
 */
export default function AuthShell({
  title,
  description,
  children,
  footer,
  aside,
  asideNote = "Secure sign-in · Data encrypted in transit",
  wide = false,
}: {
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  aside?: ReactNode;
  /** Small line at the bottom of the content panel. Defaults to the sign-in wording. */
  asideNote?: ReactNode;
  wide?: boolean;
}) {
  return (
    <div className={cn("grid min-h-[100dvh] bg-white", !wide && "lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]")}>
      {/* Form */}
      {/* Extra bottom space on phones keeps the chat launcher from covering the terms and privacy line. */}
      <main className={cn("flex flex-col px-5 pb-24 pt-6 sm:px-10 sm:pb-6", !wide && "bg-canvas")}>
        <div className={cn("flex items-center justify-between", !wide && "lg:justify-end")}>
          <span className={cn(!wide && "lg:hidden")}>
            <SiteLogo />
          </span>
          <Link href="/" className="text-sm text-muted-foreground hover:text-foreground">
            Back to site
          </Link>
        </div>

        <div className={cn("mx-auto flex w-full flex-1 flex-col justify-center py-10", wide ? "max-w-5xl" : "max-w-md")}>
          {wide ? (
            <>
              <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
              {description ? <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p> : null}
              <div className="mt-8">{children}</div>
              {footer ? <div className="mt-8 border-t border-border pt-6 text-sm text-muted-foreground">{footer}</div> : null}
            </>
          ) : (
            /* Form card */
            <div className="overflow-hidden rounded-xl border border-border bg-white shadow-sm">
              <div className="px-6 pb-7 pt-7 sm:px-8 sm:pt-8">
                <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
                {description ? <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p> : null}
                <div className="mt-7">{children}</div>
              </div>
              {footer ? (
                <div className="border-t border-border bg-canvas px-6 py-4 text-center text-sm text-muted-foreground sm:px-8">
                  {footer}
                </div>
              ) : null}
            </div>
          )}
        </div>

        <p className={cn("text-xs text-muted-foreground max-lg:pb-24", !wide && "lg:text-center")}>
          By continuing you agree to our{" "}
          <Link href="/terms-of-service" className="underline underline-offset-4 hover:text-foreground">
            terms
          </Link>{" "}
          and{" "}
          <Link href="/privacy-policy" className="underline underline-offset-4 hover:text-foreground">
            privacy policy
          </Link>
          .
        </p>
      </main>

      {/* Content panel (left on large screens) */}
      <aside
        className={cn(
          "site-glow hidden px-12 py-10 xl:px-16",
          !wide && "lg:order-first lg:flex lg:flex-col lg:justify-between"
        )}
      >
        <SiteLogo inverted />
        <div className="py-12">{aside ?? <DefaultAside />}</div>
        <p className="text-xs text-white/45">{asideNote}</p>
      </aside>
    </div>
  );
}
