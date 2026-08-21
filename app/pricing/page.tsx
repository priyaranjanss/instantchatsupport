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

      <div className="py-12">
        <PricingPlans
          showSectionHeader={false}
          embedded
          className="pb-2 md:pb-4"
        />
      </div>

      <section className="relative pt-0 py-14 overflow-hidden">
        <div className="container mx-auto px-4 relative z-10 text-center max-w-3xl">
          <h2 className="text-2xl text-gray-900 mb-4">
            Not sure which plan fits?
          </h2>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/register">
            <Button size="sm" className="rounded-md font-semibold bg-brand-blue hover:bg-brand-blue-dark text-white shadow-brand group">
                Start Free Trial
                <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Button>
            </Link>
            <Link href="/contact">
              <Button
                variant="ghost"
                size="sm"
                className="rounded-md font-semibold bg-white text-brand-blue border-2 border-brand-blue/30 hover:bg-brand-blue/5"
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

