"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Sparkles, CheckCircle2 } from "lucide-react";
import PublicHeader from "@/components/public-header";
import Footer from "@/components/footer";
import SectionAmbientGlow from "@/components/section-ambient-glow";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/lib/site-settings";
import { featureCategories } from "@/lib/features-page-content";

export default function FeaturesPage() {
  const siteName = siteConfig.siteName;
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    setIsVisible(true);
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <PublicHeader />

      {/* Hero */}
      <section className="relative section-zone-violet landing-section py-14 overflow-hidden">
        <SectionAmbientGlow primary="bg-brand-violet/14" secondary="bg-brand-purple/12" />
        <div className="container mx-auto px-4 relative z-10 text-center max-w-6xl">
          <h1 className="text-[35px] mb-5">
            All Features
          </h1>
          <p className="text-base max-w-5xl mx-auto">
            From AI chatbots and knowledge-base search to agent inbox, lead capture, ticketing, analytics, e-commerce integrations, and
            subscription billing — here is the full toolkit included in the platform.
          </p>
        </div>
      </section>

      {/* Feature categories */}
      <section className="relative py-14 px-4">
        <div className="container mx-auto max-w-6xl space-y-16">
          {featureCategories.map((category) => {
            const Icon = category.icon;

            return (
              <div key={category.id} id={category.id} className="scroll-mt-24">
                <div className="mb-8">
                  <h2 className="text-2xl text-gray-900">
                    {category.title}
                  </h2>
                  <p className="text-base max-w-3xl">{category.description}</p>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {category.features.map((feature) => (
                    <div
                      key={feature.title}
                      className="rounded-md border-2 border-gray-300 bg-white p-4 shadow-brand hover:shadow-brand-lg transition-shadow"
                    >
                      <div className="flex items-start gap-2.5">
                        <CheckCircle2 className={`h-4 w-4 shrink-0 mt-0.5 ${category.iconColor}`} />
                        <div>
                          <h3 className="text-base mb-0.5">{feature.title}</h3>
                          <p className="text-sm">{feature.description}</p>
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
      <section className="relative section-zone-blue py-14 scroll-mt-20">
        <SectionAmbientGlow primary="bg-brand-blue/10" secondary="bg-brand-cyan/10" />
        <div className="container mx-auto px-4 relative z-10 text-center max-w-3xl">
          <h2 className="text-2xl text-gray-900 mb-4">
            Ready to put these features to work?
          </h2>
          <p className="text-base mb-8">
            Start your free trial and launch your first AI chatbot in minutes — no credit card required.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/register" className="inline-block">
              <Button
                variant="ghost"
                size="default"
                className="rounded-md font-semibold transition-all hover:bg-transparent hover:opacity-95 bg-gradient-to-r from-brand-cyan-dark to-brand-blue text-white group"
              >
                Start Free Trial
                <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Button>
            </Link>
            <Link href="/pricing" className="inline-block">
              <Button
                variant="ghost"
                size="default"
                className="rounded-md font-semibold bg-white text-brand-blue border-2 border-brand-blue/30 transition-all hover:bg-brand-blue/10 hover:border-brand-blue/70"
              >
                View Pricing
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}