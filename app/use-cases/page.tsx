"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Layers, CheckCircle2 } from "lucide-react";
import PublicHeader from "@/components/public-header";
import Footer from "@/components/footer";
import SectionAmbientGlow from "@/components/section-ambient-glow";
import { Button } from "@/components/ui/button";
import { useSiteSettings } from "@/components/site-settings-provider";
import { useCases } from "@/lib/use-cases-content";

export default function UseCasesPage() {
  const { settings: siteSettings } = useSiteSettings();
  const siteName = siteSettings.siteName || "ChatFlow";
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
            <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full border border-brand-violet/50 bg-brand-violet/5 mb-6">
              <Layers className="h-5 w-5 text-brand-violet" />
              <span className="text-sm font-semibold tracking-wider uppercase text-brand-violet">
                Use Cases
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight leading-tight mb-5 text-gray-900">
              Built for Every Industry
            </h1>
            <p className="text-base sm:text-lg md:text-xl text-gray-500 max-w-5xl mx-auto leading-relaxed">
              Whether you run an e-commerce store, a SaaS product, a clinic, or an enterprise — {siteName} adapts to
              your workflows, your customers, and your scale.
            </p>
          </div>
        </div>
      </section>

      {/* Use case categories */}
      <section className="relative py-8 px-4">
        <div className="container mx-auto max-w-6xl space-y-16">
          {useCases.map((useCase) => {
            const Icon = useCase.icon;

            return (
              <div key={useCase.id} id={useCase.id} className="scroll-mt-24">
                <div className="mb-8 space-y-4">
                  <div
                    className={`inline-flex items-center gap-2.5 px-4 py-2 rounded-full border ${useCase.badgeClass}`}
                  >
                    <Icon className={`h-5 w-5 ${useCase.iconColor}`} />
                    <span className={`text-sm font-semibold tracking-wider uppercase ${useCase.accent}`}>
                      {useCase.title}
                    </span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight text-gray-900">
                    {useCase.title}
                  </h2>
                  <p className="text-lg text-gray-500 leading-relaxed max-w-3xl">{useCase.description}</p>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {useCase.items.map((item) => (
                    <div
                      key={item.title}
                      className="rounded-2xl border-2 border-gray-300 bg-white p-5 shadow-brand hover:shadow-brand-lg transition-shadow"
                    >
                      <div className="flex items-start gap-3">
                        <CheckCircle2 className={`h-5 w-5 shrink-0 mt-0.5 ${useCase.iconColor}`} />
                        <div>
                          <h3 className="font-semibold text-sm text-gray-900 mb-1.5">{item.title}</h3>
                          <p className="text-sm text-gray-500 leading-relaxed">{item.description}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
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
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-4 text-gray-900">
            Find your fit and get started
          </h2>
          <p className="text-lg text-gray-500 mb-8 leading-relaxed">
            Start your free trial and deploy your first AI chatbot in minutes — no credit card required.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/register" className="inline-block">
              <Button
                variant="ghost"
                className="rounded-full h-12 px-7 font-semibold transition-all hover:bg-transparent hover:opacity-95 bg-gradient-to-r from-brand-cyan-dark to-brand-blue text-white"
              >
                Start Free Trial
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
            <Link href="/features" className="inline-block">
              <Button
                variant="ghost"
                className="rounded-full h-12 px-7 font-semibold bg-white text-brand-blue border-2 border-brand-blue/30 transition-all hover:bg-brand-blue/10 hover:border-brand-blue/70"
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
