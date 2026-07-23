"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Zap, CheckCircle2 } from "lucide-react";
import PublicHeader from "@/components/public-header";
import Footer from "@/components/footer";
import SectionAmbientGlow from "@/components/section-ambient-glow";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/lib/site-settings";
import { howItWorksPhases } from "@/lib/how-it-works-content";

export default function HowItWorksPage() {
  const siteName = siteConfig.siteName;
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    setIsVisible(true);
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <PublicHeader />

      {/* Hero */}
      <section className="relative section-zone-violet landing-section pt-12 pb-16 md:pb-20 overflow-hidden">
        <SectionAmbientGlow primary="bg-brand-violet/14" secondary="bg-brand-purple/12" />
        <div className="container mx-auto px-4 relative z-10 text-center max-w-6xl">
          <div
            className={`transition-all duration-700 ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`}
          >
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-brand-violet/50 bg-brand-violet/5 mb-6">
              <Zap className="h-3.5 w-3.5 text-brand-violet" />
              <span className="text-size-badge text-brand-violet">
                How It Works
              </span>
            </div>
            <h1 className="text-size-hero-title mb-5">
              Simple Steps. Powerful Results.
            </h1>
            <p className="text-size-sub-desc max-w-5xl mx-auto">
              Five clear phases take you from creating an account to a fully deployed AI chatbot — capturing leads,
              handling support, and improving continuously — without writing a single line of custom AI code.
            </p>
          </div>
        </div>
      </section>

      {/* Phase timeline */}
      <section className="relative py-8 px-4">
        <div className="container mx-auto max-w-6xl space-y-8">
          {howItWorksPhases.map((phase, phaseIndex) => {
            const PhaseIcon = phase.icon;

            return (
              <div key={phase.id} id={phase.id} className="scroll-mt-24">
                {/* Phase header */}
                <div className="mb-8 space-y-3">
                  <div
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border ${phase.badgeClass}`}
                  >
                    <PhaseIcon className={`h-3.5 w-3.5 ${phase.iconColor}`} />
                    <span className={`text-size-badge ${phase.accent}`}>
                      {phase.phase}
                    </span>
                  </div>
                  <h2 className="text-size-sub-heading text-gray-900">
                    {phase.title}
                  </h2>
                  <p className="text-size-sub-desc max-w-3xl">{phase.description}</p>
                </div>

                {/* Steps grid */}
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {phase.steps.map((step) => {
                    return (
                      <div
                        key={step.number}
                        className="rounded-2xl border-2 border-gray-300 bg-white p-4 shadow-brand hover:shadow-brand-lg transition-shadow"
                      >
                        {/* Step number + title */}
                        <div className="flex items-center gap-2.5 mb-1.5">
                          <div
                            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${phase.badgeClass} border`}
                          >
                            <span className={`text-xs font-black ${phase.accent}`}>{step.number}</span>
                          </div>
                          <h3 className="text-size-card-title leading-tight">{step.title}</h3>
                        </div>
                        <p className="text-size-card-body mb-3">{step.description}</p>

                        {/* Detail bullets */}
                        <ul className="space-y-1.5">
                          {step.details.map((detail, detailIndex) => (
                            <li key={`${step.number}-${detailIndex}`} className="flex items-start gap-2">
                              <CheckCircle2
                                className={`h-4 w-4 shrink-0 mt-0.5 ${phase.iconColor}`}
                              />
                              <span className="text-size-card-list">{detail}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  })}
                </div>

                {/* Connector arrow between phases */}
                {phaseIndex < howItWorksPhases.length - 1 && (
                  <div className="flex justify-center mt-2">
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
      </section>

      {/* CTA */}
      <section
        className="relative section-zone-blue scroll-mt-20"
        style={{ paddingTop: "5rem", paddingBottom: "5rem" }}
      >
        <SectionAmbientGlow primary="bg-brand-blue/10" secondary="bg-brand-cyan/10" />
        <div className="container mx-auto px-4 relative z-10 text-center max-w-3xl">
          <h2 className="text-size-sub-heading text-gray-900 mb-4">
            Ready to see it in action?
          </h2>
          <p className="text-size-sub-desc mb-8">
            Start your free trial and go from zero to live AI support in under 10 minutes — no credit card required.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/register" className="inline-block">
              <Button
                variant="ghost"
                className="rounded-full h-11 px-7 text-sm font-semibold transition-all hover:bg-transparent hover:opacity-95 bg-gradient-to-r from-brand-cyan-dark to-brand-blue text-white"
              >
                Start Free Trial
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
            <Link href="/features" className="inline-block">
              <Button
                variant="ghost"
                className="rounded-full h-11 px-7 text-sm font-semibold bg-white text-brand-blue border-2 border-brand-blue/30 transition-all hover:bg-brand-blue/10 hover:border-brand-blue/70"
              >
                Explore Features
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
