"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import PublicHeader from "@/components/public-header";
import Footer from "@/components/footer";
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
    <div className="min-h-screen flex flex-col bg-slate-50 overflow-x-clip">
      <PublicHeader />

      {/* Hero Section — bg-surface-deep matching Landing Page */}
      <section className="relative bg-surface-deep text-white py-16 lg:py-20 overflow-hidden">
        {/* Subtle Curved Wave SVG Background Lines */}
        <div className="absolute inset-0 pointer-events-none opacity-10" aria-hidden>
          <svg className="w-full h-full" viewBox="0 0 1440 600" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M-100 200 C 300 100, 600 400, 1500 200" stroke="#FFFFFF" strokeWidth="2" />
            <path d="M-100 450 C 400 350, 700 650, 1500 450" stroke="#FFFFFF" strokeWidth="1.5" />
          </svg>
        </div>

        <div className="container mx-auto px-4 relative z-10 max-w-5xl text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-[6px] bg-white/10 border border-white/15 text-white backdrop-blur-sm mx-auto">
            <Sparkles className="h-3.5 w-3.5 text-[#436CF4]" />
            <span className="text-xs font-semibold uppercase tracking-wider">Simple & Transparent</span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-white leading-tight">
            Plans for Every Team & Scale
          </h1>

          <p className="text-xs text-white/80 max-w-2xl mx-auto leading-relaxed">
            Start with our 14-day free trial. Upgrade or switch plans anytime as your customer support grows.
          </p>
        </div>
      </section>

      {/* Embedded Pricing Plans Container */}
      <div className="py-12 px-4 flex-1">
        <div className="container mx-auto max-w-7xl">
          <PricingPlans
            showSectionHeader={false}
            embedded
            className="pb-2 md:pb-4"
          />
        </div>
      </div>

      {/* Bottom Sales CTA Section */}
      <section className="relative py-14 px-4 bg-white border-t border-slate-200/80">
        <div className="container mx-auto px-4 text-center max-w-3xl space-y-4">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Need a custom enterprise setup?
          </h2>
          <p className="text-xs text-slate-600">
            Have specific volume requirements or custom integration needs? Talk with our sales team.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link href="/register">
              <Button className="h-10 px-6 rounded-sm font-semibold bg-primary text-white hover:bg-[#2D4FD6] shadow-sm group">
                Start Free Trial
                <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Button>
            </Link>
            <Link href="/contact">
              <Button variant="outline" className="h-10 px-6 rounded-sm font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-blue-50/80 hover:text-primary hover:border-primary/40 transition-colors">
                Talk to Sales
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
