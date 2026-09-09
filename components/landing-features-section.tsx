"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import SectionAmbientGlow from "@/components/section-ambient-glow";
import { landingFeatures, type LandingFeature } from "@/lib/landing-features";

function FeatureVisual({ type }: { type: LandingFeature["visual"] }) {
  switch (type) {
    case "chatbots":
      return (
        <div className="flex h-full w-full flex-col justify-center gap-1 px-2">
          <div className="flex items-start gap-1.5 px-1 py-0.5">
            <div className="h-5 w-5 shrink-0 rounded-[6px] bg-[#173D4D] text-white text-[7px] font-semibold flex items-center justify-center">AI</div>
            <div className="min-w-0">
              <div className="text-[8px] font-semibold text-gray-900 leading-none">AI Assistant <span className="font-normal text-gray-400">now</span></div>
              <div className="text-[9px] text-gray-700 mt-0.5">Hi! How can I help?</div>
            </div>
          </div>
          <div className="flex items-start gap-1.5 px-1 py-0.5">
            <div className="h-5 w-5 shrink-0 rounded-[6px] bg-[#173D4D]/10 text-[#173D4D] text-[7px] font-semibold flex items-center justify-center">Y</div>
            <div className="min-w-0">
              <div className="text-[8px] font-semibold text-gray-900 leading-none">You <span className="font-normal text-gray-400">now</span></div>
              <div className="text-[9px] text-gray-700 mt-0.5">Where is my order?</div>
            </div>
          </div>
        </div>
      );

    case "knowledge":
      return (
        <div className="flex h-full w-full flex-col justify-center gap-1.5 px-3">
          <div className="rounded-sm bg-white border border-gray-100 shadow-sm p-1.5 flex items-center gap-1.5">
            <div className="h-2.5 w-2.5 rounded-full border-2 border-brand-blue/40" />
            <div className="h-1.5 flex-1 rounded-sm bg-gray-100" />
          </div>
          {["Shipping policy", "Return process"].map((label, i) => (
            <div
              key={label}
              className="rounded-sm bg-white border border-gray-100 shadow-sm px-2 py-1.5 flex items-center gap-2"
            >
              <div
                className={`h-6 w-4 rounded border shrink-0 ${i === 0 ? "border-brand-blue/30 bg-brand-blue/10" : "border-gray-200 bg-gray-50"
                  }`}
              />
              <div className="min-w-0 flex-1">
                <div className="text-[9px] font-semibold text-gray-800 truncate">{label}</div>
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
            <div className="h-10 bg-gradient-to-br from-gray-50 to-brand-teal/5" />
          </div>
          <div className="absolute bottom-3 right-4 flex h-7 w-7 items-center justify-center rounded-sm bg-brand-blue shadow-md">
            <MessageBubbleIcon />
          </div>
        </div>
      );

    case "inbox":
      return (
        <div className="flex h-full w-full items-center justify-center px-3">
          <div className="w-full max-w-[160px] rounded-sm border border-gray-200 bg-white shadow-sm overflow-hidden">
            <div className="border-b border-gray-100 px-2 py-1 text-[8px] font-semibold text-gray-500 uppercase tracking-wider">
              Live chats
            </div>
            {[
              { name: "Alex", preview: "Billing help…", active: true },
              { name: "Sam", preview: "Change plan?", active: false },
            ].map((row) => (
              <div
                key={row.name}
                className={`flex items-center gap-1.5 px-2 py-1.5 border-b border-gray-50 last:border-0 ${row.active ? "bg-brand-violet/5" : ""
                  }`}
              >
                <div
                  className={`h-5 w-5 shrink-0 rounded-sm flex items-center justify-center text-[8px] font-bold ${row.active
                    ? "bg-brand-violet/15 text-brand-violet"
                    : "bg-gray-100 text-gray-500"
                    }`}
                >
                  {row.name.charAt(0)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[9px] font-semibold text-gray-800">{row.name}</div>
                  <div className="text-[8px] text-gray-400 truncate">{row.preview}</div>
                </div>
                {row.active && <span className="h-1.5 w-1.5 rounded-full bg-brand-emerald" />}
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
              <div className="h-8 bg-gradient-to-br from-brand-orange/15 to-brand-violet/10" />
              <div className="p-1.5">
                <div className="text-[9px] font-semibold text-gray-800">{product.label}</div>
                <div className="text-[9px] font-bold text-brand-violet">{product.price}</div>
              </div>
            </div>
          ))}
        </div>
      );

    case "leads":
      return (
        <div className="flex h-full w-full flex-col justify-center gap-1.5 px-3">
          {[
            { name: "Jamie Lee", status: "New", color: "bg-brand-emerald/15 text-brand-emerald" },
            { name: "Chris Park", status: "Hot", color: "bg-brand-orange/15 text-brand-orange" },
          ].map((lead) => (
            <div
              key={lead.name}
              className="rounded-sm bg-white border border-gray-100 shadow-sm px-2 py-1.5 flex items-center gap-2"
            >
              <div className="h-5 w-5 rounded-full bg-brand-cyan/15 text-brand-cyan text-[8px] font-bold flex items-center justify-center shrink-0">
                {lead.name.charAt(0)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[9px] font-semibold text-gray-800 truncate">{lead.name}</div>
                <div className="text-[8px] text-gray-400 truncate">from chat · just now</div>
              </div>
              <span className={`text-[8px] font-semibold px-1.5 py-0.5 rounded-sm ${lead.color}`}>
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
            <div className="border-b border-gray-100 px-2 py-1 text-[8px] font-semibold text-gray-500 uppercase tracking-wider">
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
                  <div className="text-[9px] font-semibold text-gray-800">{ticket.id}</div>
                  <div className="text-[8px] text-gray-400 truncate">{ticket.label}</div>
                </div>
                <span
                  className={`text-[8px] font-semibold px-1.5 py-0.5 rounded-sm ${ticket.status === "Open"
                    ? "bg-brand-orange/15 text-brand-orange"
                    : "bg-brand-emerald/15 text-brand-emerald"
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
                className="flex-1 rounded-sm bg-brand-blue/25"
                style={{ height: `${h}%` }}
              />
            ))}
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <div className="rounded-sm bg-white border border-gray-100 px-1.5 py-1 shadow-sm">
              <div className="text-[7px] text-gray-400 uppercase tracking-wide">Sat.</div>
              <div className="text-[11px] font-bold text-brand-blue">98%</div>
            </div>
            <div className="rounded-sm bg-white border border-gray-100 px-1.5 py-1 shadow-sm">
              <div className="text-[7px] text-gray-400 uppercase tracking-wide">Reply</div>
              <div className="text-[11px] font-bold text-brand-violet">0.8s</div>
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
    <section id="features" className="section-zone-violet landing-section">
      <SectionAmbientGlow primary="bg-brand-violet/14" secondary="bg-brand-purple/12" />
      <div className="container mx-auto px-4 relative z-10 w-full">
        <div className="max-w-7xl mx-auto w-full">
          <div className="mb-8 sm:mb-10 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 w-full">
            <h2 className="landing-h2 text-gray-900 max-w-3xl">
              Everything you need to
              <br />
              automate{" "}
              <span className="relative inline-block align-baseline">
                <span className="mt-1 inline-flex items-center justify-center rounded-md bg-brand-violet-dark/80 px-2.5 pb-2.5 text-white font-bold tracking-normal leading-none [color:#fff] [-webkit-text-fill-color:#fff]">
                  support
                </span>
                <span
                  className="absolute left-3/4 top-full -translate-x-1/2 h-0 w-0 border-l-[7px] border-r-[7px] border-t-[8px] border-l-transparent border-r-transparent border-t-brand-violet-dark/80"
                  aria-hidden
                />
              </span>
            </h2>
            <Link href="/features" className="shrink-0">
              <Button
                variant="ghost"
                size="default"
                className="rounded-md font-semibold transition-all hover:bg-transparent hover:opacity-95 bg-gradient-to-r from-brand-violet to-brand-violet-dark text-white group"
              >
                Explore all features
                <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-5 gap-y-8 lg:gap-x-6 lg:gap-y-10">
            {landingFeatures.map((feature) => (
              <div key={feature.id} className="min-w-0 flex flex-col">
                <div className="relative mb-3 aspect-[5/3] w-full overflow-hidden rounded-xl bg-gray-100">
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
      </div>
    </section>
  );
}


