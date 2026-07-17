"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Sparkles, Users, BarChart3, Zap, Shield, ArrowRight, CheckCircle2, Star, Bot, Send, Play, TrendingUp, Globe, Heart, MousePointerClick, Rocket, Code, Brain, Clock, Lock, Palette, BarChart, Settings, MessageCircle, FileText, Bell, Search, Filter, Download, Upload, Eye, Target, Award, ThumbsUp, ChevronRight, Layers, Cpu, Database, Cloud, Smartphone, Monitor, Tablet, ShoppingCart, GraduationCap, Stethoscope, CreditCard, Building2, Lightbulb, Infinity, CheckCircle, XCircle, AlertCircle, Info, Code2, Wifi, Server, Activity, TrendingDown, ArrowUp, ArrowDown, Star as StarIcon, Sparkles as SparklesIcon, UserPlus, Mail } from "lucide-react";
import { useEffect, useState, useRef } from "react";
import { useSiteSettings } from "@/components/site-settings-provider";
import PublicHeader from "@/components/public-header";
import Footer from "@/components/footer";
import SectionAmbientGlow from "@/components/section-ambient-glow";
import PricingPlans from "@/components/pricing-plans";
import { useRedirectIfAuthenticated } from "@/hooks/use-redirect-if-authenticated";

export default function HomePage() {
  useRedirectIfAuthenticated();
  const [showChatDemo, setShowChatDemo] = useState(false);
  const [isVisible, setIsVisible] = useState<{ [key: string]: boolean }>({});
  const [stats, setStats] = useState({ users: 0, chats: 0, satisfaction: 0, responseTime: 0, teamsConnected: 0 });
  const { settings: siteSettings } = useSiteSettings();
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

  const siteName = siteSettings.siteName || "ChatFlow";

  const brandAccents = [
    { chip: "bg-brand-blue/10 text-brand-blue", border: "hover:border-brand-blue/40", icon: "bg-gradient-to-br from-brand-blue to-brand-purple", step: "text-brand-blue/10 group-hover:text-brand-blue/20" },
    { chip: "bg-brand-purple/10 text-brand-purple", border: "hover:border-brand-purple/40", icon: "bg-gradient-to-br from-brand-purple to-brand-cyan", step: "text-brand-purple/10 group-hover:text-brand-purple/20" },
    { chip: "bg-brand-teal/10 text-brand-teal", border: "hover:border-brand-teal/40", icon: "bg-gradient-to-br from-brand-teal to-brand-emerald", step: "text-brand-teal/10 group-hover:text-brand-teal/20" },
    { chip: "bg-brand-green/15 text-brand-teal", border: "hover:border-brand-green/40", icon: "bg-gradient-to-br from-brand-green to-brand-emerald", step: "text-brand-green/10 group-hover:text-brand-green/20" },
    { chip: "bg-brand-emerald/10 text-brand-emerald", border: "hover:border-brand-emerald/40", icon: "bg-gradient-to-br from-brand-emerald to-brand-green", step: "text-brand-emerald/10 group-hover:text-brand-emerald/20" },
    { chip: "bg-brand-cyan/10 text-brand-teal", border: "hover:border-brand-cyan/40", icon: "bg-gradient-to-br from-brand-cyan to-brand-blue", step: "text-brand-cyan/10 group-hover:text-brand-cyan/20" },
    { chip: "bg-brand-orange/10 text-brand-orange", border: "hover:border-brand-orange/40", icon: "bg-gradient-to-br from-brand-orange to-brand-purple", step: "text-brand-orange/10 group-hover:text-brand-orange/20" },
  ];

  const chartBarColors = [
    "bg-brand-blue/25 hover:bg-brand-blue",
    "bg-brand-purple/25 hover:bg-brand-purple",
    "bg-brand-cyan/25 hover:bg-brand-cyan",
    "bg-brand-green/25 hover:bg-brand-green",
    "bg-brand-emerald/25 hover:bg-brand-emerald",
    "bg-brand-orange/25 hover:bg-brand-orange",
    "bg-brand-teal/25 hover:bg-brand-teal",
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

  const homepageContent = siteSettings.homepageContent as any;
  const heroContent = homepageContent?.hero;
  const featuresContent = homepageContent?.features;
  const statsContent = homepageContent?.stats;
  const testimonialsContent = homepageContent?.testimonials;
  const howItWorksContent = homepageContent?.howItWorks;
  const useCasesContent = homepageContent?.useCases;
  const contactContent = homepageContent?.contact;

  return (
    <div className="min-h-screen bg-white relative overflow-x-clip">
      <PublicHeader />

      {/* Hero Section - SaaS Product Focused */}
      <section id="hero" className="section-zone-blue landing-section pt-12 pb-20 lg:pt-16 lg:pb-32 items-center justify-center min-h-[90vh] flex flex-col">
        <SectionAmbientGlow primary="bg-brand-blue/10" secondary="bg-brand-cyan/10" />
        {/* Extra ambient bubbles for richer background */}
        <div className="absolute inset-x-0 -top-40 -bottom-40 z-0 pointer-events-none" aria-hidden="true">
          <div className="absolute top-[10%] left-[5%] w-[20rem] h-[20rem] bg-brand-green/20 rounded-full blur-[80px] opacity-[0.6]" />
          <div className="absolute top-[5%] right-[12%] w-[25rem] h-[25rem] bg-brand-pink/20 rounded-full blur-[90px] opacity-[0.4]" />
          <div className="absolute top-[40%] left-[40%] w-[18rem] h-[18rem] bg-brand-green/20 rounded-full blur-[70px] opacity-[0.5]" />
          <div className="absolute bottom-[10%] right-[8%] w-[28rem] h-[28rem] bg-brand-blue/20 rounded-full blur-[90px] opacity-[0.4]" />
        </div>
        <div className="container mx-auto px-4 relative z-10 text-center">

          <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-brand-blue/10 border border-brand-blue/20 mb-8 hover:bg-brand-blue/10 transition-colors cursor-default">
            <span className="flex h-2.5 w-2.5 rounded-full bg-brand-emerald animate-pulse"></span>
            <span className="text-sm font-medium tracking-wide uppercase">
              {heroContent?.badgeText || "New v2.0 Released"}
            </span>
          </div>

          {heroContent?.title ? (
            <h1
              className="text-4xl sm:text-5xl md:text-7xl font-extrabold mb-6 tracking-tight text-balance max-w-6xl mx-auto leading-[1.1]"
              dangerouslySetInnerHTML={{ __html: heroContent.title }}
            />
          ) : (
            <h1 className="text-4xl sm:text-5xl md:text-7xl font-extrabold mb-6 tracking-tight text-balance max-w-6xl mx-auto leading-[1.1] text-gray-900">
              The Ultimate <span className="bg-gradient-to-r from-brand-blue-light to-brand-blue-dark bg-clip-text text-transparent">AI Support</span><br className="hidden sm:block" />
              Infrastructure for Your SaaS
            </h1>
          )}

          <p className="text-lg md:text-xl text-muted-foreground mb-10 max-w-2xl mx-auto leading-relaxed">
            {heroContent?.description || (
              <>
                Deploy a production-ready AI Chatbot in minutes.
                Designed for high-growth startups and enterprise needs.
                <span className="block mt-2 text-foreground font-medium">No monthly fees. 100% White-label ready.</span>
              </>
            )}
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-16 w-full sm:w-auto">
            <Link href={heroContent?.ctaPrimary?.url || "/register"} className="w-full sm:w-auto">
              <Button
                variant="ghost"
                size="lg"
                className="w-full h-14 px-8 text-lg rounded-xl font-semibold transition-all hover:bg-transparent hover:-translate-y-1 bg-gradient-to-r from-brand-cyan-dark to-brand-blue-dark text-white shadow-brand-glow"
              >
                {heroContent?.ctaPrimary?.text || "Start Free Trial"}
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <Link href={heroContent?.ctaSecondary?.url || "#demo"} className="w-full sm:w-auto">
              <Button
                variant="ghost"
                size="lg"
                className="w-full h-14 px-8 text-lg font-medium rounded-xl bg-white text-brand-blue border-2 border-brand-blue/30 transition-all hover:bg-brand-blue/10 hover:border-brand-blue/70 hover:text-brand-blue"
              >
                {heroContent?.ctaSecondary?.text || "Live Preview"}
                <Eye className="ml-2 h-5 w-5" />
              </Button>
            </Link>
          </div>

          {/* Trust Indicators */}
          {(heroContent?.trustIndicators || []).length > 0 && (
            <div className="flex flex-wrap justify-center gap-x-8 gap-y-4 mb-16">
              {heroContent!.trustIndicators.map((item: any) => (
                <div key={item.id} className="flex items-center gap-2 text-sm text-muted-foreground/80 font-medium">
                  <CheckCircle2 className="h-4 w-4 text-brand-emerald" />
                  {item.text}
                </div>
              ))}
            </div>
          )}

          {/* Dashboard Preview / Code Visual */}
          <div className="relative max-w-6xl mx-auto perspective-1000 group">
            {/* Main Interface Mockup */}
            <div className="relative rounded-xl border border-brand-blue/35 bg-white/70 backdrop-blur-xl shadow-brand-lg transition-all duration-700 ease-out transform group-hover:rotate-x-2 preserve-3d overflow-hidden">
              {/* Browser Header */}
              <div className="h-12 border-b border-brand-blue/10 bg-brand-blue/[0.04] flex items-center px-4 gap-2">
                <div className="flex gap-2">
                  <div className="w-3 h-3 rounded-full bg-brand-orange/80"></div>
                  <div className="w-3 h-3 rounded-full bg-brand-cyan/80"></div>
                  <div className="w-3 h-3 rounded-full bg-brand-emerald/80"></div>
                </div>
                <div className="mx-auto w-1/2 h-6 bg-muted/50 rounded-md flex items-center justify-center text-[10px] text-muted-foreground font-mono">
                  your-saas.com/dashboard
                </div>
              </div>

              {/* Dashboard Content */}
              <div className="p-4 md:p-8 grid grid-cols-12 gap-6 bg-gradient-to-r from-white/80 to-brand-cyan/[0.06]">
                {/* Sidebar Mockup */}
                <div className="hidden md:block col-span-2 space-y-3">
                  <div className="h-8 w-8 bg-gradient-to-br from-brand-blue to-brand-purple rounded-lg mb-6"></div>
                  <div className="h-2 w-16 bg-muted rounded-full"></div>
                  <div className="h-2 w-12 bg-muted rounded-full opacity-50"></div>
                  <div className="h-2 w-14 bg-muted rounded-full opacity-50"></div>
                </div>

                {/* Main Stats Area */}
                <div className="col-span-12 md:col-span-10 grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="bg-card rounded-lg p-4 border border-brand-blue/10 shadow-sm">
                    <div className="text-xs text-muted-foreground mb-1">Total Conversations</div>
                    <div className="text-2xl font-bold">24,592</div>
                    <div className="h-1 w-full bg-brand-blue/10 mt-2 rounded-full overflow-hidden">
                      <div className="h-full w-[70%] bg-brand-blue"></div>
                    </div>
                  </div>
                  <div className="bg-card rounded-lg p-4 border border-brand-emerald/10 shadow-sm">
                    <div className="text-xs text-muted-foreground mb-1">AI Resolution Rate</div>
                    <div className="text-2xl font-bold">94.2%</div>
                    <div className="h-1 w-full bg-brand-emerald/10 mt-2 rounded-full overflow-hidden">
                      <div className="h-full w-[94%] bg-brand-emerald"></div>
                    </div>
                  </div>
                  <div className="bg-card rounded-lg p-4 border border-brand-cyan/10 shadow-sm">
                    <div className="text-xs text-muted-foreground mb-1">Avg Response Time</div>
                    <div className="text-2xl font-bold">1.2s</div>
                    <div className="h-1 w-full bg-brand-cyan/10 mt-2 rounded-full overflow-hidden">
                      <div className="h-full w-[20%] bg-brand-cyan"></div>
                    </div>
                  </div>

                  {/* Graphic Chart Placeholder */}
                  <div className="col-span-12 sm:col-span-3 bg-card rounded-lg p-4 border border-brand-blue/10 shadow-sm h-48 flex items-end justify-between gap-1 mt-2">
                    {[40, 65, 55, 80, 50, 70, 90, 85, 60, 75, 50, 65].map((h, i) => (
                      <div key={i} style={{ height: `${h}%` }} className={`w-full rounded-t-sm transition-colors ${chartBarColors[i % chartBarColors.length]}`}></div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Overlay Badge */}
              <div className="absolute bottom-6 right-6 bg-white/90 backdrop-blur border border-brand-emerald/20 shadow-brand rounded-lg p-3 flex items-center gap-3 animate-float-slow hidden sm:flex">
                <div className="relative">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-brand-green to-brand-emerald flex items-center justify-center text-white font-bold">
                    <Bot size={20} />
                  </div>
                  <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-background rounded-full flex items-center justify-center">
                    <div className="w-2.5 h-2.5 bg-brand-emerald rounded-full border-2 border-background"></div>
                  </div>
                </div>
                <div>
                  <div className="text-sm font-semibold">AI Agent Configured</div>
                  <div className="text-xs text-muted-foreground">Ready to deploy</div>
                </div>
              </div>
            </div>

            {/* Background Glows for visual depth */}
            <div className="absolute -top-[10%] -left-[10%] w-[50%] h-[50%] bg-brand-blue/14 rounded-full blur-[100px] -z-10"></div>
            <div className="absolute -bottom-[10%] -right-[10%] w-[50%] h-[50%] bg-brand-purple/14 rounded-full blur-[100px] -z-10"></div>
          </div>
        </div>
      </section>

      {/* Features + How It Works + Use Cases — 3 side-by-side cards */}
      <section id="features" className="section-zone-violet landing-section">
        <SectionAmbientGlow primary="bg-brand-violet/14" secondary="bg-brand-purple/12" />
        <div className="container mx-auto px-4 relative z-10 w-full">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-start max-w-7xl mx-auto w-full">
            {/* Left — copy + single CTA */}
            <div className="min-w-0 space-y-5 text-left">
              <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full border border-brand-violet/50 bg-brand-violet/5">
                <Sparkles className="h-5 w-5 text-brand-violet" />
                <span className="text-sm font-semibold tracking-wider uppercase text-brand-violet">Why {siteName}</span>
              </div>
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight leading-tight text-gray-900">
                Everything You Need to Automate Support
              </h2>
              <p className="text-lg text-gray-500 leading-relaxed max-w-lg">
                From effortless setup to enterprise-grade reliability, {siteName} gives your team the tools to answer every customer instantly, learn from every conversation, and scale support without scaling headcount.
              </p>
              <Link href="/features" className="inline-block">
                <Button
                  variant="ghost"
                  className="rounded-full h-12 px-7 font-semibold transition-all hover:bg-transparent hover:opacity-95 bg-gradient-to-r from-brand-violet to-brand-violet-dark text-white"
                >
                  View all features
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>

            {/* Right — horizontal overlapping cards */}
            <div className="min-w-0 w-full flex justify-center overflow-x-auto lg:overflow-visible py-2 lg:py-6 pb-1 lg:pb-0 snap-x snap-mandatory lg:snap-none">
              <div className="inline-flex items-start">
                <div className="landing-glass-card h-auto p-6 sm:p-7 flex-shrink-0 w-[79%] sm:w-[56%] lg:w-[50%] min-w-[15.75rem] relative z-10 snap-start mt-4 sm:mt-5 lg:mt-10 lg:-rotate-3 transition-all duration-300 hover:z-40 hover:scale-[1.02] hover:shadow-xl">
                  <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full border border-brand-violet/50 bg-brand-violet/5 mb-4 w-fit">
                    <Sparkles className="h-5 w-5 text-brand-violet" />
                    <span className="text-sm font-semibold tracking-wider uppercase text-brand-violet">Features</span>
                  </div>
                  <h3 className="text-base sm:text-lg font-bold mb-1.5 leading-snug text-gray-900">
                    {featuresContent?.title || "Enterprise-Grade Features"}
                  </h3>
                  <p className="text-xs sm:text-sm text-gray-500 leading-relaxed line-clamp-4">
                    {featuresContent?.description || "Smart routing, knowledge base sync, and conversation analytics in one clean interface your whole team can use from day one."}
                  </p>
                </div>

                {howItWorksContent?.enabled !== false && (
                  <div id="how-it-works" className="landing-glass-card h-auto p-6 sm:p-7 flex-shrink-0 w-[79%] sm:w-[56%] lg:w-[50%] min-w-[15.75rem] relative z-20 -ml-[44%] sm:-ml-[32%] lg:-ml-[28%] snap-start lg:-rotate-1 lg:-mt-8 sm:-mt-6 lg:-mt-12 transition-all duration-300 hover:z-40 hover:scale-[1.02] hover:shadow-xl scroll-mt-24">
                    <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full border border-brand-violet/50 bg-brand-violet/5 mb-4 w-fit">
                      <Zap className="h-5 w-5 text-brand-violet" />
                      <span className="text-sm font-semibold tracking-wider uppercase text-brand-violet">How It Works</span>
                    </div>
                    <h3 className="text-base sm:text-lg font-bold mb-1.5 leading-snug text-gray-900">
                      {howItWorksContent?.title || "Get Started in 3 Simple Steps"}
                    </h3>
                    <p className="text-xs sm:text-sm text-gray-500 leading-relaxed line-clamp-4">
                      {howItWorksContent?.description || "Connect your content, customize the widget, and go live in minutes with a setup flow built for non-technical teams — no coding required."}
                    </p>
                  </div>
                )}

                {useCasesContent?.enabled !== false && (
                  <div id="use-cases" className="landing-glass-card h-auto p-6 sm:p-7 flex-shrink-0 w-[79%] sm:w-[56%] lg:w-[50%] min-w-[15.75rem] relative z-30 -ml-[50%] sm:-ml-[38%] lg:-ml-[34%] lg:-translate-x-5 snap-start lg:rotate-2 mt-5 sm:mt-6 lg:mt-24 transition-all duration-300 hover:z-40 hover:scale-[1.02] hover:shadow-xl scroll-mt-24">
                    <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full border border-brand-violet/50 bg-brand-violet/5 mb-4 w-fit">
                      <Globe className="h-5 w-5 text-brand-violet" />
                      <span className="text-sm font-semibold tracking-wider uppercase text-brand-violet">Use Cases</span>
                    </div>
                    <h3 className="text-base sm:text-lg font-bold mb-1.5 leading-snug text-gray-900">
                      {useCasesContent?.title || "Perfect for Every Industry"}
                    </h3>
                    <p className="text-xs sm:text-sm text-gray-500 leading-relaxed line-clamp-4">
                      {useCasesContent?.description || "Tailored AI support for e-commerce, SaaS, healthcare, education, and more, with replies shaped to your products, policies, and customers."}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Demo — illustration left, text right */}
      <section id="demo" className="section-zone-green landing-section">
        <SectionAmbientGlow primary="bg-brand-emerald/10" secondary="bg-brand-teal/10" />
        <div className="container mx-auto px-4 relative z-10 w-full">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-start max-w-7xl mx-auto w-full">
            <div
              className={`min-w-0 relative order-2 lg:order-1 rounded-2xl border border-brand-green/45 bg-white p-6 shadow-brand-lg cursor-pointer transition-transform hover:scale-[1.01] ${isVisible["demo"] ? "opacity-100" : "opacity-100"}`}
              onClick={() => { window.location.href = "/register"; }}
            >
              <div className="flex items-center gap-3 mb-5 pb-4 border-b border-gray-100">
                <div className="w-11 h-11 rounded-full bg-gradient-to-br from-brand-green to-brand-teal p-2.5">
                  <Bot className="w-full h-full text-white" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm text-gray-900">AI Chatbot Assistant</h3>
                  <p className="text-xs text-gray-500 flex items-center gap-1.5">
                    <span className="w-2 h-2 bg-brand-emerald rounded-full animate-pulse" />
                    Online and ready
                  </p>
                </div>
              </div>
              <div className="space-y-3 min-h-[260px]">
                {showChatDemo && (
                  <>
                    <div className="flex items-start gap-2 animate-message-bubble">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-green to-brand-teal p-1.5 shrink-0">
                        <Bot className="w-full h-full text-white" />
                      </div>
                      <div className="bg-gray-50 rounded-2xl rounded-tl-sm px-4 py-3 text-sm text-gray-700 border border-brand-teal/20">
                        Hi! How can I help you today?
                      </div>
                    </div>
                    <div className="flex justify-end animate-message-bubble" style={{ animationDelay: "0.4s" }}>
                      <div className="bg-brand-teal rounded-2xl rounded-tr-sm px-4 py-3 text-sm text-white max-w-[85%]">
                        My chat widget isn&apos;t showing on our website.
                      </div>
                    </div>
                    <div className="flex items-start gap-2 animate-message-bubble" style={{ animationDelay: "0.8s" }}>
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-green to-brand-teal p-1.5 shrink-0">
                        <Bot className="w-full h-full text-white" />
                      </div>
                      <div className="bg-gray-50 rounded-2xl rounded-tl-sm px-4 py-3 text-sm text-gray-700 border border-brand-teal/20">
                        Sorry about that. Please check that the embed code is on your site and your API key is still active. That usually fixes it.
                      </div>
                    </div>
                  </>
                )}
              </div>
              <div className="mt-4 flex items-center gap-2 pt-4 border-t border-gray-100">
                <div className="flex-1 h-10 rounded-full border border-brand-teal/50 bg-gray-50 px-4 text-sm text-gray-400 flex items-center">
                  Type your message...
                </div>
                <div className="w-10 h-10 rounded-full bg-brand-teal flex items-center justify-center">
                  <Send className="h-4 w-4 text-white" />
                </div>
              </div>
            </div>
            <div className="min-w-0 order-1 lg:order-2 space-y-5 text-left lg:pl-4">
              <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full border border-brand-emerald/50 bg-brand-emerald/5">
                <Play className="h-5 w-5 text-brand-teal" />
                <span className="text-sm font-semibold tracking-wider uppercase text-brand-teal">Product Demo</span>
              </div>
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight leading-tight text-gray-900">
                See AI Support in Action
              </h2>
              <p className="text-lg text-gray-500 max-w-lg leading-relaxed">
                Preview how our AI assistant handles real customer conversations — interpreting intent, answering product questions, and guiding visitors to the right next step with speed and consistency. Interact with the demo to experience what automated support looks like on your website.
              </p>
              <Link href="/register" className="inline-block">
                <Button
                  variant="ghost"
                  className="rounded-full h-12 px-7 font-semibold transition-all hover:bg-transparent hover:opacity-95 bg-gradient-to-r from-brand-green to-brand-teal text-white"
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
                <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight leading-tight text-gray-900">
                  {statsContent?.title || "Trusted at Scale"}
                </h2>
                <p className="text-lg text-gray-500 max-w-lg leading-relaxed">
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
                <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight leading-tight text-gray-900">
                  {testimonialsContent?.title || "Loved by Businesses"}
                </h2>
                <p className="text-lg text-gray-500 max-w-lg leading-relaxed">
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

      {/* Trust CTA — text left, illustration right */}
      <section id="stats-section" className="section-zone-trust landing-section">
        <SectionAmbientGlow primary="bg-brand-pink/10" secondary="bg-brand-violet/10" />
        <div className="container mx-auto px-4 relative z-10 w-full">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-start max-w-7xl mx-auto w-full">
            <div className="min-w-0 space-y-5 text-left">
              <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full border border-brand-pink/50 bg-brand-pink/5">
                <Heart className="h-5 w-5 text-brand-pink" />
                <span className="text-sm font-semibold tracking-wider uppercase text-brand-pink">Trust</span>
              </div>
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight leading-tight text-gray-900">
                Thousands of Businesses Trust Us
              </h2>
              <p className="text-lg text-gray-500 max-w-lg leading-relaxed">
                Thousands of businesses are transforming their customer support with {siteName} — cutting response times, resolving more conversations automatically, and giving their teams room to focus on what actually needs a human touch. Try it free today and see the difference within minutes.
              </p>
              <div className="flex flex-col sm:flex-row gap-3">
                <Link href="/register" className="inline-block">
                  <Button
                    variant="ghost"
                    className="rounded-full h-12 px-7 font-semibold transition-all hover:bg-transparent hover:opacity-95 bg-gradient-to-r from-brand-pink to-brand-pink-dark text-white"
                  >
                    Get Started Free
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
                <Link href="#demo" className="inline-block">
                  <Button
                    variant="ghost"
                    className="rounded-full h-12 px-7 font-semibold bg-white text-brand-pink-dark/85 border-2 border-brand-pink/30 transition-all hover:bg-brand-pink/10 hover:border-brand-pink/70 hover:text-brand-pink-dark/85"
                  >
                    Watch Demo
                    <Play className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </div>
            <div className="min-w-0 rounded-2xl border border-brand-pink/45 bg-white p-6 shadow-brand-lg">
              <div className="font-semibold text-sm text-gray-900 mb-5">Platform Metrics</div>
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-xl border border-gray-100 bg-gray-50/80 p-4 text-center">
                  <div className="text-2xl font-bold text-brand-pink">{stats.users > 0 ? `${(stats.users / 1000).toFixed(0)}K+` : "0K+"}</div>
                  <div className="text-xs text-gray-500 mt-1">Active Users</div>
                </div>
                <div className="rounded-xl border border-gray-100 bg-gray-50/80 p-4 text-center">
                  <div className="text-2xl font-bold text-brand-violet">{stats.chats > 0 ? `${(stats.chats / 1000000).toFixed(1)}M+` : "0M+"}</div>
                  <div className="text-xs text-gray-500 mt-1">Chats</div>
                </div>
                <div className="rounded-xl border border-gray-100 bg-gray-50/80 p-4 text-center">
                  <div className="text-2xl font-bold text-brand-pink">{stats.satisfaction}%</div>
                  <div className="text-xs text-gray-500 mt-1">Satisfaction</div>
                </div>
                <div className="rounded-xl border border-gray-100 bg-gray-50/80 p-4 text-center">
                  <div className="text-2xl font-bold text-brand-violet">{stats.responseTime > 0 ? `${stats.responseTime.toFixed(1)}s` : "0.8s"}</div>
                  <div className="text-xs text-gray-500 mt-1">Avg. Response</div>
                </div>
                <div className="col-span-2 rounded-xl border border-gray-100 bg-gray-50/80 p-4 text-center">
                  <div className="text-2xl font-bold text-brand-pink">
                    {stats.teamsConnected > 0 ? `${(stats.teamsConnected / 1000).toFixed(1)}K+` : "3.5K+"}
                  </div>
                  <div className="text-xs text-gray-500 mt-1">Teams Connected Worldwide</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Contact — illustration left, text right */}
      {contactContent?.enabled !== false && (
        <section id="contact" className="section-zone-green landing-section">
          <SectionAmbientGlow primary="bg-brand-teal/10" secondary="bg-brand-emerald/10" />
          <div className="container mx-auto px-4 relative z-10 w-full">
            <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-start max-w-7xl mx-auto w-full">
              <div className="min-w-0 relative order-2 lg:order-1">
                <div className="rounded-2xl border border-brand-teal/30 bg-gradient-to-br from-white via-white to-brand-emerald/[0.06] p-6 sm:p-8 shadow-brand-lg overflow-hidden relative">
                  <div className="absolute -top-16 -right-16 w-40 h-40 bg-brand-teal/10 rounded-full blur-3xl pointer-events-none" aria-hidden="true" />
                  <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-brand-emerald/10 rounded-full blur-2xl pointer-events-none" aria-hidden="true" />

                  <div className="relative">
                    <div className="flex items-center gap-3 mb-6 pb-5 border-b border-brand-teal/10">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-brand-teal to-brand-emerald flex items-center justify-center shadow-md shrink-0">
                        <MessageCircle className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <div className="font-semibold text-gray-900">Contact Support</div>
                        <p className="text-sm text-brand-teal flex items-center gap-1.5 mt-0.5">
                          <span className="w-2 h-2 bg-brand-emerald rounded-full animate-pulse" />
                          <span className="leading-snug">
                            We typically reply within <span className="font-semibold text-brand-emerald-dark">24 hours</span> on business days.
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <a
                        href={`mailto:${contactContent?.email || "support@chatflow.ai"}`}
                        className="group flex items-center gap-3 rounded-xl border border-brand-teal/20 bg-white/90 p-4 transition-all hover:border-brand-teal/45 hover:shadow-sm"
                      >
                        <div className="w-11 h-11 rounded-lg bg-brand-teal/10 flex items-center justify-center shrink-0 group-hover:bg-brand-teal/15 transition-colors">
                          <Mail className="w-5 h-5 text-brand-teal" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">Email</div>
                          <div className="text-sm font-semibold text-gray-900 truncate group-hover:text-brand-teal transition-colors">
                            {contactContent?.email || "support@chatflow.ai"}
                          </div>
                        </div>
                        <ArrowRight className="h-4 w-4 text-gray-300 group-hover:text-brand-teal shrink-0 transition-colors" />
                      </a>

                      {contactContent?.socialLink && (
                        <button
                          type="button"
                          onClick={() => window.open(contactContent.socialLink, "_blank")}
                          className="group w-full flex items-center gap-3 rounded-xl border border-brand-purple/15 bg-white/90 p-4 text-left transition-all hover:border-brand-purple/35 hover:shadow-sm"
                        >
                          <div className="w-11 h-11 rounded-lg bg-brand-purple/10 flex items-center justify-center shrink-0 group-hover:bg-brand-purple/15 transition-colors">
                            <Globe className="w-5 h-5 text-brand-purple" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                              {contactContent.socialLabel || "Social"}
                            </div>
                            <div className="text-sm font-semibold text-gray-900 truncate group-hover:text-brand-purple transition-colors">
                              {contactContent.socialLink.replace(/^https?:\/\//, "")}
                            </div>
                          </div>
                          <ArrowRight className="h-4 w-4 text-gray-300 group-hover:text-brand-purple shrink-0 transition-colors" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
              <div className="min-w-0 order-1 lg:order-2 space-y-5 text-left">
                {contactContent?.tagline && (
                  <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full border border-brand-teal/25 bg-brand-teal/5">
                    <MessageCircle className="h-5 w-5 text-brand-teal" />
                    <span className="text-sm font-semibold tracking-wider uppercase text-brand-teal">{contactContent.tagline}</span>
                  </div>
                )}
                <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight leading-tight text-gray-900">
                  {contactContent?.title || "Still have questions?"}
                </h2>
                <p className="text-lg text-gray-500 max-w-lg leading-relaxed">
                  {contactContent?.description || "Have a question about pricing, integrations, or getting set up? Our team is on hand to help you find the right fit for your business — reach out and we'll get back to you within a day."}
                </p>
                <div className="flex flex-col sm:flex-row gap-3">
                  <Button
                    variant="ghost"
                    className="rounded-full h-12 px-7 font-semibold transition-all hover:bg-transparent hover:opacity-95 bg-gradient-to-r from-brand-green to-brand-teal text-white"
                    onClick={() => window.location.href = `mailto:${contactContent?.email || "support@chatflow.ai"}`}
                  >
                    <Mail className="mr-2 h-4 w-4" />
                    Email Support
                  </Button>
                  {contactContent?.socialLink && (
                    <Button
                      variant="ghost"
                      className="rounded-full h-12 px-7 font-semibold bg-white text-gray-900 border-2 border-gray-200 transition-all hover:bg-gray-50"
                      onClick={() => window.open(contactContent.socialLink, "_blank")}
                    >
                      <Globe className="mr-2 h-4 w-4" />
                      {contactContent.socialLabel || "Follow Updates"}
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      <Footer />
    </div>
  );
}