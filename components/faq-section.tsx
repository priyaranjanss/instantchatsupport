"use client";

import { useState } from "react";
import { ChevronDown, ArrowRight, Mail, HelpCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { faqContent } from "@/lib/faq-content";

type FaqSectionProps = {
  email?: string;
};

export default function FaqSection({ email }: FaqSectionProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const supportEmail = email || faqContent.email;

  return (
    <section id="faq" className="py-16 lg:py-24 bg-white scroll-mt-24">
      <div className="container mx-auto px-4 lg:px-8 max-w-7xl">
        <div className="grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.4fr)] gap-10 lg:gap-16 items-stretch">
          <div className="min-w-0 flex flex-col justify-between gap-8 text-left self-stretch">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-blue-50 border border-blue-100 text-primary text-xs font-semibold uppercase tracking-wider">
                <HelpCircle className="h-3.5 w-3.5" />
                <span>FAQ</span>
              </div>
              <h2 className="text-2xl font-bold tracking-tight text-gray-900">
                Frequently asked questions
              </h2>
            </div>

            <div className="rounded-xl border border-brand-blue/20 bg-slate-50 p-5 sm:p-6 shadow-sm overflow-hidden relative max-w-md mt-auto">
              <div
                className="absolute -top-12 -right-12 w-28 h-28 bg-brand-blue/10 rounded-full blur-2xl pointer-events-none"
                aria-hidden
              />

              <div className="relative space-y-4">
                <div className="flex items-center gap-3">
                  <span className="text-2xl font-bold leading-none text-primary shrink-0" aria-hidden>
                    ?
                  </span>
                  <div>
                    <div className="text-sm font-semibold text-gray-900">
                      Can&apos;t find the answer you&apos;re looking for?
                    </div>
                    <p className="text-xs text-primary flex items-center gap-1.5 mt-0.5 font-medium">
                      <span className="w-1.5 h-1.5 bg-primary rounded-full animate-pulse" />
                      Replies within 24 hours
                    </p>
                  </div>
                </div>

                <p className="text-xs text-gray-600 leading-relaxed">
                  Have a question about pricing, integrations, or getting set up? Reach out and
                  we&apos;ll get back to you within a day.
                </p>

                <Button
                  size="default"
                  className="w-full rounded-sm font-semibold transition-all bg-primary text-primary-foreground hover:bg-[#2D4FD6] group shadow-sm"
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
                    <span className="text-sm font-bold text-gray-900 group-hover:text-[#2D4FD6] transition-colors">
                      {faq.question}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 text-[#436CF4] shrink-0 transition-transform duration-200 ${isOpen ? "rotate-180" : ""
                        }`}
                    />
                  </button>
                  <div
                    className={`grid transition-[grid-template-rows] duration-200 ease-out ${isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                      }`}
                  >
                    <div className="overflow-hidden">
                      <p className="pb-4 pr-8 text-xs text-gray-600 leading-relaxed">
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

