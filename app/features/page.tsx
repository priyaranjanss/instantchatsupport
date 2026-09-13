"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, Layers } from "lucide-react";
import PublicHeader from "@/components/public-header";
import Footer from "@/components/footer";
import { Button } from "@/components/ui/button";
import { featureCategories } from "@/lib/features-page-content";

export default function FeaturesPage() {
  const [activeId, setActiveId] = useState<string>(featureCategories[0]?.id ?? "");

  useEffect(() => {
    const handleScroll = () => {
      const offset = 140;
      let current = featureCategories[0]?.id ?? "";
      for (const category of featureCategories) {
        const el = document.getElementById(category.id);
        if (el && el.getBoundingClientRect().top <= offset) {
          current = category.id;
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

      {/* Feature categories grid & sidebar */}
      <section className="relative py-12 px-4 flex-1">
        <div className="container mx-auto max-w-7xl flex gap-12 lg:gap-16">
          {/* Left Scroll Tracker — White background with Dark Blue (bg-surface-deep) for current active state */}
          <aside className="hidden lg:block w-64 shrink-0">
            <div className="sticky top-24 space-y-4 bg-white p-5 rounded-[6px] border border-slate-200/90 shadow-sm">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-100 text-slate-900">
                <Layers className="h-4 w-4 text-surface-deep" />
                <h3 className="text-sm font-bold tracking-tight text-slate-900">All Features</h3>
              </div>
              <nav>
                <ul className="space-y-1">
                  {featureCategories.map((category) => (
                    <li key={category.id}>
                      <a
                        href={`#${category.id}`}
                        className={`block px-3 py-2 text-xs font-semibold rounded-[6px] transition-colors ${
                          activeId === category.id
                            ? "bg-surface-deep text-white shadow-sm"
                            : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        }`}
                      >
                        {category.title}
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
                All Features
              </h1>
              <p className="text-xs text-slate-600 mt-1">
                Explore our full range of AI chatbots, knowledge base training, tickets, and security features.
              </p>
            </div>

            {featureCategories.map((category) => {
              return (
                <div key={category.id} id={category.id} className="scroll-mt-24 space-y-4">
                  <div className="pb-2 border-b border-slate-200/80">
                    <h2 className="text-base font-bold tracking-tight text-slate-900">
                      {category.title}
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {category.features.map((feature) => (
                      <div
                        key={feature.title}
                        className="bg-white border border-slate-200/90 rounded-[6px] p-5 shadow-sm hover:border-[#2D4FD6]/50 transition-all flex items-start gap-3.5 group"
                      >
                        <span className="mt-0.5 flex h-7 w-7 items-center justify-center rounded-[6px] bg-[#436CF4]/10 text-[#436CF4] shrink-0">
                          <CheckCircle2 className="h-4 w-4" />
                        </span>
                        <div className="space-y-1 min-w-0">
                          <h3 className="text-sm font-bold text-slate-900 group-hover:text-[#2D4FD6] transition-colors">
                            {feature.title}
                          </h3>
                          <p className="text-xs text-slate-600 leading-relaxed">
                            {feature.description}
                          </p>
                        </div>
                      </div>
                    ))}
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
            Ready to put these features to work?
          </h2>
          <p className="text-sm text-slate-600">
            Start your 14-day free trial now. Full access included, no credit card required.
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
