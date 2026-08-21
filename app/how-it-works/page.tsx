"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import PublicHeader from "@/components/public-header";
import Footer from "@/components/footer";
import SectionAmbientGlow from "@/components/section-ambient-glow";
import { Button } from "@/components/ui/button";
import { howItWorksPhases } from "@/lib/how-it-works-content";

export default function HowItWorksPage() {
  const [isVisible, setIsVisible] = useState(false);
  const [activeId, setActiveId] = useState<string>(howItWorksPhases[0]?.id ?? "");

  useEffect(() => {
    setIsVisible(true);
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      const offset = 120;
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
    <div className="min-h-screen bg-background">
      <PublicHeader />

      {/* Phase timeline */}
      <section className="relative py-14 px-4">
        <div className="container mx-auto max-w-7xl flex gap-28">
          {/* Scroll tracking sidebar */}
          <aside className="hidden lg:block w-56 shrink-0">
            <div className="fixed top-[112px] w-56">
              <div
                className={`transition-all duration-700 ${isVisible ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-8"}`}
              >
                <p className="pl-4 mb-6 text-[30px] font-semibold text-gray-900">
                  How It Works
                </p>
              </div>
              <nav className="ml-5 border-l-2 border-gray-300">
                <ul>
                  {howItWorksPhases.map((phase) => (
                    <li key={phase.id}>
                      <a
                        href={`#${phase.id}`}
                        className={`block pl-4 py-2 text-sm -ml-0.5 border-l-2 transition-colors ${
                          activeId === phase.id
                            ? "border-brand-violet text-brand-violet font-medium"
                            : "border-transparent text-gray-700 hover:text-gray-900"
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

          {/* Content */}
          <div className="flex-1 min-w-0 space-y-16">
            {howItWorksPhases.map((phase, phaseIndex) => {
              return (
                <div key={phase.id} id={phase.id} className="scroll-mt-24">
                  {/* Phase header */}
                  <div className="mb-8">
                    <h2 className="text-2xl text-gray-900">
                      {phase.title}
                    </h2>
                  </div>

                  {/* Steps */}
                  <div className="grid grid-cols-1 gap-4">
                    {phase.steps.map((step) => {
                      return (
                        <div key={step.number}>
                          {/* Step number + title */}
                          <div className="flex items-center gap-2.5 mb-1.5">
                            <div
                              className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${phase.badgeClass} border`}
                            >
                              <span className={`text-xs font-black ${phase.accent}`}>{step.number}</span>
                            </div>
                            <h3 className="text-base leading-tight">{step.title}</h3>
                          </div>
                          <p className="text-sm mb-3">{step.description}</p>

                          {/* Detail bullets */}
                          <ul className="space-y-1.5">
                            {step.details.map((detail, detailIndex) => (
                              <li key={`${step.number}-${detailIndex}`} className="flex items-start gap-2">
                                <CheckCircle2
                                  className={`h-4 w-4 shrink-0 mt-0.5 ${phase.iconColor}`}
                                />
                                <span className="text-sm">{detail}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      );
                    })}
                  </div>

                  {/* Connector arrow between phases */}
                  {phaseIndex < howItWorksPhases.length - 1 && (
                    <div className="flex justify-center mt-6">
                      <div className="flex flex-col items-center gap-0.5 opacity-25">
                        <div className="w-px h-3 bg-gray-400" />
                        <ArrowRight className="h-3 w-3 text-gray-400 rotate-90" />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="relative pt-0 py-14 scroll-mt-20">
        <div className="container mx-auto px-4 relative z-10 text-center max-w-3xl">
          <h2 className="text-2xl text-gray-900 mb-4">
            Ready to see it in action?
          </h2>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/register">
              <Button size="sm" className="rounded-md font-semibold bg-brand-blue hover:bg-brand-blue-dark text-white shadow-brand group">
                Start Free Trial
                <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Button>
            </Link>
            <Link href="/pricing">
              <Button
                variant="ghost"
                size="sm"
                className="rounded-md font-semibold bg-white text-brand-blue border-2 border-brand-blue/30 hover:bg-brand-blue/5"
              >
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
