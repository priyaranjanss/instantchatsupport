"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowUp, BookOpen, Headset, RotateCcw, UserPlus } from "lucide-react";
import { cn } from "@/lib/utils";

/*
 * Interactive hero demo. Sample businesses only: it shows what an ICS
 * assistant does (answers from sources, captures leads, hands off to a
 * person) without touching any real account data.
 */

type Card =
  | { kind: "rows"; title: string; badge?: string; rows: Array<[string, string]> }
  | { kind: "steps"; title: string; steps: string[] }
  | { kind: "choices"; options: string[] };

type Event = "lead" | "handoff";

interface ScriptItem {
  q: string;
  keywords: string[];
  a: string;
  source?: string;
  card?: Card;
  event?: Event;
  /** Reply when the visitor taps one of the card's choices. */
  choiceReply?: { a: string; event?: Event };
}

interface Industry {
  id: string;
  label: string;
  business: string;
  domain: string;
  lead: { name: string; contact: string; interest: string };
  agent: string;
  script: ScriptItem[];
}

const INDUSTRIES: Industry[] = [
  {
    id: "store",
    label: "Online store",
    business: "Northwind",
    domain: "northwind.store",
    lead: { name: "Aarav Shah", contact: "+91 98••• ••410", interest: "Trail jacket · size M" },
    agent: "Riya",
    script: [
      {
        q: "Where is my order #4821?",
        keywords: ["order", "where", "track", "shipping", "deliver", "4821"],
        a: "Order #4821 left our warehouse yesterday and is on its way.",
        source: "WooCommerce · live order lookup",
        card: {
          kind: "rows",
          title: "Order #4821",
          badge: "Shipped",
          rows: [
            ["Carrier", "BlueDart"],
            ["Expected", "Thursday"],
            ["Items", "2 × Trail jacket"],
          ],
        },
      },
      {
        q: "Can I return shoes after 20 days?",
        keywords: ["return", "refund", "exchange", "days", "shoes"],
        a: "Yes. Unworn items can be returned within 30 days of delivery, and pickup is free. Start it from your order page.",
        source: "Returns policy.pdf",
      },
      {
        q: "Is the trail jacket in medium?",
        keywords: ["jacket", "size", "medium", "stock", "available"],
        a: "It is, in two colours. Want me to have someone hold one for you?",
        source: "Product catalogue",
        card: { kind: "choices", options: ["Hold the navy one", "Just browsing"] },
        choiceReply: { a: "Done. What's the best number to reach you on?", event: "lead" },
      },
      {
        q: "I'd like to talk to a person",
        keywords: ["person", "human", "agent", "talk", "someone", "call"],
        a: "Of course, bringing in the team now.",
        event: "handoff",
      },
    ],
  },
  {
    id: "clinic",
    label: "Clinic",
    business: "CarePoint Clinic",
    domain: "carepoint.clinic",
    lead: { name: "Meera Iyer", contact: "meera@•••••.com", interest: "Dental check-up · Sat 11:00" },
    agent: "Dr. Kapoor's desk",
    script: [
      {
        q: "Book a dental check-up on Saturday",
        keywords: ["book", "appointment", "dental", "saturday", "slot", "check"],
        a: "Saturday has a few openings. Pick a time that suits you:",
        source: "Clinic timetable",
        card: { kind: "choices", options: ["10:30 AM", "11:00 AM", "4:15 PM"] },
        choiceReply: { a: "That slot is held for you. What email should the front desk confirm on?", event: "lead" },
      },
      {
        q: "What are your OPD timings?",
        keywords: ["timing", "hours", "open", "opd", "time", "close"],
        a: "We're open Monday to Saturday, 9 AM to 7 PM. On Sundays only the emergency desk is open.",
        source: "Clinic info page",
      },
      {
        q: "Do you accept health insurance?",
        keywords: ["insurance", "cashless", "claim", "policy", "tpa"],
        a: "Yes, we offer cashless treatment with most major insurers. Bring your policy card and a photo ID to the front desk.",
        source: "Insurance FAQ",
      },
      {
        q: "I have chest pain right now",
        keywords: ["pain", "emergency", "urgent", "bleeding", "chest"],
        a: "Please call 112 or come to the emergency desk now. I'm alerting the clinic team as well.",
        event: "handoff",
      },
    ],
  },
  {
    id: "software",
    label: "Software",
    business: "Lumen CRM",
    domain: "lumencrm.io",
    lead: { name: "Kabir Rao", contact: "kabir@•••••.io", interest: "Enterprise plan · 40 seats" },
    agent: "Sam from Billing",
    script: [
      {
        q: "How do I rotate my API key?",
        keywords: ["api", "key", "rotate", "token", "reset"],
        a: "It takes about a minute:",
        source: "Docs · API keys",
        card: {
          kind: "steps",
          title: "Rotate an API key",
          steps: ["Open Settings → Developers", "Click Rotate next to the key", "Update the key in your app within 24 hours"],
        },
      },
      {
        q: "Can I upgrade in the middle of the month?",
        keywords: ["upgrade", "plan", "month", "prorate", "change"],
        a: "Yes. Upgrades apply right away and you only pay the difference for the days left in your cycle.",
        source: "Billing help centre",
      },
      {
        q: "Do you offer team pricing?",
        keywords: ["team", "seats", "enterprise", "pricing", "discount", "volume"],
        a: "We do, for 25 seats and up. How many seats are you planning for?",
        source: "Pricing page",
        card: { kind: "choices", options: ["25–50 seats", "50+ seats"] },
        choiceReply: { a: "Great, sales will send a quote. Which work email should they use?", event: "lead" },
      },
      {
        q: "I was charged twice this month",
        keywords: ["charged", "twice", "double", "refund", "billing", "invoice"],
        a: "Sorry about that. Billing problems go straight to a person, so I'm handing this over.",
        event: "handoff",
      },
    ],
  },
  {
    id: "realty",
    label: "Real estate",
    business: "Skyline Homes",
    domain: "skylinehomes.in",
    lead: { name: "Neha Verma", contact: "+91 99••• ••218", interest: "2BHK · site visit Sunday" },
    agent: "Arjun, sales",
    script: [
      {
        q: "2BHK under ₹80 lakh near a metro?",
        keywords: ["2bhk", "bhk", "flat", "lakh", "metro", "apartment", "budget"],
        a: "One project fits closely:",
        source: "Listings feed",
        card: {
          kind: "rows",
          title: "Skyline Greens, Tower B",
          badge: "Ready to move",
          rows: [
            ["Price", "₹76 lakh onwards"],
            ["Metro", "6 min walk"],
            ["Size", "1,050 sq ft"],
          ],
        },
      },
      {
        q: "Can I visit the site this weekend?",
        keywords: ["visit", "site", "weekend", "see", "tour", "sunday", "saturday"],
        a: "Sure. Which day works better?",
        source: "Site visit calendar",
        card: { kind: "choices", options: ["Saturday", "Sunday"] },
        choiceReply: { a: "Booked for you. What number should Arjun call to confirm the time?", event: "lead" },
      },
      {
        q: "What documents do I need for a home loan?",
        keywords: ["loan", "documents", "bank", "papers", "emi"],
        a: "Most banks ask for these:",
        source: "Buyer's guide",
        card: {
          kind: "steps",
          title: "Home loan checklist",
          steps: ["PAN and Aadhaar", "Last 6 months' salary slips", "Bank statements and Form 16"],
        },
      },
      {
        q: "Can I negotiate the price?",
        keywords: ["negotiate", "discount", "offer", "price", "deal"],
        a: "Pricing is handled by the sales team, so I'm connecting you with them.",
        event: "handoff",
      },
    ],
  },
];

type Message =
  | { id: number; from: "user"; text: string }
  | { id: number; from: "bot"; text: string; shown: number; source?: string; card?: Card; itemIndex?: number }
  | { id: number; from: "agent"; text: string; author: string }
  | { id: number; from: "system"; text: string }
  | { id: number; from: "lead" };

type NewMessage = Message extends infer M ? (M extends { id: number } ? Omit<M, "id"> : never) : never;

type Toast = { id: number; kind: "source" | "lead" | "handoff"; text: string };

const wordsOf = (text: string) => text.split(/(\s+)/);

export default function HeroDemo() {
  const [industryId, setIndustryId] = useState(INDUSTRIES[0].id);
  // The greeting is part of the first render (server HTML included), so the panel never starts empty.
  const [messages, setMessages] = useState<Message[]>(() => [
    { id: 0, from: "bot", text: `Hi! I'm the ${INDUSTRIES[0].business} assistant. How can I help?`, shown: 999 },
  ]);
  const [typing, setTyping] = useState(false);
  const [busy, setBusy] = useState(false);
  const [asked, setAsked] = useState<number[]>([]);
  const [usedChoices, setUsedChoices] = useState<number[]>([]);
  const [input, setInput] = useState("");
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [handedOff, setHandedOff] = useState(false);

  const industry = INDUSTRIES.find((i) => i.id === industryId)!;
  const timers = useRef<number[]>([]);
  const nextId = useRef(1);
  const scroller = useRef<HTMLDivElement>(null);
  const interacted = useRef(false);
  const reduceMotion = useRef(false);
  const shownIndustry = useRef(INDUSTRIES[0].id);

  const later = useCallback((fn: () => void, ms: number) => {
    const handle = window.setTimeout(fn, reduceMotion.current ? Math.min(ms, 120) : ms);
    timers.current.push(handle);
  }, []);

  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };

  const push = useCallback((message: NewMessage) => {
    const id = nextId.current++;
    setMessages((list) => [...list, { ...message, id } as Message]);
    return id;
  }, []);

  const toast = useCallback(
    (kind: Toast["kind"], text: string) => {
      const id = nextId.current++;
      setToasts((list) => [...list.slice(-2), { id, kind, text }]);
      later(() => setToasts((list) => list.filter((t) => t.id !== id)), 4200);
    },
    [later]
  );

  /** Bot reply with word-by-word streaming, then card, source and follow-up event. */
  const botReply = useCallback(
    (reply: { a: string; source?: string; card?: Card; event?: Event }, itemIndex: number | undefined, done: () => void) => {
      setTyping(true);
      later(() => {
        setTyping(false);
        const parts = wordsOf(reply.a);
        const id = push({ from: "bot", text: reply.a, shown: reduceMotion.current ? parts.length : 0, itemIndex });
        let shown = reduceMotion.current ? parts.length : 0;
        const step = () => {
          shown = Math.min(parts.length, shown + 2);
          setMessages((list) => list.map((m) => (m.id === id && m.from === "bot" ? { ...m, shown } : m)));
          if (shown < parts.length) later(step, 45);
          else finish();
        };
        const finish = () => {
          setMessages((list) =>
            list.map((m) => (m.id === id && m.from === "bot" ? { ...m, source: reply.source, card: reply.card } : m))
          );
          if (reply.source) toast("source", `Answered from ${reply.source}`);
          if (reply.event === "lead") {
            later(() => {
              push({ from: "user", text: `${industry.lead.name.split(" ")[0]}, ${industry.lead.contact}` });
              later(() => {
                push({ from: "lead" });
                toast("lead", "New lead saved to Leads");
                done();
              }, 900);
            }, 1100);
          } else if (reply.event === "handoff") {
            setHandedOff(true);
            later(() => {
              push({ from: "system", text: "Handed to the team · AI paused for this chat" });
              toast("handoff", "Chat moved to the shared inbox");
              later(() => {
                push({ from: "agent", author: industry.agent, text: "Hi, I've read the conversation and I'm on it." });
                done();
              }, 1300);
            }, 500);
          } else {
            done();
          }
        };
        if (reduceMotion.current) finish();
        else later(step, 60);
      }, 850);
    },
    [industry, later, push, toast]
  );

  const ask = useCallback(
    (text: string, itemIndex: number | null) => {
      if (busy) return;
      setBusy(true);
      push({ from: "user", text });
      if (itemIndex !== null) setAsked((list) => [...list, itemIndex]);

      const item = itemIndex !== null ? industry.script[itemIndex] : null;
      const reply = item ?? {
        a: `I couldn't find that in ${industry.business}'s knowledge base, so I won't guess. Let me get a person for you.`,
        event: "handoff" as const,
      };
      later(() => botReply(reply, itemIndex ?? undefined, () => setBusy(false)), 250);
    },
    [botReply, busy, industry, later, push]
  );

  const pickChoice = (itemIndex: number, option: string) => {
    const item = industry.script[itemIndex];
    if (busy || !item.choiceReply) return;
    interacted.current = true;
    setUsedChoices((list) => [...list, itemIndex]);
    setBusy(true);
    push({ from: "user", text: option });
    later(() => botReply(item.choiceReply!, undefined, () => setBusy(false)), 250);
  };

  const reset = useCallback(
    (autoplay: boolean) => {
      clearTimers();
      setMessages([]);
      setAsked([]);
      setUsedChoices([]);
      setTyping(false);
      setBusy(false);
      setToasts([]);
      setHandedOff(false);
      setInput("");
      if (autoplay) {
        // Greeting, then play the first question so the panel is never static.
        const timer = window.setTimeout(() => {
          setMessages([
            { id: nextId.current++, from: "bot", text: `Hi! I'm the ${industry.business} assistant. How can I help?`, shown: 999 },
          ]);
        }, 150);
        timers.current.push(timer);
      }
    },
    [industry.business]
  );

  // Fresh conversation whenever the industry changes.
  useEffect(() => {
    reduceMotion.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // The first business's greeting is already rendered; only switching business starts over.
    // (Comparing ids keeps this correct when React runs mount effects twice in development.)
    if (shownIndustry.current === industryId) return clearTimers;
    shownIndustry.current = industryId;
    reset(true);
    return clearTimers;
  }, [industryId, reset]);

  // Autoplay the first question once, until the visitor takes over.
  useEffect(() => {
    if (interacted.current || messages.length !== 1 || messages[0].from !== "bot" || busy) return;
    const timer = window.setTimeout(() => {
      if (!interacted.current) ask(industry.script[0].q, 0);
    }, 1400);
    return () => window.clearTimeout(timer);
  }, [messages, busy, ask, industry.script]);

  // Keep the newest message in view without scrolling the page.
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: reduceMotion.current ? "auto" : "smooth" });
  }, [messages, typing]);

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const text = input.trim().slice(0, 200);
    if (!text || busy) return;
    interacted.current = true;
    setInput("");
    const lower = text.toLowerCase();
    let best = -1;
    let bestScore = 0;
    industry.script.forEach((item, index) => {
      const score = item.keywords.filter((k) => lower.includes(k)).length;
      if (score > bestScore) {
        best = index;
        bestScore = score;
      }
    });
    ask(text, best >= 0 ? best : null);
  };

  const suggestions = industry.script.map((item, index) => ({ item, index })).filter(({ index }) => !asked.includes(index));

  return (
    <div className="relative">

      {/* Industry picker */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-sm font-medium text-white">
          <span className="h-2 w-2 rounded-full bg-primary-yellow animate-pulse-ring" />
          Try it: pick a business, ask anything
        </p>
      </div>
      <div role="tablist" aria-label="Sample business" className="mb-3 flex flex-wrap gap-1.5">
        {INDUSTRIES.map((item) => {
          const active = item.id === industryId;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                interacted.current = active ? interacted.current : false;
                setIndustryId(item.id);
              }}
              className={cn(
                "flex h-8 items-center gap-2 rounded-md border px-3 text-sm transition-colors",
                active
                  ? "border-white bg-white text-navy"
                  : "border-white/15 bg-white/5 text-white/75 hover:border-white/30 hover:text-white"
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Browser + widget */}
      <div className="relative overflow-hidden rounded-lg border border-white/10 bg-white text-foreground shadow-2xl">
        <div className="flex h-9 items-center gap-3 border-b border-border bg-slate-50 px-3">
          <span className="flex gap-1.5" aria-hidden>
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
          </span>
          <span className="flex-1 truncate rounded bg-white px-2 py-0.5 text-center text-xs text-muted-foreground ring-1 ring-border">
            {industry.domain}
          </span>
        </div>

        <div className={"flex items-center gap-3 bg-blue-600 px-4 py-3 text-white"}>
          <span className="grid h-8 w-8 place-items-center rounded-md bg-white/15 text-sm font-semibold">
            {industry.business[0]}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{industry.business}</p>
            <p className="text-xs text-white/75">{handedOff ? `${industry.agent} is replying` : "AI assistant · replies instantly"}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              interacted.current = true;
              reset(true);
            }}
            className="grid h-8 w-8 place-items-center rounded-md text-white/80 transition-colors hover:bg-white/15 hover:text-white"
            aria-label="Restart conversation"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>

        <div
          ref={scroller}
          aria-live="polite"
          className="scroll-thin h-[300px] space-y-3 overflow-y-auto bg-slate-50/60 px-4 py-4 sm:h-[320px]"
        >
          {messages.map((message) => {
            if (message.from === "user") {
              return (
                <div key={message.id} className="flex justify-end animate-message-in">
                  <p className={"max-w-[80%] rounded-lg rounded-br-sm bg-blue-600 px-3 py-2 text-sm text-white"}>
                    {message.text}
                  </p>
                </div>
              );
            }
            if (message.from === "system") {
              return (
                <p key={message.id} className="flex items-center justify-center gap-2 py-1 text-xs text-muted-foreground animate-message-in">
                  <Headset className="h-3.5 w-3.5" />
                  {message.text}
                </p>
              );
            }
            if (message.from === "agent") {
              return (
                <div key={message.id} className="flex items-end gap-2 animate-message-in">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded bg-navy text-[11px] font-semibold text-white">
                    {message.author[0]}
                  </span>
                  <div className="max-w-[80%]">
                    <p className="mb-1 text-xs text-muted-foreground">{message.author} · team member</p>
                    <p className="rounded-lg rounded-bl-sm border border-navy/15 bg-white px-3 py-2 text-sm">{message.text}</p>
                  </div>
                </div>
              );
            }
            if (message.from === "lead") {
              return (
                <div key={message.id} className="ml-8 rounded-md border border-blue-200 bg-blue-50 p-3 animate-message-in">
                  <p className="flex items-center gap-2 text-xs font-semibold text-blue-700">
                    <UserPlus className="h-3.5 w-3.5" />
                    Lead captured
                  </p>
                  <dl className="mt-2 grid grid-cols-[72px_1fr] gap-y-1 text-xs">
                    <dt className="text-muted-foreground">Name</dt>
                    <dd className="font-medium text-foreground">{industry.lead.name}</dd>
                    <dt className="text-muted-foreground">Contact</dt>
                    <dd className="font-medium text-foreground">{industry.lead.contact}</dd>
                    <dt className="text-muted-foreground">Interest</dt>
                    <dd className="font-medium text-foreground">{industry.lead.interest}</dd>
                  </dl>
                </div>
              );
            }

            const parts = wordsOf(message.text);
            const complete = message.shown >= parts.length;
            const card = complete ? message.card : undefined;
            return (
              <div key={message.id} className="flex items-end gap-2 animate-message-in">
                <span className={"grid h-6 w-6 shrink-0 place-items-center rounded bg-blue-600 text-[11px] font-semibold text-white"}>
                  {industry.business[0]}
                </span>
                <div className="min-w-0 max-w-[85%] space-y-2">
                  <p className="rounded-lg rounded-bl-sm border border-border bg-white px-3 py-2 text-sm leading-6">
                    {parts.slice(0, message.shown).join("")}
                    {!complete ? <span className="ml-0.5 inline-block h-3.5 w-1.5 translate-y-0.5 animate-typing bg-foreground/40" /> : null}
                  </p>

                  {card?.kind === "rows" ? (
                    <div className="rounded-md border border-border bg-white p-3 animate-message-in">
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-sm font-semibold">{card.title}</p>
                        {card.badge ? (
                          <span className="rounded bg-blue-50 px-1.5 py-0.5 text-xs font-medium text-blue-700">{card.badge}</span>
                        ) : null}
                      </div>
                      <dl className="mt-2 space-y-1 text-xs">
                        {card.rows.map(([label, value]) => (
                          <div key={label} className="flex justify-between gap-4">
                            <dt className="text-muted-foreground">{label}</dt>
                            <dd className="font-medium">{value}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  ) : null}

                  {card?.kind === "steps" ? (
                    <ol className="space-y-1.5 rounded-md border border-border bg-white p-3 text-sm animate-message-in">
                      {card.steps.map((step, index) => (
                        <li key={step} className="flex gap-2">
                          <span className="grid h-5 w-5 shrink-0 place-items-center rounded bg-muted text-xs font-medium tabular-nums">
                            {index + 1}
                          </span>
                          {step}
                        </li>
                      ))}
                    </ol>
                  ) : null}

                  {card?.kind === "choices" && message.itemIndex !== undefined ? (
                    <div className="flex flex-wrap gap-1.5 animate-message-in">
                      {card.options.map((option) => (
                        <button
                          key={option}
                          type="button"
                          disabled={busy || usedChoices.includes(message.itemIndex!)}
                          onClick={() => pickChoice(message.itemIndex!, option)}
                          className="h-8 rounded-md border border-border bg-white px-3 text-sm font-medium transition-colors hover:border-slate-400 disabled:opacity-50"
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  ) : null}

                  {complete && message.source ? (
                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground animate-message-in">
                      <BookOpen className="h-3.5 w-3.5" />
                      Source: {message.source}
                    </p>
                  ) : null}
                </div>
              </div>
            );
          })}

          {typing ? (
            <div className="flex items-end gap-2" aria-label="Assistant is typing">
              <span className={"grid h-6 w-6 shrink-0 place-items-center rounded bg-blue-600 text-[11px] font-semibold text-white"}>
                {industry.business[0]}
              </span>
              <span className="flex gap-1 rounded-lg rounded-bl-sm border border-border bg-white px-3 py-3">
                {[0, 150, 300].map((delay) => (
                  <span
                    key={delay}
                    className="h-1.5 w-1.5 rounded-full bg-slate-400 animate-typing"
                    style={{ animationDelay: `${delay}ms` }}
                  />
                ))}
              </span>
            </div>
          ) : null}
        </div>

        {/* Suggestions + composer */}
        <div className="border-t border-border bg-white p-3">
          <div className="scroll-thin -mx-1 mb-2 flex gap-1.5 overflow-x-auto px-1 pb-1">
            {suggestions.length ? (
              suggestions.map(({ item, index }) => (
                <button
                  key={item.q}
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    interacted.current = true;
                    ask(item.q, index);
                  }}
                  className="h-8 shrink-0 rounded-md bg-muted px-3 text-xs font-medium text-foreground transition-colors hover:bg-slate-200 disabled:opacity-50"
                >
                  {item.q}
                </button>
              ))
            ) : (
              <button
                type="button"
                onClick={() => reset(true)}
                className="h-8 shrink-0 rounded-md bg-muted px-3 text-xs font-medium transition-colors hover:bg-slate-200"
              >
                Start over
              </button>
            )}
          </div>
          <form onSubmit={onSubmit} className="flex items-center gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={200}
              placeholder="Type your own question…"
              aria-label="Ask the sample assistant"
              className="h-9 min-w-0 flex-1 rounded-md border border-input bg-white px-3 text-sm focus:border-primary"
            />
            <button
              type="submit"
              disabled={!input.trim() || busy}
              aria-label="Send"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-blue-600 text-white transition-opacity disabled:opacity-40"
            >
              <ArrowUp className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>

      <p className="mt-3 text-xs text-white/60">
        Sample businesses. Your assistant answers only from the content you add, and hands off when it doesn&apos;t know.
      </p>

      {/* Event toasts */}
      <div aria-hidden className="pointer-events-none absolute -left-6 top-40 hidden w-60 flex-col gap-2 text-foreground xl:-left-14 lg:flex">
        {toasts.map((t) => (
          <div key={t.id} className="flex items-center gap-2.5 rounded-md border border-border bg-white px-3 py-2 shadow-lg animate-toast-in">
            <span
              className={cn(
                "grid h-7 w-7 shrink-0 place-items-center rounded bg-blue-50 text-blue-600"
              )}
            >
              {t.kind === "source" ? <BookOpen className="h-4 w-4" /> : t.kind === "lead" ? <UserPlus className="h-4 w-4" /> : <Headset className="h-4 w-4" />}
            </span>
            <p className="text-xs font-medium leading-5">{t.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
