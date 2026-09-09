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
      <section id="hero" className="section-zone-blue landing-section flex flex-col justify-center">
        <SectionAmbientGlow primary="bg-brand-blue/10" secondary="bg-brand-cyan/10" />
        <div className="absolute inset-x-0 -top-40 -bottom-40 z-0 pointer-events-none" aria-hidden="true">
          <div className="absolute top-[10%] left-[5%] w-[20rem] h-[20rem] bg-brand-green/10 rounded-md blur-[80px] opacity-[0.6]" />
          <div className="absolute top-[5%] right-[12%] w-[25rem] h-[25rem] bg-brand-pink/10 rounded-md blur-[90px] opacity-[0.4]" />
          <div className="absolute top-[40%] left-[40%] w-[18rem] h-[18rem] bg-brand-green/10 rounded-md blur-[70px] opacity-[0.5]" />
          <div className="absolute bottom-[10%] right-[8%] w-[28rem] h-[28rem] bg-brand-blue/10 rounded-md blur-[90px] opacity-[0.4]" />
        </div>

        <div className="container mx-auto px-4 relative z-10 w-full">
          <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] gap-12 lg:gap-16 xl:gap-20 items-center max-w-7xl mx-auto w-full">
            {/* Left — copy */}
            <div className="min-w-0 flex flex-col items-start text-left space-y-6 sm:space-y-8">
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-brand-blue/10 border border-brand-blue/30">
                <span className="flex h-2 w-2 rounded-full bg-brand-emerald animate-pulse" />
                <span className="text-xs font-semibold tracking-wide uppercase text-gray-900">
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
                    size="default"
                    className="w-full sm:w-auto rounded-md font-semibold bg-brand-blue hover:bg-brand-blue-dark text-white shadow-brand-glow group transition-all"
                  >
                    {heroContent?.ctaPrimary?.text || "Start Free Trial"}
                    <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </Link>
                <Link href="/login" className="w-full sm:w-auto">
                <Button
                  variant="ghost"
                  size="default"
                  className="w-full sm:w-auto rounded-md font-semibold bg-white text-brand-blue border-2 border-brand-blue/30 hover:bg-brand-blue/5 transition-all"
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
                {/* Main card */}
                <div className="relative rounded-sm border border-brand-blue/25 bg-gradient-to-br from-brand-blue via-brand-blue-dark to-brand-purple shadow-brand-lg overflow-hidden p-5 sm:p-6 min-h-[280px] sm:min-h-[320px]">
                  <div className="absolute -top-10 -right-10 w-40 h-40 bg-brand-cyan/30 rounded-sm blur-3xl pointer-events-none" />
                  <div className="absolute bottom-0 left-1/3 w-48 h-32 bg-brand-purple/40 rounded-sm blur-3xl pointer-events-none" />

                  <div className="relative flex items-center gap-3 mb-5">
                    <div className="w-10 h-10 rounded-full bg-white/15 backdrop-blur flex items-center justify-center">
                      <Bot className="w-5 h-5 text-white" />
                    </div>
                    <div className="flex-1 space-y-1.5">
                      <div className="h-2 w-24 rounded-full bg-white/35" />
                      <div className="h-1.5 w-36 rounded-full bg-white/20" />
                    </div>
                    <div className="text-[11px] font-semibold text-white/90 border border-white/30 rounded-sm px-3 py-1">
                      Live
                    </div>
                  </div>

                  <h3 className="relative landing-h3 text-white tracking-tight mb-3 max-w-[70%]">
                    AI Support Dashboard
                  </h3>
                  <div className="relative space-y-2 mb-6 max-w-[55%]">
                    <div className="h-2 w-full rounded-sm bg-white/25" />
                    <div className="h-2 w-5/6 rounded-sm bg-white/20" />
                    <div className="h-2 w-2/3 rounded-sm bg-white/15" />
                  </div>

                  <div className="relative grid grid-cols-3 gap-2 sm:gap-3 mb-5 max-w-[70%]">
                    <div className="rounded-sm bg-white/15 backdrop-blur border border-white/20 p-3">
                      <div className="text-[10px] text-white/70 mb-1">Chats</div>
                      <div className="text-lg font-bold text-white">24.5k</div>
                    </div>
                    <div className="rounded-sm bg-white/15 backdrop-blur border border-white/20 p-3">
                      <div className="text-[10px] text-white/70 mb-1">Resolved</div>
                      <div className="text-lg font-bold text-white">94%</div>
                    </div>
                    <div className="rounded-sm bg-white/15 backdrop-blur border border-white/20 p-3">
                      <div className="text-[10px] text-white/70 mb-1">Reply</div>
                      <div className="text-lg font-bold text-white">1.2s</div>
                    </div>
                  </div>

                  {/* Floating menu overlay */}
                  <div className="absolute bottom-5 left-5 right-5 sm:left-6 sm:right-auto sm:w-64 rounded-sm bg-white shadow-brand-lg border border-gray-100 overflow-hidden z-10">
                    <button
                      type="button"
                      className="w-full flex items-center gap-3 px-3.5 py-3 text-left hover:bg-brand-blue/5 transition-colors border-b border-gray-50"
                    >
                      <div className="w-8 h-8 rounded-full bg-brand-blue/10 flex items-center justify-center shrink-0">
                        <Globe className="w-4 h-4 text-brand-blue" />
                      </div>
                      <span className="text-sm font-medium text-gray-900 flex-1">Embed on my site</span>
                      <ArrowRight className="w-4 h-4 text-gray-300" />
                    </button>
                    <button
                      type="button"
                      className="w-full flex items-center gap-3 px-3.5 py-3 text-left hover:bg-brand-orange/5 transition-colors"
                    >
                      <div className="w-8 h-8 rounded-full bg-brand-orange/10 flex items-center justify-center shrink-0">
                        <Users className="w-4 h-4 text-brand-orange" />
                      </div>
                      <span className="text-sm font-medium text-gray-900 flex-1">Invite your team</span>
                      <ArrowRight className="w-4 h-4 text-gray-300" />
                    </button>
                  </div>

                  {/* Decorative chatbot bubble */}
                  <div className="absolute top-16 right-4 sm:right-6 w-36 rounded-sm bg-white shadow-brand border border-gray-200 hidden sm:block">
                    <div className="flex items-center gap-2 px-3 py-2 border-b border-gray-100">
                      <div className="w-6 h-6 rounded-sm bg-brand-blue flex items-center justify-center">
                        <Bot className="w-3.5 h-3.5 text-white" />
                      </div>
                      <div>
                        <div className="text-[10px] font-semibold text-gray-900 leading-none">AI Assistant</div>
                        <div className="text-[9px] text-gray-500 mt-0.5 flex items-center gap-1">
                          <span className="w-1.5 h-1.5 bg-brand-blue rounded-sm" />
                          Online
                        </div>
                      </div>
                    </div>
                    <div className="p-2.5 bg-white">
                      <div className="flex gap-1.5">
                        <div className="w-5 h-5 rounded-[6px] bg-[#173D4D] text-white text-[8px] font-semibold flex items-center justify-center shrink-0">AI</div>
                        <div className="min-w-0">
                          <div className="text-[9px] font-semibold text-gray-900 leading-none">
                            AI Assistant <span className="font-normal text-gray-400 ml-1">now</span>
                          </div>
                          <div className="text-[10px] text-gray-700 mt-0.5 leading-snug">
                            Hi! How can I help you today?
                          </div>
                        </div>
                      </div>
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
              className={`min-w-0 relative order-2 lg:order-1 rounded-sm border border-brand-green/45 bg-white p-4 sm:p-5 shadow-brand-lg cursor-pointer transition-transform hover:scale-[1.01] ${isVisible["demo"] ? "opacity-100" : "opacity-100"}`}
              onClick={() => { window.location.href = "/register"; }}
            >
              <div className="flex items-center gap-2.5 mb-4 pb-3 border-b border-gray-100">
                <div className="w-9 h-9 rounded-sm bg-brand-blue flex items-center justify-center p-2">
                  <Bot className="w-full h-full text-white" />
                </div>
                <div>
                  <h3 className="font-semibold text-xs text-gray-900">AI Chatbot Assistant</h3>
                  <p className="text-[11px] text-gray-500 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 bg-brand-blue rounded-sm" />
                    Online
                  </p>
                </div>
              </div>
              <div className="space-y-0.5 min-h-[220px] bg-white -mx-4 sm:-mx-5 px-2 sm:px-3 py-2">
                {showChatDemo && (
                  <>
                    <div className="flex gap-2 px-2 py-1.5 animate-message-bubble">
                      <div className="w-7 h-7 rounded-[6px] bg-[#173D4D] text-white text-[10px] font-semibold flex items-center justify-center shrink-0">AI</div>
                      <div className="min-w-0">
                        <div className="flex items-baseline gap-1.5 leading-none mb-0.5">
                          <span className="text-[11px] font-semibold text-gray-900">AI Assistant</span>
                          <span className="text-[10px] text-gray-400">09:41</span>
                        </div>
                        <p className="text-xs text-gray-800 leading-relaxed">Hi! How can I help you today?</p>
                      </div>
                    </div>
                    <div className="flex gap-2 px-2 py-1.5 animate-message-bubble" style={{ animationDelay: "0.4s" }}>
                      <div className="w-7 h-7 rounded-[6px] bg-[#173D4D]/10 text-[#173D4D] text-[10px] font-semibold flex items-center justify-center shrink-0">Y</div>
                      <div className="min-w-0">
                        <div className="flex items-baseline gap-1.5 leading-none mb-0.5">
                          <span className="text-[11px] font-semibold text-gray-900">You</span>
                          <span className="text-[10px] text-gray-400">09:41</span>
                        </div>
                        <p className="text-xs text-gray-800 leading-relaxed">My chat widget isn&apos;t showing on our website.</p>
                      </div>
                    </div>
                    <div className="flex gap-2 px-2 py-0.5 animate-message-bubble" style={{ animationDelay: "0.8s" }}>
                      <div className="w-7 h-7 shrink-0" />
                      <p className="text-xs text-gray-800 leading-relaxed">Sorry about that. Please check that the embed code is on your site and your API key is still active. That usually fixes it.</p>
                    </div>
                  </>
                )}
              </div>
              <div className="mt-0 flex items-center gap-2 pt-3 border-t border-gray-100">
                <div className="flex-1 h-9 rounded-sm border border-gray-200 bg-white px-3 text-xs text-gray-400 flex items-center">
                  Write a message
                </div>
                <div className="w-9 h-9 rounded-sm bg-brand-blue flex items-center justify-center">
                  <Send className="h-3.5 w-3.5 text-white" />
                </div>
              </div>
            </div>
            <div className="min-w-0 order-1 lg:order-2 space-y-2.5 text-left lg:pl-4">
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-brand-emerald/10 border border-brand-emerald/30">
                <Play className="h-4 w-4 text-brand-teal" />
                <span className="text-xs font-semibold tracking-wider uppercase text-brand-teal-dark">Product Demo</span>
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
                  size="default"
                  className="rounded-sm font-semibold transition-all hover:bg-transparent hover:opacity-95 bg-gradient-to-r from-brand-green to-brand-teal text-white group"
                >
                  {heroContent?.ctaPrimary?.text || "Start Free Trial"}
                  <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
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
                <div className="rounded-sm border border-gray-100 bg-white p-6 shadow-brand-lg">
                  <div className="font-semibold text-sm text-gray-900 mb-5">{statsContent.title || "Platform Stats"}</div>
                  <div className="grid grid-cols-2 gap-4">
                    {statsContent.items.map((stat: any, i: number) => {
                      const accent = blueZoneAccents[i % blueZoneAccents.length];
                      const textColor = accent.chip.split(" ").find((c) => c.startsWith("text-")) || "text-brand-blue";
                      return (
                        <div key={i} className="rounded-sm border border-gray-100 bg-gray-50/80 p-4 text-center">
                          <div className={`text-2xl font-bold ${textColor}`}>{stat.value}{stat.suffix}</div>
                          <div className="text-xs text-gray-500 mt-1">{stat.label}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
              <div className="min-w-0 order-1 lg:order-2 space-y-2.5 text-left">
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-brand-blue/10 border border-brand-blue/30">
                  <BarChart3 className="h-4 w-4 text-brand-blue" />
                  <span className="text-xs font-semibold tracking-wider uppercase text-brand-blue-dark">Stats</span>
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
              <div className="min-w-0 space-y-2.5 text-left">
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-brand-violet/10 border border-violet-500/30">
                  <Star className="h-4 w-4 text-brand-violet" />
                  <span className="text-xs font-semibold tracking-wider uppercase text-violet-700">Testimonials</span>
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
                    <div key={i} className="rounded-sm border border-gray-100 bg-white p-5 shadow-brand">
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

      {/* Trust — staggered masonry cards */}
      <section id="stats-section" className="section-zone-trust landing-section overflow-hidden">
        <SectionAmbientGlow primary="bg-brand-pink/10" secondary="bg-brand-violet/10" />
        <div className="container mx-auto px-4 relative z-10 w-full">
            <div className="max-w-7xl mx-auto w-full">
            <div className="mb-10 sm:mb-14 w-full">
              <div className="mb-2.5">
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-brand-pink/10 border border-pink-500/30 backdrop-blur-sm">
                  <Heart className="h-4 w-4 text-brand-pink" />
                  <span className="text-xs font-semibold tracking-wider uppercase text-pink-700">Trust</span>
                </div>
              </div>
              <h2 className="landing-h2">
                Thousands of Businesses Trust Us
              </h2>
            </div>

            {/* Masonry grid — CSS columns for natural stagger */}
            <div className="columns-1 sm:columns-2 lg:columns-3 gap-5 sm:gap-6 max-w-5xl mx-auto">
              {/* Teams — large, more padding */}
              <div className="break-inside-avoid mb-4 sm:mb-5">
                <div className="rounded-sm border border-white/40 bg-white/15 backdrop-blur-xl shadow-[0_8px_32px_rgba(0,0,0,0.1)] p-7 sm:p-8 hover:bg-white/25 transition-all hover:scale-[1.02]">
                  <Heart className="h-8 w-8 text-brand-pink mb-3" />
                  <div className="text-4xl sm:text-[2.5rem] font-extrabold text-gray-900 leading-none">
                    {stats.teamsConnected > 0 ? `${(stats.teamsConnected / 1000).toFixed(1)}K+` : "3.5K+"}
                  </div>
                  <div className="text-sm text-gray-600 mt-2 font-medium">Teams Connected Worldwide</div>
                </div>
              </div>

              {/* Chats — compact */}
              <div className="break-inside-avoid mb-4 sm:mb-5">
                <div className="rounded-sm border border-white/40 bg-white/15 backdrop-blur-xl shadow-[0_8px_32px_rgba(0,0,0,0.1)] p-5 sm:p-6 hover:bg-white/25 transition-all hover:scale-[1.02]">
                  <MessageCircle className="h-6 w-6 text-brand-teal mb-2" />
                  <div className="text-3xl sm:text-4xl font-extrabold text-gray-900 leading-none">
                    {stats.chats > 0 ? `${(stats.chats / 1000000).toFixed(1)}M+` : "0M+"}
                  </div>
                  <div className="text-xs text-gray-600 mt-1.5 font-medium">Conversations Handled</div>
                </div>
              </div>

              {/* Satisfaction — tall, prominent */}
              <div className="break-inside-avoid mb-4 sm:mb-5">
                <div className="rounded-sm border border-white/40 bg-white/15 backdrop-blur-xl shadow-[0_8px_32px_rgba(0,0,0,0.1)] p-7 sm:p-9 hover:bg-white/25 transition-all hover:scale-[1.02]">
                  <Star className="h-8 w-8 text-brand-orange mb-3 fill-brand-orange/30" />
                  <div className="text-[2.5rem] font-extrabold text-gray-900 leading-none">{stats.satisfaction}%</div>
                  <div className="text-sm text-gray-600 mt-2 font-medium">Customer Satisfaction</div>
                </div>
              </div>

              {/* Active Users — medium */}
              <div className="break-inside-avoid mb-4 sm:mb-5">
                <div className="rounded-sm border border-white/40 bg-white/15 backdrop-blur-xl shadow-[0_8px_32px_rgba(0,0,0,0.1)] p-6 sm:p-7 hover:bg-white/25 transition-all hover:scale-[1.02]">
                  <Users className="h-7 w-7 text-brand-violet mb-2.5" />
                  <div className="text-3xl sm:text-4xl font-extrabold text-gray-900 leading-none">
                    {stats.users > 0 ? `${(stats.users / 1000).toFixed(0)}K+` : "0K+"}
                  </div>
                  <div className="text-xs text-gray-600 mt-1.5 font-medium">Active Users</div>
                </div>
              </div>

              {/* Response Time — wide, landscape-ish */}
              <div className="break-inside-avoid mb-4 sm:mb-5">
                <div className="rounded-sm border border-white/40 bg-white/15 backdrop-blur-xl shadow-[0_8px_32px_rgba(0,0,0,0.1)] p-6 sm:p-7 hover:bg-white/25 transition-all hover:scale-[1.02]">
                  <Zap className="h-6 w-6 text-brand-blue mb-2" />
                  <div className="text-3xl sm:text-4xl font-extrabold text-gray-900 leading-none">
                    {stats.responseTime > 0 ? `${stats.responseTime.toFixed(1)}s` : "0.8s"}
                  </div>
                  <div className="text-xs text-gray-600 mt-1.5 font-medium">Average Response Time</div>
                </div>
              </div>

              {/* Uptime — compact */}
              <div className="break-inside-avoid mb-4 sm:mb-5">
                <div className="rounded-sm border border-white/40 bg-white/15 backdrop-blur-xl shadow-[0_8px_32px_rgba(0,0,0,0.1)] p-5 sm:p-6 hover:bg-white/25 transition-all hover:scale-[1.02]">
                  <CheckCircle2 className="h-6 w-6 text-brand-emerald mb-2" />
                  <div className="text-3xl sm:text-4xl font-extrabold text-gray-900 leading-none">99.9%</div>
                  <div className="text-xs text-gray-600 mt-1.5 font-medium">Uptime Guarantee</div>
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


