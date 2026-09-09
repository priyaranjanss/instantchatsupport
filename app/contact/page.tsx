"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Mail,
  Phone,
  MapPin,
  Facebook,
  Instagram,
  Linkedin,
} from "lucide-react";
import PublicHeader from "@/components/public-header";
import Footer from "@/components/footer";
import SectionAmbientGlow from "@/components/section-ambient-glow";
import { Button } from "@/components/ui/button";
import { contactPageContent } from "@/lib/contact-page-content";

export default function ContactPage() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    setIsVisible(true);
  }, []);

  const contactCards = [
    {
      description: "Send us a message and we will get back to you within 24 hours on business days.",
      value: contactPageContent.email,
      href: `mailto:${contactPageContent.email}`,
      icon: Mail,
      iconColor: "text-brand-blue",
      borderClass: "border-brand-blue/30",
      hoverClass: "hover:border-brand-blue/60 hover:bg-brand-blue/5",
    },
    {
      description: "Speak directly with a member of our team during business hours.",
      value: contactPageContent.phone,
      href: `tel:${contactPageContent.phone}`,
      icon: Phone,
      iconColor: "text-brand-teal",
      borderClass: "border-brand-teal/30",
      hoverClass: "hover:border-brand-teal/60 hover:bg-brand-teal/5",
    },
    {
      description: "Find us at our office — walk-ins welcome during business hours.",
      value: contactPageContent.address,
      href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(contactPageContent.address)}`,
      icon: MapPin,
      iconColor: "text-brand-violet",
      borderClass: "border-brand-violet/30",
      hoverClass: "hover:border-brand-violet/60 hover:bg-brand-violet/5",
    },
  ];

  const socialLinks = [
    { label: "Facebook",  href: "https://facebook.com",  icon: Facebook,  iconColor: "text-blue-600",   borderClass: "border-blue-600/30", hoverClass: "hover:border-blue-600/60 hover:bg-blue-600/5" },
    { label: "X",         href: "https://x.com",         icon: (props: any) => (
      <svg viewBox="0 0 24 24" aria-hidden="true" className={props.className} fill="currentColor">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    ), iconColor: "text-slate-900", borderClass: "border-slate-900/30", hoverClass: "hover:border-slate-900/60 hover:bg-slate-900/5" },
    { label: "Instagram", href: "https://instagram.com", icon: Instagram, iconColor: "text-brand-pink", borderClass: "border-brand-pink/30", hoverClass: "hover:border-brand-pink/60 hover:bg-brand-pink/5" },
    { label: "LinkedIn",  href: "https://linkedin.com",  icon: Linkedin,  iconColor: "text-blue-700",   borderClass: "border-blue-700/30", hoverClass: "hover:border-blue-700/60 hover:bg-blue-700/5" },
  ];

  return (
    <div className="min-h-screen bg-background">
      <PublicHeader />

            {/* Contact info cards */}
      <section className="relative py-12">
        <div className="container mx-auto px-4 max-w-7xl">
          {/* Top div: heading */}
          <div
            className={`transition-all duration-700 ${isVisible ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-8"} mb-8 md:mb-10 max-w-7xl mx-auto`}
          >
            <h2 className="text-[30px] font-semibold text-gray-900 whitespace-nowrap">
              {contactPageContent.heroTitle}
            </h2>
          </div>

          {/* Bottom div: grid two columns */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 max-w-7xl mx-auto">
            {/* Get in Touch */}
            <div id="get-in-touch" className="scroll-mt-24">
              <div className="mb-8">
                <h2 className="text-2xl text-gray-900">
                  Contact
                </h2>
              </div>

              <div className="flex flex-col items-stretch gap-4 w-full max-w-md">
                {contactCards.map(({ description, value, href, icon: Icon, iconColor, borderClass, hoverClass }) => (
                  <a
                    key={value}
                    href={href}
                    target={href.startsWith("http") ? "_blank" : undefined}
                    rel={href.startsWith("http") ? "noopener noreferrer" : undefined}
                    className={`flex items-center justify-between p-4 rounded-xl border bg-white shadow-sm transition-all text-sm ${borderClass} ${hoverClass}`}
                  >
                    <div className="flex items-start gap-3 min-w-0 pr-2">
                      <Icon className={`h-5 w-5 shrink-0 mt-0.5 ${iconColor}`} />
                      <div className="min-w-0">
                        <div className="text-slate-900 font-semibold truncate">{value}</div>
                        <div className="text-xs text-muted-foreground mt-0.5">{description}</div>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-400 shrink-0 self-center" />
                  </a>
                ))}
              </div>
            </div>

            {/* Social Media */}
            <div id="social" className="scroll-mt-24">
              <div className="mb-8">
                <h2 className="text-2xl text-gray-900">
                  Social Media
                </h2>
              </div>

              <div className="flex flex-col items-stretch gap-3 w-72">
                {socialLinks.map(({ label, href, icon: Icon, iconColor, borderClass, hoverClass }) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center justify-between px-4 py-2.5 rounded-lg border bg-white shadow-sm transition-all text-sm font-medium text-slate-700 ${borderClass} ${hoverClass}`}
                  >
                    <span className="inline-flex items-center gap-3">
                      <Icon className={`h-4 w-4 shrink-0 ${iconColor}`} />
                      <span>{label}</span>
                    </span>
                    <ArrowRight className="h-4 w-4 text-slate-400 shrink-0" />
                  </a>
                ))}
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="relative pt-0 py-14 overflow-hidden border-t border-gray-100">
        <div className="container mx-auto px-4 relative z-10 text-center max-w-3xl">
          <h2 className="text-2xl text-gray-900 mb-4">
            Ready to get started?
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


