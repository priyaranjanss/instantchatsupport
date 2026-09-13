"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, Workflow } from "lucide-react";
import PublicHeader from "@/components/public-header";
import Footer from "@/components/footer";
import { Button } from "@/components/ui/button";
import { howItWorksPhases } from "@/lib/how-it-works-content";

export default function HowItWorksPage() {
  const [activeId, setActiveId] = useState<string>(howItWorksPhases[0]?.id ?? "");

  useEffect(() => {
    const handleScroll = () => {
      const offset = 140;
      let current = howItWorksPhases[0]?.id ?? "";
      for (const phase of howItWorksPhases) {
        const el = document.getElementById(phase.id);
        if (el && el.getBoundingClientRect().top <= offset) {
          current = phase.id;
        }
      }
      setActiveId(current);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <PublicHeader />

      {/* Phase timeline & content */}
      <section className="relative py-12 px-4 flex-1">
        <div className="container mx-auto max-w-7xl flex gap-12 lg:gap-16">
          {/* Left Scroll Tracker — White background with Dark Blue (bg-surface-deep) for current active state */}
          <aside className="hidden lg:block w-64 shrink-0">
            <div className="sticky top-24 space-y-4 bg-white p-5 rounded-[6px] border border-slate-200/90 shadow-sm">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-100 text-slate-900">
                <Workflow className="h-4 w-4 text-surface-deep" />
                <h3 className="text-sm font-bold tracking-tight text-slate-900">How It Works</h3>
              </div>
              <nav>
                <ul className="space-y-1">
                  {howItWorksPhases.map((phase) => (
                    <li key={phase.id}>
                      <a
                        href={`#${phase.id}`}
                        className={`block px-3 py-2 text-xs font-semibold rounded-[6px] transition-colors ${
                          activeId === phase.id
                            ? "bg-surface-deep text-white shadow-sm"
                            : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        }`}
                      >
                        {phase.title}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            </div>
          </aside>

          {/* Main Content Area */}
          <div className="flex-1 min-w-0 space-y-12">
            <div className="mb-2">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                How It Works
              </h1>
              <p className="text-xs text-slate-600 mt-1">
                Go from zero to a live AI assistant trained on your knowledge base in minutes.
              </p>
            </div>

            {howItWorksPhases.map((phase) => {
              return (
                <div key={phase.id} id={phase.id} className="scroll-mt-24 space-y-6">
                  <div className="pb-2 border-b border-slate-200/80">
                    <h2 className="text-base font-bold tracking-tight text-slate-900">
                      {phase.title}
                    </h2>
                  </div>

                  {/* Steps Grid */}
                  <div className="space-y-4">
                    {phase.steps.map((step) => {
                      return (
                        <div
                          key={step.number}
                          className="bg-white border border-slate-200/90 rounded-[6px] p-6 shadow-sm hover:border-[#2D4FD6]/50 transition-all space-y-3 group"
                        >
                          {/* Step Header */}
                          <div className="flex items-center gap-3">
                            <span className="flex h-8 w-8 items-center justify-center rounded-[6px] bg-[#436CF4] text-white text-xs font-bold shrink-0">
                              {step.number}
                            </span>
                            <h3 className="text-sm font-bold text-slate-900 group-hover:text-[#2D4FD6] transition-colors">{step.title}</h3>
                          </div>

                          <p className="text-xs text-slate-600 leading-relaxed pl-11">
                            {step.description}
                          </p>

                          {/* Details */}
                          {step.details && step.details.length > 0 && (
                            <div className="pl-11 pt-1">
                              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {step.details.map((detail, detailIndex) => (
                                  <li key={`${step.number}-${detailIndex}`} className="flex items-start gap-2 text-xs text-slate-700">
                                    <CheckCircle2 className="h-3.5 w-3.5 text-[#436CF4] shrink-0 mt-0.5" />
                                    <span>{detail}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bottom CTA Card Section */}
      <section className="relative py-14 px-4 bg-white border-t border-slate-200/80">
        <div className="container mx-auto px-4 text-center max-w-3xl space-y-4">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Ready to see it in action?
          </h2>
          <p className="text-sm text-slate-600">
            Deploy your AI assistant in minutes. No credit card required.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link href="/register">
              <Button className="h-10 px-6 rounded-sm font-semibold bg-primary text-white hover:bg-[#2D4FD6] shadow-sm group">
                Start Free Trial
                <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Button>
            </Link>
            <Link href="/pricing">
              <Button variant="outline" className="h-10 px-6 rounded-sm font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-blue-50/80 hover:text-primary hover:border-primary/40 transition-colors">
                View Plans
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
