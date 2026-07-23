"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CreditCard } from "lucide-react";
import PublicHeader from "@/components/public-header";
import Footer from "@/components/footer";
import SectionAmbientGlow from "@/components/section-ambient-glow";
import PricingPlans from "@/components/pricing-plans";
import { Button } from "@/components/ui/button";
import { useRedirectIfAuthenticated } from "@/hooks/use-redirect-if-authenticated";

export default function PricingPage() {
  useRedirectIfAuthenticated();
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    setIsVisible(true);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-background overflow-x-clip">
      <PublicHeader />

      <section className="relative section-zone-pricing pt-12 pb-16 md:pb-20 overflow-hidden scroll-mt-24">
        <SectionAmbientGlow primary="bg-brand-orange/12" secondary="bg-brand-amber/10" />
        <div className="container mx-auto px-4 relative z-10 text-center max-w-6xl">
          <div
            className={`transition-all duration-700 ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`}
          >
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-brand-orange/50 bg-brand-orange/5 mb-6">
              <CreditCard className="h-3.5 w-3.5 text-brand-orange" />
              <span className="text-size-badge text-brand-amber-dark">
                Plans & Pricing
              </span>
            </div>
            <h1 className="text-size-hero-title mb-5">
              Simple pricing that scales with you
            </h1>
            <p className="text-size-sub-desc max-w-5xl mx-auto">
              Start with the essentials or unlock advanced AI support, analytics, and integrations.
              Every plan includes core chatbot features with clear usage limits.
            </p>
          </div>
        </div>
      </section>

      <PricingPlans
        showSectionHeader={false}
        embedded
        className="pb-2 md:pb-4"
      />

      <section className="relative section-zone-blue py-12 md:py-14 overflow-hidden">
        <SectionAmbientGlow primary="bg-brand-blue/10" secondary="bg-brand-cyan/10" />
        <div className="container mx-auto px-4 relative z-10 text-center max-w-3xl">
          <h2 className="text-size-sub-heading text-gray-900 mb-4">
            Not sure which plan fits?
          </h2>
          <p className="text-size-sub-desc mb-8">
            Our team can help you choose the right tier for your chat volume, team size, and
            integration needs.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/register">
            <Button className="rounded-full h-11 px-7 text-sm font-semibold bg-brand-blue hover:bg-brand-blue-dark text-white shadow-brand">
                Start Free Trial
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
            <Link href="/contact">
              <Button
                variant="ghost"
                className="rounded-full h-11 px-7 text-sm font-semibold bg-white text-brand-blue border-2 border-brand-blue/30 hover:bg-brand-blue/5"
              >
                Talk to Sales
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <div className="mt-auto">
        <Footer />
      </div>
    </div>
  );
}
