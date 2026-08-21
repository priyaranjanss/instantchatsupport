"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import PublicHeader from "@/components/public-header";
import Footer from "@/components/footer";
import SectionAmbientGlow from "@/components/section-ambient-glow";
import { Button } from "@/components/ui/button";
import { featureCategories } from "@/lib/features-page-content";

export default function FeaturesPage() {
  const [isVisible, setIsVisible] = useState(false);
  const [activeId, setActiveId] = useState<string>(featureCategories[0]?.id ?? "");

  useEffect(() => {
    setIsVisible(true);
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      const offset = 120;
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
    <div className="min-h-screen bg-background">
      <PublicHeader />

      {/* Feature categories */}
      <section className="relative py-14 px-4">
        <div className="container mx-auto max-w-7xl flex gap-28">
          {/* Scroll tracking sidebar */}
          <aside className="hidden lg:block w-56 shrink-0">
            <div className="fixed top-[112px] w-56">
              <div
                className={`transition-all duration-700 ${isVisible ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-8"}`}
              >
                <p className="pl-4 mb-6 text-[30px] font-semibold text-gray-900">
                  All Features
                </p>
              </div>
              <nav className="ml-5 border-l-2 border-gray-300">
                <ul>
                  {featureCategories.map((category) => (
                    <li key={category.id}>
                      <a
                        href={`#${category.id}`}
                        className={`block pl-4 py-2 text-sm -ml-0.5 border-l-2 transition-colors ${
                          activeId === category.id
                            ? "border-brand-violet text-brand-violet font-medium"
                            : "border-transparent text-gray-700 hover:text-gray-900"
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

          {/* Content */}
          <div className="flex-1 min-w-0 space-y-16">
            {featureCategories.map((category) => {
              return (
                <div key={category.id} id={category.id} className="scroll-mt-24">
                  <div className="mb-8">
                    <h2 className="text-2xl text-gray-900">
                      {category.title}
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 gap-4">
                    {category.features.map((feature) => (
                      <div key={feature.title} className="flex items-start gap-2.5">
                        <CheckCircle2 className={`h-4 w-4 shrink-0 mt-0.5 ${category.iconColor}`} />
                        <div>
                          <h3 className="text-base mb-0.5">{feature.title}</h3>
                          <p className="text-sm">{feature.description}</p>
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

      {/* CTA */}
      <section className="relative pt-0 py-14 scroll-mt-20">
        <div className="container mx-auto px-4 relative z-10 text-center max-w-3xl">
          <h2 className="text-2xl text-gray-900 mb-4">
            Ready to put these features to work?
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
