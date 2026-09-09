"use client";

import { useState } from "react";
import { ChevronDown, ArrowRight, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import SectionAmbientGlow from "@/components/section-ambient-glow";
import { faqContent } from "@/lib/faq-content";

type FaqSectionProps = {
  email?: string;
};

export default function FaqSection({ email }: FaqSectionProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const supportEmail = email || faqContent.email;

  return (
    <section id="faq" className="section-zone-green landing-section scroll-mt-24">
      <SectionAmbientGlow primary="bg-brand-teal/10" secondary="bg-brand-emerald/10" />
      <div className="container mx-auto px-4 relative z-10 w-full">
        <div className="grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.4fr)] gap-10 lg:gap-16 xl:gap-24 items-stretch max-w-7xl mx-auto w-full">
          <div className="min-w-0 flex flex-col justify-between gap-8 text-left self-stretch">
            <h2 className="flex flex-col gap-1 landing-h2">
              <span>Frequently asked</span>
              <span>questions</span>
            </h2>

            <div className="rounded-xl border border-brand-teal/30 bg-gradient-to-br from-white via-white to-brand-emerald/[0.08] p-5 sm:p-6 shadow-brand overflow-hidden relative max-w-md mt-auto">
              <div
                className="absolute -top-12 -right-12 w-28 h-28 bg-brand-teal/10 rounded-full blur-2xl pointer-events-none"
                aria-hidden
              />
              <div
                className="absolute -bottom-10 -left-10 w-24 h-24 bg-brand-emerald/10 rounded-full blur-2xl pointer-events-none"
                aria-hidden
              />

              <div className="relative space-y-4">
                <div className="flex items-center gap-3">
                  <span className="text-2xl font-bold leading-none text-brand-teal-dark shrink-0" aria-hidden>
                    ?
                  </span>
                  <div>
                    <div className="landing-h3 font-semibold">
                      Can&apos;t find the answer you&apos;re looking for?
                    </div>
                    <p className="text-xs text-brand-teal flex items-center gap-1.5 mt-0.5">
                      <span className="w-1.5 h-1.5 bg-brand-emerald rounded-full animate-pulse" />
                      Replies within 24 hours
                    </p>
                  </div>
                </div>

                <p className="landing-body">
                  Have a question about pricing, integrations, or getting set up? Reach out and
                  we&apos;ll get back to you within a day.
                </p>

                <Button
                  variant="ghost"
                  size="default"
                  className="w-full rounded-md font-semibold transition-all hover:bg-transparent hover:opacity-95 bg-gradient-to-r from-brand-green to-brand-teal text-white group"
                  onClick={() => {
                    window.location.href = `mailto:${supportEmail}`;
                  }}
                >
                  <Mail className="mr-2 h-4 w-4" />
                  Email us
                  <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </Button>
              </div>
            </div>
          </div>

          <div className="min-w-0 border-t border-gray-200">
            {faqContent.items.map((faq, index) => {
              const isOpen = openIndex === index;
              return (
                <div key={faq.question} className="border-b border-gray-200">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    className="w-full flex items-center justify-between gap-4 py-3.5 sm:py-4 text-left group"
                    onClick={() => setOpenIndex(isOpen ? null : index)}
                  >
                    <span className="text-sm font-medium text-gray-900 group-hover:text-brand-teal transition-colors">
                      {faq.question}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 text-brand-teal shrink-0 transition-transform duration-200 ${isOpen ? "rotate-180" : ""
                        }`}
                    />
                  </button>
                  <div
                    className={`grid transition-[grid-template-rows] duration-200 ease-out ${isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                      }`}
                  >
                    <div className="overflow-hidden">
                      <p className="pb-4 pr-8 text-xs text-gray-500 leading-relaxed">
                        {faq.answer}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

