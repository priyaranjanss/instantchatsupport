"use client";

import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { landingFeatures, type LandingFeature } from "@/lib/landing-features";

function FeatureVisual({ type }: { type: LandingFeature["visual"] }) {
  switch (type) {
    case "chatbots":
      return (
        <div className="flex h-full w-full flex-col justify-center gap-1 px-2">
          <div className="flex items-start gap-1.5 px-1 py-0.5">
            <div className="h-5 w-5 shrink-0 rounded-[6px] bg-[#436CF4] text-white text-xs font-semibold flex items-center justify-center">AI</div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-gray-900 leading-none">AI Assistant <span className="font-normal text-gray-400">now</span></div>
              <div className="text-xs text-gray-700 mt-0.5">Hi! How can I help?</div>
            </div>
          </div>
          <div className="flex items-start gap-1.5 px-1 py-0.5">
            <div className="h-5 w-5 shrink-0 rounded-[6px] bg-[#436CF4]/10 text-[#436CF4] text-xs font-semibold flex items-center justify-center">Y</div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-gray-900 leading-none">You <span className="font-normal text-gray-400">now</span></div>
              <div className="text-xs text-gray-700 mt-0.5">Where is my order?</div>
            </div>
          </div>
        </div>
      );

    case "knowledge":
      return (
        <div className="flex h-full w-full flex-col justify-center gap-1.5 px-3">
          <div className="rounded-sm bg-white border border-gray-100 shadow-sm p-1.5 flex items-center gap-1.5">
            <div className="h-2.5 w-2.5 rounded-full border-2 border-[#436CF4]/40" />
            <div className="h-1.5 flex-1 rounded-sm bg-gray-100" />
          </div>
          {["Shipping policy", "Return process"].map((label, i) => (
            <div
              key={label}
              className="rounded-sm bg-white border border-gray-100 shadow-sm px-2 py-1.5 flex items-center gap-2"
            >
              <div
                className={`h-6 w-4 rounded border shrink-0 ${i === 0 ? "border-[#436CF4]/30 bg-[#436CF4]/10" : "border-gray-200 bg-gray-50"
                  }`}
              />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-gray-800 truncate">{label}</div>
                <div className="mt-0.5 h-1 w-2/3 rounded-sm bg-gray-100" />
              </div>
            </div>
          ))}
        </div>
      );

    case "widget":
      return (
        <div className="relative flex h-full w-full items-center justify-center px-3">
          <div className="w-[75%] rounded-sm border border-gray-200 bg-white shadow-sm overflow-hidden">
            <div className="flex items-center gap-1 border-b border-gray-100 bg-gray-50 px-2 py-1">
              <span className="h-1 w-1 rounded-full bg-gray-300" />
              <span className="h-1 w-1 rounded-full bg-gray-300" />
              <span className="h-1 w-1 rounded-full bg-gray-300" />
              <div className="ml-1.5 h-1 flex-1 rounded-sm bg-gray-200" />
            </div>
            <div className="h-10 bg-blue-50/50" />
          </div>
          <div className="absolute bottom-3 right-4 flex h-7 w-7 items-center justify-center rounded-sm bg-[#436CF4] shadow-md">
            <MessageBubbleIcon />
          </div>
        </div>
      );

    case "inbox":
      return (
        <div className="flex h-full w-full items-center justify-center px-3">
          <div className="w-full max-w-[160px] rounded-sm border border-gray-200 bg-white shadow-sm overflow-hidden">
            <div className="border-b border-gray-100 px-2 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Live chats
            </div>
            {[
              { name: "Alex", preview: "Billing help…", active: true },
              { name: "Sam", preview: "Change plan?", active: false },
            ].map((row) => (
              <div
                key={row.name}
                className={`flex items-center gap-1.5 px-2 py-1.5 border-b border-gray-50 last:border-0 ${row.active ? "bg-[#436CF4]/5" : ""
                  }`}
              >
                <div
                  className={`h-5 w-5 shrink-0 rounded-sm flex items-center justify-center text-xs font-bold ${row.active
                    ? "bg-[#436CF4]/15 text-[#436CF4]"
                    : "bg-gray-100 text-gray-500"
                    }`}
                >
                  {row.name.charAt(0)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-gray-800">{row.name}</div>
                  <div className="text-xs text-gray-400 truncate">{row.preview}</div>
                </div>
                {row.active && <span className="h-1.5 w-1.5 rounded-full bg-[#436CF4]" />}
              </div>
            ))}
          </div>
        </div>
      );

    case "commerce":
      return (
        <div className="flex h-full w-full items-center justify-center gap-1.5 px-3">
          {[
            { label: "Sneakers", price: "$89" },
            { label: "Jacket", price: "$120" },
          ].map((product) => (
            <div
              key={product.label}
              className="w-[44%] rounded-sm border border-gray-200 bg-white shadow-sm overflow-hidden"
            >
              <div className="h-8 bg-[#436CF4]/10" />
              <div className="p-1.5">
                <div className="text-xs font-semibold text-gray-800">{product.label}</div>
                <div className="text-xs font-bold text-[#436CF4]">{product.price}</div>
              </div>
            </div>
          ))}
        </div>
      );

    case "leads":
      return (
        <div className="flex h-full w-full flex-col justify-center gap-1.5 px-3">
          {[
            { name: "Jamie Lee", status: "New", color: "bg-[#436CF4]/15 text-[#436CF4]" },
            { name: "Chris Park", status: "Hot", color: "bg-slate-900 text-white" },
          ].map((lead) => (
            <div
              key={lead.name}
              className="rounded-sm bg-white border border-gray-100 shadow-sm px-2 py-1.5 flex items-center gap-2"
            >
              <div className="h-5 w-5 rounded-full bg-[#436CF4]/15 text-[#436CF4] text-xs font-bold flex items-center justify-center shrink-0">
                {lead.name.charAt(0)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-gray-800 truncate">{lead.name}</div>
                <div className="text-xs text-gray-400 truncate">from chat · just now</div>
              </div>
              <span className={`text-xs font-semibold px-1.5 py-0.5 rounded-sm ${lead.color}`}>
                {lead.status}
              </span>
            </div>
          ))}
        </div>
      );

    case "tickets":
      return (
        <div className="flex h-full w-full items-center justify-center px-3">
          <div className="w-full max-w-[160px] rounded-sm border border-gray-200 bg-white shadow-sm overflow-hidden">
            <div className="border-b border-gray-100 px-2 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Tickets
            </div>
            {[
              { id: "#1042", label: "Widget issue", status: "Open" },
              { id: "#1038", label: "Billing", status: "Done" },
            ].map((ticket) => (
              <div
                key={ticket.id}
                className="flex items-center gap-1.5 px-2 py-1.5 border-b border-gray-50 last:border-0"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-gray-800">{ticket.id}</div>
                  <div className="text-xs text-gray-400 truncate">{ticket.label}</div>
                </div>
                <span
                  className={`text-xs font-semibold px-1.5 py-0.5 rounded-sm ${ticket.status === "Open"
                    ? "bg-[#436CF4]/15 text-[#436CF4]"
                    : "bg-slate-900 text-white"
                    }`}
                >
                  {ticket.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      );

    case "analytics":
      return (
        <div className="flex h-full w-full flex-col justify-center gap-2 px-3">
          <div className="flex items-end justify-between gap-1 h-12 px-0.5">
            {[40, 65, 45, 80, 55, 90, 70].map((h, i) => (
              <div
                key={i}
                className="flex-1 rounded-sm bg-[#436CF4]/30"
                style={{ height: `${h}%` }}
              />
            ))}
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <div className="rounded-sm bg-white border border-gray-100 px-1.5 py-1 shadow-sm">
              <div className="text-xs text-gray-400 uppercase tracking-wide">Sat.</div>
              <div className="text-xs font-bold text-[#436CF4]">98%</div>
            </div>
            <div className="rounded-sm bg-white border border-gray-100 px-1.5 py-1 shadow-sm">
              <div className="text-xs text-gray-400 uppercase tracking-wide">Reply</div>
              <div className="text-xs font-bold text-slate-900">0.8s</div>
            </div>
          </div>
        </div>
      );

    default:
      return null;
  }
}

function MessageBubbleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-white" fill="currentColor" aria-hidden>
      <path d="M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9l-5 4v-4H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" />
    </svg>
  );
}

type LandingFeaturesSectionProps = {
  enabled?: boolean;
};

export default function LandingFeaturesSection({
  enabled = true,
}: LandingFeaturesSectionProps) {
  if (enabled === false) return null;

  return (
    <section id="features" className="py-16 lg:py-24 bg-white border-b border-gray-100">
      <div className="container mx-auto px-4 lg:px-8 max-w-7xl">
        <div className="mb-10 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-blue-50 border border-blue-100 text-primary text-xs font-semibold uppercase tracking-wider">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Features</span>
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-gray-900">
              Everything you need to automate support
            </h2>
          </div>
          <Link href="/features" className="shrink-0">
            <Button
              size="default"
              className="h-10 px-6 font-semibold bg-primary text-primary-foreground hover:bg-[#2D4FD6] rounded-sm shadow-sm group"
            >
              Explore all features
              <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </Button>
          </Link>
        </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-5 gap-y-8 lg:gap-x-6 lg:gap-y-10">
            {landingFeatures.map((feature) => (
              <div key={feature.id} className="min-w-0 flex flex-col">
                <div className="relative mb-3 aspect-[5/3] w-full overflow-hidden rounded-xl bg-gray-50/80 border border-gray-200/80 card-floating">
                  <FeatureVisual type={feature.visual} />
                </div>
                <h3 className="landing-h3 text-gray-900 mb-0.5">
                  {feature.title}
                </h3>
                <p className="landing-body">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
      </div>
    </section>
  );
}


