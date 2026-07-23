"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Sparkles, Users, BarChart3, Zap, Shield, ArrowRight, CheckCircle2, Star, Bot, Send, Play, TrendingUp, Globe, Heart, MousePointerClick, Rocket, Code, Brain, Clock, Lock, Palette, BarChart, Settings, MessageCircle, FileText, Bell, Search, Filter, Download, Upload, Eye, Target, Award, ThumbsUp, ChevronRight, Layers, Cpu, Database, Cloud, Smartphone, Monitor, Tablet, ShoppingCart, GraduationCap, Stethoscope, CreditCard, Building2, Lightbulb, Infinity, CheckCircle, XCircle, AlertCircle, Info, Code2, Wifi, Server, Activity, TrendingDown, ArrowUp, ArrowDown, Star as StarIcon, Sparkles as SparklesIcon, UserPlus, Mail } from "lucide-react";
import { useEffect, useState, useRef } from "react";
import { siteConfig } from "@/lib/site-settings";
import PublicHeader from "@/components/public-header";
import Footer from "@/components/footer";
import SectionAmbientGlow from "@/components/section-ambient-glow";
import PricingPlans from "@/components/pricing-plans";
import FaqSection from "@/components/faq-section";
import LandingFeaturesSection from "@/components/landing-features-section";
import { useRedirectIfAuthenticated } from "@/hooks/use-redirect-if-authenticated";

export default function HomePage() {
  useRedirectIfAuthenticated();
  const [showChatDemo, setShowChatDemo] = useState(false);
  const [isVisible, setIsVisible] = useState<{ [key: string]: boolean }>({});
  const [stats, setStats] = useState({ users: 0, chats: 0, satisfaction: 0, responseTime: 0, teamsConnected: 0 });
  const observerRef = useRef<IntersectionObserver | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setShowChatDemo(true), 1000);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    observerRef.current = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsVisible((prev) => ({ ...prev, [entry.target.id]: true }));
          }
        });
      },
      { threshold: 0.1 }
    );

    const sections = document.querySelectorAll("section[id], .animate-on-scroll");
    sections.forEach((section) => {
      if (!section.id) section.id = `section-${Math.random().toString(36).substr(2, 9)}`;
      observerRef.current?.observe(section);
    });

    return () => {
      sections.forEach((section) => observerRef.current?.unobserve(section));
      observerRef.current?.disconnect();
    };
  }, []);

  useEffect(() => {
    const duration = 1000;
    const steps = 40;
    const stepDuration = duration / steps;

    const animateCounter = (
      start: number,
      end: number,
      setter: (val: number) => void,
      decimals = 0
    ) => {
      let current = start;
      const increment = (end - start) / steps;
      const timer = setInterval(() => {
        current += increment;
        if ((increment > 0 && current >= end) || (increment < 0 && current <= end)) {
          current = end;
          clearInterval(timer);
        }
        setter(decimals > 0 ? Number(current.toFixed(decimals)) : Math.round(current));
      }, stepDuration);
    };

    if (isVisible["stats-section"]) {
      animateCounter(0, 10000, (val) => setStats((prev) => ({ ...prev, users: val })));
      animateCounter(0, 1000000, (val) => setStats((prev) => ({ ...prev, chats: val })));
      animateCounter(0, 99, (val) => setStats((prev) => ({ ...prev, satisfaction: val })));
      animateCounter(0, 0.8, (val) => setStats((prev) => ({ ...prev, responseTime: val })), 1);
      animateCounter(0, 3500, (val) => setStats((prev) => ({ ...prev, teamsConnected: val })));
    }
  }, [isVisible["stats-section"]]);

  const siteName = siteConfig.siteName;

  const brandAccents = [
    { chip: "bg-brand-blue/10 text-brand-blue", border: "hover:border-brand-blue/40", icon: "bg-gradient-to-br from-brand-blue to-brand-purple", step: "text-brand-blue/10 group-hover:text-brand-blue/20" },
    { chip: "bg-brand-purple/10 text-brand-purple", border: "hover:border-brand-purple/40", icon: "bg-gradient-to-br from-brand-purple to-brand-cyan", step: "text-brand-purple/10 group-hover:text-brand-purple/20" },
    { chip: "bg-brand-teal/10 text-brand-teal", border: "hover:border-brand-teal/40", icon: "bg-gradient-to-br from-brand-teal to-brand-emerald", step: "text-brand-teal/10 group-hover:text-brand-teal/20" },
    { chip: "bg-brand-green/15 text-brand-teal", border: "hover:border-brand-green/40", icon: "bg-gradient-to-br from-brand-green to-brand-emerald", step: "text-brand-green/10 group-hover:text-brand-green/20" },
    { chip: "bg-brand-emerald/10 text-brand-emerald", border: "hover:border-brand-emerald/40", icon: "bg-gradient-to-br from-brand-emerald to-brand-green", step: "text-brand-emerald/10 group-hover:text-brand-emerald/20" },
    { chip: "bg-brand-cyan/10 text-brand-teal", border: "hover:border-brand-cyan/40", icon: "bg-gradient-to-br from-brand-cyan to-brand-blue", step: "text-brand-cyan/10 group-hover:text-brand-cyan/20" },
    { chip: "bg-brand-orange/10 text-brand-orange", border: "hover:border-brand-orange/40", icon: "bg-gradient-to-br from-brand-orange to-brand-purple", step: "text-brand-orange/10 group-hover:text-brand-orange/20" },
  ];

  const blueZoneAccents = [brandAccents[0], brandAccents[1], brandAccents[5]];

  // Icon mapping for dynamic content
  const iconMap: Record<string, any> = {
    Sparkles, Users, BarChart3, Zap, Shield, ArrowRight, CheckCircle2, Star, Bot, Send,
    Play, TrendingUp, Globe, Heart, MousePointerClick, Rocket, Code, Brain, Clock, Lock,
    Palette, BarChart, Settings, MessageCircle, FileText, Bell, Search, Filter, Download,
    Upload, Eye, Target, Award, ThumbsUp, ChevronRight, Layers, Cpu, Database, Cloud,
    Smartphone, Monitor, Tablet, ShoppingCart, GraduationCap, Stethoscope, CreditCard,
    Building2, Lightbulb, Infinity, CheckCircle, XCircle, AlertCircle, Info, Code2, Wifi,
    Server, Activity, TrendingDown, ArrowUp, ArrowDown, StarIcon, SparklesIcon, UserPlus
  };

  const getIcon = (name: string) => {
    return iconMap[name] || Zap; // Default to Zap if not found
  };

  const homepageContent = siteConfig.homepageContent as any;
  const heroContent = homepageContent?.hero;
  const featuresContent = homepageContent?.features;
  const statsContent = homepageContent?.stats;
  const testimonialsContent = homepageContent?.testimonials;
  const contactContent = homepageContent?.contact;

  return (
    <div className="min-h-screen bg-white relative overflow-x-clip pb-0">
      <PublicHeader />

      {/* Hero Section */}
      <section id="hero" className="section-zone-blue landing-section pt-12 pb-16 lg:pt-16 lg:pb-24 min-h-[90vh] flex flex-col justify-center">
        <SectionAmbientGlow primary="bg-brand-blue/10" secondary="bg-brand-cyan/10" />
        <div className="absolute inset-x-0 -top-40 -bottom-40 z-0 pointer-events-none" aria-hidden="true">
          <div className="absolute top-[10%] left-[5%] w-[20rem] h-[20rem] bg-brand-green/20 rounded-full blur-[80px] opacity-[0.6]" />
          <div className="absolute top-[5%] right-[12%] w-[25rem] h-[25rem] bg-brand-pink/20 rounded-full blur-[90px] opacity-[0.4]" />
          <div className="absolute top-[40%] left-[40%] w-[18rem] h-[18rem] bg-brand-green/20 rounded-full blur-[70px] opacity-[0.5]" />
          <div className="absolute bottom-[10%] right-[8%] w-[28rem] h-[28rem] bg-brand-blue/20 rounded-full blur-[90px] opacity-[0.4]" />
        </div>

        <div className="container mx-auto px-4 relative z-10 w-full">
          <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] gap-12 lg:gap-16 xl:gap-20 items-center max-w-7xl mx-auto w-full">
            {/* Left — copy */}
            <div className="min-w-0 flex flex-col items-start text-left space-y-6 sm:space-y-8">
              <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-brand-blue/10 border border-brand-blue/20">
                <span className="flex h-2.5 w-2.5 rounded-full bg-brand-emerald animate-pulse" />
                <span className="text-sm font-medium tracking-wide uppercase text-gray-800">
                  {heroContent?.badgeText || "New v2.0 Released"}
                </span>
              </div>

              {heroContent?.title ? (
                <h1
                  className="landing-h1 text-gray-900 text-balance max-w-xl"
                  dangerouslySetInnerHTML={{ __html: heroContent.title }}
                />
              ) : (
                <h1 className="landing-h1 text-gray-900 text-balance max-w-xl">
                  The Ultimate{" "}
                  <span className="bg-gradient-to-r from-brand-blue-light to-brand-blue-dark bg-clip-text text-transparent">
                    AI Support
                  </span>{" "}
                  Infrastructure for Your SaaS
                </h1>
              )}

              <p className="landing-body max-w-lg">
                {heroContent?.description || (
                  <>
                    Deploy a production-ready AI Chatbot in minutes.
                    Designed for high-growth startups and enterprise needs.
                    <span className="block mt-2 text-foreground font-medium">
                      No monthly fees. 100% White-label ready.
                    </span>
                  </>
                )}
              </p>

              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 w-full sm:w-auto">
                <Link href={heroContent?.ctaPrimary?.url || "/register"} className="w-full sm:w-auto">
                  <Button
                    variant="ghost"
                    size="lg"
                    className="w-full h-11 sm:h-12 px-7 text-sm rounded-full font-semibold transition-all hover:bg-transparent hover:opacity-95 bg-gradient-to-r from-brand-cyan-dark to-brand-blue-dark text-white shadow-brand-glow"
                  >
                    {heroContent?.ctaPrimary?.text || "Start Free Trial"}
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Button>
                </Link>
                <Link href="/login" className="w-full sm:w-auto">
                  <Button
                    variant="ghost"
                    size="lg"
                    className="w-full h-11 sm:h-12 px-7 text-sm font-medium rounded-full bg-white text-brand-blue border-2 border-brand-blue/30 transition-all hover:bg-brand-blue/10 hover:border-brand-blue/70 hover:text-brand-blue"
                  >
                    Try Demo Mode
                    <Play className="ml-2 h-4 w-4 fill-current" />
                  </Button>
                </Link>
              </div>

              {(heroContent?.trustIndicators || []).length > 0 && (
                <div className="flex flex-wrap gap-x-6 gap-y-3 pt-1">
                  {heroContent!.trustIndicators.map((item: any) => (
                    <div key={item.id} className="flex items-center gap-2 text-sm text-muted-foreground/80 font-medium">
                      <CheckCircle2 className="h-4 w-4 text-brand-emerald" />
                      {item.text}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Right — stacked product cards */}
            <div className="min-w-0 relative w-full max-w-xl mx-auto lg:max-w-none lg:mx-0">
              <div className="flex flex-col gap-3 sm:gap-4">
                {/* Top peek card */}
                <div className="rounded-3xl border border-brand-blue/15 bg-gradient-to-br from-brand-blue/10 via-white to-brand-cyan/10 shadow-brand px-5 py-4 opacity-80">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-blue to-brand-purple flex items-center justify-center shrink-0">
                      <BarChart3 className="w-4 h-4 text-white" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="h-2.5 w-28 rounded-full bg-brand-blue/20 mb-1.5" />
                      <div className="h-2 w-40 rounded-full bg-gray-200" />
                    </div>
                    <div className="text-xs font-semibold text-brand-blue bg-white/80 border border-brand-blue/15 rounded-full px-3 py-1">
                      Analytics
                    </div>
                  </div>
                </div>

                {/* Main card */}
                <div className="relative rounded-3xl border border-brand-blue/25 bg-gradient-to-br from-brand-blue via-brand-blue-dark to-brand-purple shadow-brand-lg overflow-hidden p-5 sm:p-6 min-h-[280px] sm:min-h-[320px]">
                  <div className="absolute -top-10 -right-10 w-40 h-40 bg-brand-cyan/30 rounded-full blur-3xl pointer-events-none" />
                  <div className="absolute bottom-0 left-1/3 w-48 h-32 bg-brand-purple/40 rounded-full blur-3xl pointer-events-none" />

                  <div className="relative flex items-center gap-3 mb-5">
                    <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur flex items-center justify-center">
                      <Bot className="w-5 h-5 text-white" />
                    </div>
                    <div className="flex-1 space-y-1.5">
                      <div className="h-2 w-24 rounded-full bg-white/35" />
                      <div className="h-1.5 w-36 rounded-full bg-white/20" />
                    </div>
                    <div className="text-[11px] font-semibold text-white/90 border border-white/30 rounded-full px-3 py-1">
                      Live
                    </div>
                  </div>

                  <h3 className="relative landing-h3 text-white tracking-tight mb-3 max-w-[70%]">
                    AI Support Dashboard
                  </h3>
                  <div className="relative space-y-2 mb-6 max-w-[55%]">
                    <div className="h-2 w-full rounded-full bg-white/25" />
                    <div className="h-2 w-5/6 rounded-full bg-white/20" />
                    <div className="h-2 w-2/3 rounded-full bg-white/15" />
                  </div>

                  <div className="relative grid grid-cols-3 gap-2 sm:gap-3 mb-5 max-w-[70%]">
                    <div className="rounded-2xl bg-white/15 backdrop-blur border border-white/20 p-3">
                      <div className="text-[10px] text-white/70 mb-1">Chats</div>
                      <div className="text-lg font-bold text-white">24.5k</div>
                    </div>
                    <div className="rounded-2xl bg-white/15 backdrop-blur border border-white/20 p-3">
                      <div className="text-[10px] text-white/70 mb-1">Resolved</div>
                      <div className="text-lg font-bold text-white">94%</div>
                    </div>
                    <div className="rounded-2xl bg-white/15 backdrop-blur border border-white/20 p-3">
                      <div className="text-[10px] text-white/70 mb-1">Reply</div>
                      <div className="text-lg font-bold text-white">1.2s</div>
                    </div>
                  </div>

                  {/* Floating menu overlay */}
                  <div className="absolute bottom-5 left-5 right-5 sm:left-6 sm:right-auto sm:w-64 rounded-2xl bg-white shadow-brand-lg border border-gray-100 overflow-hidden z-10">
                    <button
                      type="button"
                      className="w-full flex items-center gap-3 px-3.5 py-3 text-left hover:bg-brand-blue/5 transition-colors border-b border-gray-50"
                    >
                      <div className="w-8 h-8 rounded-lg bg-brand-blue/10 flex items-center justify-center shrink-0">
                        <Globe className="w-4 h-4 text-brand-blue" />
                      </div>
                      <span className="text-sm font-medium text-gray-900 flex-1">Embed on my site</span>
                      <ArrowRight className="w-4 h-4 text-gray-300" />
                    </button>
                    <button
                      type="button"
                      className="w-full flex items-center gap-3 px-3.5 py-3 text-left hover:bg-brand-orange/5 transition-colors"
                    >
                      <div className="w-8 h-8 rounded-lg bg-brand-orange/10 flex items-center justify-center shrink-0">
                        <Users className="w-4 h-4 text-brand-orange" />
                      </div>
                      <span className="text-sm font-medium text-gray-900 flex-1">Invite your team</span>
                      <ArrowRight className="w-4 h-4 text-gray-300" />
                    </button>
                  </div>

                  {/* Decorative chatbot bubble */}
                  <div className="absolute top-16 right-4 sm:right-6 w-28 sm:w-36 rounded-2xl bg-white/95 shadow-brand p-3 border border-white/60 hidden sm:block">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-6 h-6 rounded-full bg-gradient-to-br from-brand-green to-brand-teal flex items-center justify-center">
                        <Bot className="w-3.5 h-3.5 text-white" />
                      </div>
                      <span className="text-[10px] font-semibold text-gray-700">AI Assistant</span>
                    </div>
                    <div className="rounded-xl rounded-tl-sm bg-gray-50 text-[10px] text-gray-600 px-2 py-1.5 leading-snug">
                      Hi! How can I help you today?
                    </div>
                  </div>
                </div>

                {/* Bottom peek card */}
                <div className="rounded-3xl border border-brand-emerald/20 bg-gradient-to-br from-brand-emerald/10 via-white to-brand-teal/10 shadow-brand px-5 py-4 opacity-80">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-green to-brand-teal flex items-center justify-center shrink-0">
                      <MessageCircle className="w-4 h-4 text-white" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-gray-900">Inbox · 12 open</div>
                      <div className="h-1.5 w-32 rounded-full bg-gray-200 mt-1.5" />
                    </div>
                    <div className="text-xs font-semibold text-brand-teal bg-white/80 border border-brand-teal/20 rounded-full px-3 py-1">
                      Agents
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features grid */}
      <LandingFeaturesSection
        enabled={featuresContent?.enabled !== false}
      />

      {/* Live Demo — illustration left, text right */}
      <section id="demo" className="section-zone-green landing-section">
        <SectionAmbientGlow primary="bg-brand-emerald/10" secondary="bg-brand-teal/10" />
        <div className="container mx-auto px-4 relative z-10 w-full">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-start max-w-7xl mx-auto w-full">
            <div
              className={`min-w-0 relative order-2 lg:order-1 rounded-2xl border border-brand-green/45 bg-white p-4 sm:p-5 shadow-brand-lg cursor-pointer transition-transform hover:scale-[1.01] ${isVisible["demo"] ? "opacity-100" : "opacity-100"}`}
              onClick={() => { window.location.href = "/register"; }}
            >
              <div className="flex items-center gap-2.5 mb-4 pb-3 border-b border-gray-100">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-brand-green to-brand-teal p-2">
                  <Bot className="w-full h-full text-white" />
                </div>
                <div>
                  <h3 className="font-semibold text-xs text-gray-900">AI Chatbot Assistant</h3>
                  <p className="text-[11px] text-gray-500 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 bg-brand-emerald rounded-full animate-pulse" />
                    Online and ready
                  </p>
                </div>
              </div>
              <div className="space-y-2.5 min-h-[220px]">
                {showChatDemo && (
                  <>
                    <div className="flex items-start gap-2 animate-message-bubble">
                      <div className="w-6 h-6 rounded-full bg-gradient-to-br from-brand-green to-brand-teal p-1 shrink-0">
                        <Bot className="w-full h-full text-white" />
                      </div>
                      <div className="bg-gray-50 rounded-xl rounded-tl-sm px-3 py-2 text-xs text-gray-700 border border-brand-teal/20">
                        Hi! How can I help you today?
                      </div>
                    </div>
                    <div className="flex justify-end animate-message-bubble" style={{ animationDelay: "0.4s" }}>
                      <div className="bg-brand-teal rounded-xl rounded-tr-sm px-3 py-2 text-xs text-white max-w-[85%]">
                        My chat widget isn&apos;t showing on our website.
                      </div>
                    </div>
                    <div className="flex items-start gap-2 animate-message-bubble" style={{ animationDelay: "0.8s" }}>
                      <div className="w-6 h-6 rounded-full bg-gradient-to-br from-brand-green to-brand-teal p-1 shrink-0">
                        <Bot className="w-full h-full text-white" />
                      </div>
                      <div className="bg-gray-50 rounded-xl rounded-tl-sm px-3 py-2 text-xs text-gray-700 border border-brand-teal/20">
                        Sorry about that. Please check that the embed code is on your site and your API key is still active. That usually fixes it.
                      </div>
                    </div>
                  </>
                )}
              </div>
              <div className="mt-3 flex items-center gap-2 pt-3 border-t border-gray-100">
                <div className="flex-1 h-9 rounded-full border border-brand-teal/50 bg-gray-50 px-3 text-xs text-gray-400 flex items-center">
                  Type your message...
                </div>
                <div className="w-9 h-9 rounded-full bg-brand-teal flex items-center justify-center">
                  <Send className="h-3.5 w-3.5 text-white" />
                </div>
              </div>
            </div>
            <div className="min-w-0 order-1 lg:order-2 space-y-5 text-left lg:pl-4">
              <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full border border-brand-emerald/50 bg-brand-emerald/5">
                <Play className="h-5 w-5 text-brand-teal" />
                <span className="text-sm font-semibold tracking-wider uppercase text-brand-teal">Product Demo</span>
              </div>
              <h2 className="landing-h2">
                See AI Support in Action
              </h2>
              <p className="landing-body max-w-lg">
                Preview how our AI assistant handles real customer conversations — interpreting intent, answering product questions, and guiding visitors to the right next step with speed and consistency. Interact with the demo to experience what automated support looks like on your website.
              </p>
              <Link href="/register" className="inline-block">
                <Button
                  variant="ghost"
                  className="rounded-full h-11 px-7 text-sm font-semibold transition-all hover:bg-transparent hover:opacity-95 bg-gradient-to-r from-brand-green to-brand-teal text-white"
                >
                  {heroContent?.ctaPrimary?.text || "Start Free Trial"}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Stats — illustration left, text right */}
      {statsContent?.enabled && statsContent?.items?.length > 0 && (
        <section className="section-zone-blue landing-section">
          <SectionAmbientGlow primary="bg-brand-blue/10" secondary="bg-brand-cyan/10" />
          <div className="container mx-auto px-4 relative z-10 w-full">
            <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-start max-w-7xl mx-auto w-full">
              <div className="min-w-0 relative order-2 lg:order-1">
                <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-brand-lg">
                  <div className="font-semibold text-sm text-gray-900 mb-5">{statsContent.title || "Platform Stats"}</div>
                  <div className="grid grid-cols-2 gap-4">
                    {statsContent.items.map((stat: any, i: number) => {
                      const accent = blueZoneAccents[i % blueZoneAccents.length];
                      const textColor = accent.chip.split(" ").find((c) => c.startsWith("text-")) || "text-brand-blue";
                      return (
                        <div key={i} className="rounded-xl border border-gray-100 bg-gray-50/80 p-4 text-center">
                          <div className={`text-2xl font-bold ${textColor}`}>{stat.value}{stat.suffix}</div>
                          <div className="text-xs text-gray-500 mt-1">{stat.label}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
              <div className="min-w-0 order-1 lg:order-2 space-y-5 text-left">
                <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full border border-brand-blue/25 bg-brand-blue/5">
                  <BarChart3 className="h-5 w-5 text-brand-blue" />
                  <span className="text-sm font-semibold tracking-wider uppercase text-brand-blue">Stats</span>
                </div>
                <h2 className="landing-h2">
                  {statsContent?.title || "Trusted at Scale"}
                </h2>
                <p className="landing-body max-w-lg">
                  {statsContent.description || "Real numbers from real businesses running their support on autopilot — faster replies, happier customers, and a platform built to keep up as you grow."}
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Testimonials — text left, illustration right */}
      {testimonialsContent?.enabled && testimonialsContent?.items?.length > 0 && (
        <section className="section-zone-violet landing-section">
          <SectionAmbientGlow primary="bg-brand-violet/10" secondary="bg-brand-purple/10" />
          <div className="container mx-auto px-4 relative z-10 w-full">
            <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-start max-w-7xl mx-auto w-full">
              <div className="min-w-0 space-y-5 text-left">
                <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full border border-brand-violet/25 bg-brand-violet/5">
                  <Star className="h-5 w-5 text-brand-violet" />
                  <span className="text-sm font-semibold tracking-wider uppercase text-brand-violet">Testimonials</span>
                </div>
                <h2 className="landing-h2">
                  {testimonialsContent?.title || "Loved by Businesses"}
                </h2>
                <p className="landing-body max-w-lg">
                  {testimonialsContent.description || "See what our customers have to say about the support experience they've built with us — from faster resolutions to teams that finally have room to breathe."}
                </p>
              </div>
              <div className="min-w-0 space-y-4">
                {testimonialsContent.items.slice(0, 3).map((item: any, i: number) => {
                  const accent = blueZoneAccents[i % blueZoneAccents.length];
                  return (
                    <div key={i} className="rounded-2xl border border-gray-100 bg-white p-5 shadow-brand">
                      <div className="flex items-center gap-3 mb-3">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold ${accent.chip}`}>
                          {item.avatar ? (
                            <img src={item.avatar} alt={item.name} className="w-full h-full rounded-full object-cover" />
                          ) : (
                            item.name.charAt(0)
                          )}
                        </div>
                        <div>
                          <div className="font-semibold text-sm text-gray-900">{item.name}</div>
                          <div className="text-xs text-gray-500">{item.role}</div>
                        </div>
                      </div>
                      <p className="text-sm text-gray-600 italic">&ldquo;{item.content}&rdquo;</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      )}

      <PricingPlans />

      {/* Trust — exploded cards connected by lines */}
      <section id="stats-section" className="section-zone-trust landing-section">
        <SectionAmbientGlow primary="bg-brand-pink/10" secondary="bg-brand-violet/10" />
        <div className="container mx-auto px-4 relative z-10 w-full">
          <div className="max-w-6xl mx-auto w-full">
            <div className="text-center mb-8 sm:mb-12 space-y-3 max-w-3xl mx-auto">
              <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full border border-brand-pink/50 bg-brand-pink/5">
                <Heart className="h-5 w-5 text-brand-pink" />
                <span className="text-sm font-semibold tracking-wider uppercase text-brand-pink">Trust</span>
              </div>
              <h2 className="landing-h2">
                Thousands of Businesses Trust Us
              </h2>
            </div>

            {/* Mobile: simple stack */}
            <div className="grid grid-cols-2 gap-3 lg:hidden">
              <div className="col-span-2 rounded-[1.75rem] bg-gradient-to-br from-brand-pink to-brand-pink-dark p-5 text-white min-h-[130px] flex flex-col justify-between">
                <div className="flex items-center gap-2">
                  <Heart className="h-5 w-5 text-white/30 shrink-0" />
                  <p className="text-sm text-white/90">Teams Connected Worldwide</p>
                </div>
                <div className="text-3xl font-extrabold">
                  {stats.teamsConnected > 0 ? `${(stats.teamsConnected / 1000).toFixed(1)}K+` : "3.5K+"}
                </div>
              </div>
              <div className="col-span-2 rounded-[1.75rem] bg-gradient-to-b from-brand-violet to-brand-violet-dark p-5 text-white min-h-[180px] flex flex-col justify-between">
                <div className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-white/30 shrink-0" />
                  <p className="text-sm text-white/90">Active Users</p>
                </div>
                <div className="text-3xl sm:text-4xl font-extrabold">
                  {stats.users > 0 ? `${(stats.users / 1000).toFixed(0)}K+` : "0K+"}
                </div>
              </div>
              <div className="rounded-[1.75rem] bg-gradient-to-br from-brand-emerald to-brand-teal p-4 text-white min-h-[140px] flex flex-col justify-between">
                <div className="flex items-center gap-2">
                  <MessageCircle className="h-5 w-5 text-white/30 shrink-0" />
                  <p className="text-sm text-white/90">Chats</p>
                </div>
                <div className="text-3xl font-extrabold">
                  {stats.chats > 0 ? `${(stats.chats / 1000000).toFixed(1)}M+` : "0M+"}
                </div>
              </div>
              <div className="rounded-[1.75rem] bg-gradient-to-br from-brand-orange to-brand-amber-dark p-4 text-white min-h-[110px] flex flex-col justify-between">
                <div className="flex items-center gap-2">
                  <Star className="h-5 w-5 text-white/30 fill-current shrink-0" />
                  <p className="text-sm text-white/90">Satisfaction</p>
                </div>
                <div className="text-3xl font-extrabold">{stats.satisfaction}%</div>
              </div>
              <div className="col-span-2 rounded-[1.75rem] bg-gradient-to-br from-brand-blue to-brand-blue-dark p-4 text-white min-h-[100px] flex flex-col justify-between">
                <div className="flex items-center gap-2">
                  <Zap className="h-5 w-5 text-white/30 shrink-0" />
                  <p className="text-sm text-white/90">Avg. Response</p>
                </div>
                <div className="text-3xl font-extrabold">
                  {stats.responseTime > 0 ? `${stats.responseTime.toFixed(1)}s` : "0.8s"}
                </div>
              </div>
              <div className="col-span-2 flex justify-center pt-1 pb-2">
                <Link href="/register">
                  <Button
                    variant="ghost"
                    className="rounded-full h-11 px-6 font-semibold bg-gradient-to-r from-brand-pink to-brand-pink-dark text-white hover:bg-transparent hover:opacity-95"
                  >
                    Get Started Free
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </div>

            {/* Desktop: side cards + center, connectors in flow */}
            <div className="relative hidden lg:grid grid-cols-[minmax(200px,1fr)_minmax(280px,360px)_minmax(200px,1fr)] gap-x-0 items-center max-w-5xl mx-auto">
              {/* LEFT column */}
              <div className="flex flex-col justify-center gap-10 pr-0 z-[2]">
                {/* Teams — wide / shorter */}
                <div className="flex items-center gap-0 -rotate-[-2deg] origin-left">
                  <div className="w-[230px] shrink-0 rounded-[1.75rem] bg-gradient-to-br from-brand-pink to-brand-pink-dark p-5 text-white shadow-brand-lg min-h-[110px] flex flex-col justify-between">
                    <div className="flex items-center gap-2">
                      <Heart className="h-5 w-5 text-white/30 shrink-0" />
                      <p className="text-sm text-white/90">Teams Connected Worldwide</p>
                    </div>
                    <div className="text-3xl font-extrabold tracking-tight">
                      {stats.teamsConnected > 0
                        ? `${(stats.teamsConnected / 1000).toFixed(1)}K+`
                        : "3.5K+"}
                    </div>
                  </div>
                  <div className="flex-1 flex items-center min-w-[28px] -mr-5 relative z-0">
                    <span className="w-2.5 h-2.5 rounded-full bg-brand-pink ring-2 ring-white shrink-0" />
                    <span className="flex-1 h-px bg-brand-pink/70" />
                  </div>
                </div>

                {/* Active Users — taller */}
                <div className="flex items-center gap-0 rotate-[-5deg] origin-left">
                  <div className="w-[200px] shrink-0 rounded-[1.75rem] bg-gradient-to-b from-brand-violet to-brand-violet-dark p-5 text-white shadow-brand-lg min-h-[180px] flex flex-col justify-between">
                    <div className="flex items-center gap-2">
                      <Users className="h-5 w-5 text-white/30 shrink-0" />
                      <p className="text-sm text-white/90">Active Users</p>
                    </div>
                    <div className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-none">
                      {stats.users > 0 ? `${(stats.users / 1000).toFixed(0)}K+` : "0K+"}
                    </div>
                  </div>
                  <div className="flex-1 flex items-center min-w-[28px] -mr-5 relative z-0">
                    <span className="w-2.5 h-2.5 rounded-full bg-brand-violet ring-2 ring-white shrink-0" />
                    <span className="flex-1 h-px bg-brand-violet/70" />
                  </div>
                </div>
              </div>

              {/* CENTER black copy + CTA at bottom center */}
              <div className="relative z-[3] flex items-center justify-center pb-6">
                <div className="relative w-full rounded-[2rem] border border-brand-pink/30 bg-brand-pink/5 backdrop-blur-xl px-7 py-8 shadow-brand-lg">
                  <p className="landing-body text-gray-700">
                    Thousands of businesses are transforming their customer support with {siteName} — cutting response times, resolving more conversations automatically, and giving their teams room to focus on what actually needs a human touch. Try it free today and see the difference within minutes.
                  </p>
                  <div className="absolute left-1/2 -translate-x-1/2 bottom-0 translate-y-1/2 z-10">
                    <Link href="/register">
                      <Button
                        variant="ghost"
                        className="rounded-full h-11 px-6 font-semibold bg-gradient-to-r from-brand-pink to-brand-pink-dark text-white hover:bg-transparent hover:opacity-95 shadow-brand-lg"
                      >
                        Get Started Free
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>

              {/* RIGHT column */}
              <div className="flex flex-col justify-center gap-10 pl-0 z-[2]">
                {/* Chats — compact */}
                <div className="flex items-center gap-0 rotate-[-10deg] origin-right">
                  <div className="flex-1 flex items-center min-w-[28px] -ml-5 relative z-0">
                    <span className="flex-1 h-px bg-brand-emerald/70" />
                    <span className="w-2.5 h-2.5 rounded-full bg-brand-emerald ring-2 ring-white shrink-0" />
                  </div>
                  <div className="w-[175px] shrink-0 rounded-[1.75rem] bg-gradient-to-br from-brand-emerald to-brand-teal p-5 text-white shadow-brand-lg min-h-[105px] flex flex-col justify-between">
                    <div className="flex items-center gap-2">
                      <MessageCircle className="h-5 w-5 text-white/30 shrink-0" />
                      <p className="text-sm text-white/90">Chats</p>
                    </div>
                    <div className="text-3xl font-extrabold">
                      {stats.chats > 0 ? `${(stats.chats / 1000000).toFixed(1)}M+` : "0M+"}
                    </div>
                  </div>
                </div>

                {/* Satisfaction — wider */}
                <div className="flex items-center gap-0 -rotate-[1deg] origin-right">
                  <div className="flex-1 flex items-center min-w-[28px] -ml-5 relative z-0">
                    <span className="flex-1 h-px bg-brand-orange/70" />
                    <span className="w-2.5 h-2.5 rounded-full bg-brand-orange ring-2 ring-white shrink-0" />
                  </div>
                  <div className="w-[215px] shrink-0 rounded-[1.75rem] bg-gradient-to-br from-brand-orange to-brand-amber-dark p-5 text-white shadow-brand-lg min-h-[120px] flex flex-col justify-between">
                    <div className="flex items-center gap-2">
                      <Star className="h-5 w-5 text-white/30 fill-current shrink-0" />
                      <p className="text-sm text-white/90">Satisfaction</p>
                    </div>
                    <div className="text-3xl font-extrabold">{stats.satisfaction}%</div>
                  </div>
                </div>

                {/* Avg. Response — smaller */}
                <div className="flex items-center gap-0 rotate-[9.5deg] origin-right">
                  <div className="flex-1 flex items-center min-w-[28px] -ml-5 relative z-0">
                    <span className="flex-1 h-px bg-brand-blue/70" />
                    <span className="w-2.5 h-2.5 rounded-full bg-brand-blue ring-2 ring-white shrink-0" />
                  </div>
                  <div className="w-[165px] shrink-0 rounded-[1.75rem] bg-gradient-to-br from-brand-blue to-brand-blue-dark p-4 text-white shadow-brand-lg min-h-[95px] flex flex-col justify-between">
                    <div className="flex items-center gap-2">
                      <Zap className="h-5 w-5 text-white/30 shrink-0" />
                      <p className="text-sm text-white/90">Avg. Response</p>
                    </div>
                    <div className="text-3xl font-extrabold">
                      {stats.responseTime > 0 ? `${stats.responseTime.toFixed(1)}s` : "0.8s"}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <FaqSection email={contactContent?.email} />

      <Footer />
    </div>
  );
}