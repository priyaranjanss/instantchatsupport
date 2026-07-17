"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Mail,
  Phone,
  MapPin,
  MessageCircle,
  Facebook,
  Twitter,
  Instagram,
  Linkedin,
  ChevronDown,
  HeadphonesIcon,
  Ticket,
  Clock,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import PublicHeader from "@/components/public-header";
import Footer from "@/components/footer";
import SectionAmbientGlow from "@/components/section-ambient-glow";
import { Button } from "@/components/ui/button";
import { contactPageContent } from "@/lib/contact-page-content";

export default function ContactPage() {
  const [isVisible, setIsVisible] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  useEffect(() => {
    setIsVisible(true);
  }, []);

  const contactCards = [
    {
      icon: Mail,
      title: "Email Us",
      description: "Send us a message and we will get back to you within 24 hours on business days.",
      value: contactPageContent.email,
      href: `mailto:${contactPageContent.email}`,
      accent: "text-brand-blue",
      badgeClass: "border-brand-blue/50 bg-brand-blue/5",
      iconColor: "text-brand-blue",
      hoverBorder: "hover:border-brand-blue/50",
    },
    {
      icon: Phone,
      title: "Call Us",
      description: "Speak directly with a member of our team during business hours.",
      value: contactPageContent.phone,
      href: `tel:${contactPageContent.phone}`,
      accent: "text-brand-teal",
      badgeClass: "border-brand-teal/50 bg-brand-teal/5",
      iconColor: "text-brand-teal",
      hoverBorder: "hover:border-brand-teal/50",
    },
    {
      icon: MapPin,
      title: "Our Address",
      description: "Find us at our office — walk-ins welcome during business hours.",
      value: contactPageContent.address,
      href: null,
      accent: "text-brand-violet",
      badgeClass: "border-brand-violet/50 bg-brand-violet/5",
      iconColor: "text-brand-violet",
      hoverBorder: "hover:border-brand-violet/50",
    },
  ];

  const supportOptions = [
    {
      icon: MessageCircle,
      title: "Live Chat Support",
      description: "Chat with our AI assistant instantly — available 24/7 with agent handoff during business hours.",
      details: ["Instant AI responses", "Human agent escalation", "No wait time"],
      accent: "text-brand-cyan",
      badgeClass: "border-brand-cyan/50 bg-brand-cyan/5",
      iconColor: "text-brand-cyan",
    },
    {
      icon: Ticket,
      title: "Submit a Ticket",
      description: "Open a support ticket for detailed issues — track progress and receive updates by email.",
      details: ["Priority-based routing", "Email notifications", "Full conversation thread"],
      accent: "text-brand-orange",
      badgeClass: "border-brand-orange/50 bg-brand-orange/5",
      iconColor: "text-brand-orange",
      href: "/submit-ticket",
    },
    {
      icon: HeadphonesIcon,
      title: "Dedicated Support",
      description: "Enterprise customers get a dedicated support contact and guaranteed response SLAs.",
      details: ["Named support contact", "SLA guarantees", "Priority queue"],
      accent: "text-brand-purple",
      badgeClass: "border-brand-purple/50 bg-brand-purple/5",
      iconColor: "text-brand-purple",
    },
    {
      icon: Clock,
      title: "Business Hours",
      description: "Our support team is available Monday through Friday for live assistance.",
      details: ["Mon–Fri: 9am – 6pm", "AI available 24/7", "Response within 24h"],
      accent: "text-brand-pink",
      badgeClass: "border-brand-pink/50 bg-brand-pink/5",
      iconColor: "text-brand-pink",
    },
  ];

  const socialLinks = [
    { label: "Facebook",  href: "https://facebook.com",  icon: Facebook,  action: "Follow",  buttonClass: "bg-blue-600 text-white",   bg: "bg-blue-600/10",   border: "border-blue-600/30",   color: "text-blue-600",   hoverBorder: "hover:border-blue-600/50"   },
    { label: "Twitter",   href: "https://twitter.com",   icon: Twitter,   action: "Follow",  buttonClass: "bg-sky-500 text-white",    bg: "bg-sky-500/10",    border: "border-sky-500/30",    color: "text-sky-500",    hoverBorder: "hover:border-sky-500/50"    },
    { label: "Instagram", href: "https://instagram.com", icon: Instagram, action: "Follow",  buttonClass: "bg-brand-pink text-white", bg: "bg-brand-pink/10", border: "border-brand-pink/30", color: "text-brand-pink", hoverBorder: "hover:border-brand-pink/50" },
    { label: "LinkedIn",  href: "https://linkedin.com",  icon: Linkedin,  action: "Connect", buttonClass: "bg-blue-700 text-white",   bg: "bg-blue-700/10",   border: "border-blue-700/30",   color: "text-blue-700",   hoverBorder: "hover:border-blue-700/50"   },
  ];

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
              <MessageCircle className="h-5 w-5 text-brand-violet" />
              <span className="text-sm font-semibold tracking-wider uppercase text-brand-violet">
                Contact Us
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight leading-tight mb-5 text-gray-900">
              {contactPageContent.heroTitle}
            </h1>
            <p className="text-base sm:text-lg md:text-xl text-gray-500 max-w-5xl mx-auto leading-relaxed">
              {contactPageContent.heroDescription}
            </p>
          </div>
        </div>
      </section>

      {/* Contact info cards */}
      <section className="relative py-8 px-4"
        style={{paddingBottom: "5rem" }}
      >
        <div className="container mx-auto max-w-6xl space-y-16">

          {/* Get in Touch */}
          <div id="get-in-touch" className="scroll-mt-24">
            <div className="mb-8 space-y-4">
              <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full border border-brand-blue/50 bg-brand-blue/5">
                <Mail className="h-5 w-5 text-brand-blue" />
                <span className="text-sm font-semibold tracking-wider uppercase text-brand-blue">
                  Get in Touch
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight text-gray-900">
                Reach Us Directly
              </h2>
              <p className="text-lg text-gray-500 leading-relaxed max-w-3xl">
                Choose the contact method that works best for you — email, phone, or visit us in person.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {contactCards.map((card) => {
                const Icon = card.icon;
                return (
                  <div
                    key={card.title}
                    className={`rounded-2xl border-2 border-gray-300 bg-white p-5 shadow-brand hover:shadow-brand-lg transition-all duration-300 ${card.hoverBorder}`}
                  >
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className={`h-5 w-5 shrink-0 mt-0.5 ${card.iconColor}`} />
                      <div className="min-w-0">
                        <h3 className="font-semibold text-sm text-gray-900 mb-1.5">{card.title}</h3>
                        <p className="text-sm text-gray-500 leading-relaxed mb-3">{card.description}</p>
                        {card.href ? (
                          <a href={card.href}>
                            <Button
                              variant="ghost"
                              className={`h-9 px-4 rounded-full text-xs font-semibold transition-all hover:opacity-90 flex items-center gap-2 ${
                                card.iconColor === "text-brand-blue"   ? "bg-brand-blue text-white" :
                                card.iconColor === "text-brand-teal"   ? "bg-brand-teal text-white" :
                                card.iconColor === "text-brand-violet" ? "bg-brand-violet text-white" : "bg-brand-blue text-white"
                              }`}
                            >
                              <card.icon className="h-3.5 w-3.5 shrink-0" />
                              {card.value}
                            </Button>
                          </a>
                        ) : (
                          <p className={`text-sm font-medium ${card.iconColor}`}>{card.value}</p>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Support options */}
          <div id="support" className="scroll-mt-24">
            <div className="mb-8 space-y-4">
              <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full border border-brand-teal/50 bg-brand-teal/5">
                <HeadphonesIcon className="h-5 w-5 text-brand-teal" />
                <span className="text-sm font-semibold tracking-wider uppercase text-brand-teal">
                  Support Channels
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight text-gray-900">
                Multiple Ways to Get Help
              </h2>
              <p className="text-lg text-gray-500 leading-relaxed max-w-3xl">
                From instant AI chat to dedicated enterprise support — choose the channel that fits your needs.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-2 gap-4">
              {supportOptions.map((option) => {
                const Icon = option.icon;
                const content = (
                  <div className="rounded-2xl border-2 border-gray-300 bg-white p-5 shadow-brand hover:shadow-brand-lg transition-shadow h-full">
                    <div className="flex items-start gap-3">
                      <div className={`inline-flex items-center justify-center w-9 h-9 rounded-xl shrink-0 ${option.badgeClass} border-2 ${option.badgeClass.replace("bg-", "border-").replace("/5", "/30")}`}>
                        <Icon className={`h-4 w-4 ${option.iconColor}`} />
                      </div>
                      <div>
                        <h3 className="font-semibold text-sm text-gray-900 mb-1.5">{option.title}</h3>
                        <p className="text-sm text-gray-500 leading-relaxed mb-3">{option.description}</p>
                        <ul className="space-y-1">
                          {option.details.map((d) => (
                            <li key={d} className="flex items-center gap-1.5">
                              <CheckCircle2 className={`h-3.5 w-3.5 shrink-0 ${option.iconColor}`} />
                              <span className="text-xs text-gray-500">{d}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                );

                return option.href ? (
                  <Link key={option.title} href={option.href} className="block">
                    {content}
                  </Link>
                ) : (
                  <div key={option.title}>{content}</div>
                );
              })}
            </div>
          </div>

          {/* Social Media */}
          <div id="social" className="scroll-mt-24">
            <div className="mb-8 space-y-4">
              <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full border border-brand-purple/50 bg-brand-purple/5">
                <Sparkles className="h-5 w-5 text-brand-purple" />
                <span className="text-sm font-semibold tracking-wider uppercase text-brand-purple">
                  Social Media
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight text-gray-900">
                Follow & Connect
              </h2>
              <p className="text-lg text-gray-500 leading-relaxed max-w-3xl">
                Stay up to date with the latest news, product updates, and insights.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-2 gap-4">
              {socialLinks.map(({ label, href, icon: Icon, action, buttonClass, bg, border, color, hoverBorder }) => (
                <div
                  key={label}
                  className={`rounded-2xl border-2 border-gray-300 bg-white p-5 shadow-brand hover:shadow-brand-lg transition-all duration-300 ${hoverBorder}`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`w-9 h-9 rounded-xl ${bg} border-2 ${border} flex items-center justify-center shrink-0`}>
                        <Icon className={`h-4 w-4 ${color}`} />
                      </div>
                      <p className="font-semibold text-sm text-gray-900">{label}</p>
                    </div>
                    <a href={href} target="_blank" rel="noopener noreferrer" className="shrink-0">
                      <Button
                        variant="ghost"
                        className={`h-9 px-4 rounded-full text-xs font-semibold transition-all hover:opacity-90 flex items-center gap-2 ${buttonClass}`}
                      >
                        {action}
                        <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                      </Button>
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* FAQ */}
          <div id="faq" className="scroll-mt-24">
            <div className="mb-8 space-y-4">
              <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full border border-brand-cyan/50 bg-brand-cyan/5">
                <MessageCircle className="h-5 w-5 text-brand-cyan" />
                <span className="text-sm font-semibold tracking-wider uppercase text-brand-cyan">
                  FAQ
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight text-gray-900">
                {contactPageContent.faqTitle}
              </h2>
              <p className="text-lg text-gray-500 leading-relaxed max-w-3xl">
                {contactPageContent.faqDescription}
              </p>
            </div>

            <div className="space-y-3 max-w-3xl">
              {contactPageContent.faqs.map((faq, index) => (
                <div
                  key={index}
                  className="rounded-2xl border-2 border-gray-300 bg-white shadow-brand overflow-hidden"
                >
                  <button
                    className="w-full flex items-center justify-between gap-3 p-5 text-left hover:bg-gray-100 transition-colors"
                    onClick={() => setOpenFaq(openFaq === index ? null : index)}
                  >
                    <span className="font-semibold text-sm text-gray-900">{faq.question}</span>
                    <ChevronDown
                      className={`h-6 w-6 text-brand-cyan-dark shrink-0 transition-transform duration-200 ${openFaq === index ? "rotate-180" : ""}`}
                    />
                  </button>
                  {openFaq === index && (
                    <div className="px-5 pb-5">
                      <p className="text-sm text-gray-500 leading-relaxed">{faq.answer}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

        </div>
      </section>

      <Footer />
    </div>
  );
}
