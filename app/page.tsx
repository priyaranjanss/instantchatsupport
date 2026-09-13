"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Sparkles,
  Users,
  BarChart3,
  Zap,
  Shield,
  ArrowRight,
  CheckCircle2,
  Star,
  Bot,
  Send,
  Play,
  TrendingUp,
  Globe,
  Heart,
  MousePointerClick,
  Rocket,
  Code,
  Brain,
  Clock,
  Lock,
  Palette,
  BarChart,
  Settings,
  MessageCircle,
  FileText,
  Bell,
  Search,
  Filter,
  Download,
  Upload,
  Eye,
  Target,
  Award,
  ThumbsUp,
  ChevronRight,
  Layers,
  Cpu,
  Database,
  Cloud,
  Smartphone,
  Monitor,
  Tablet,
  ShoppingCart,
  GraduationCap,
  Stethoscope,
  CreditCard,
  Building2,
  Lightbulb,
  Infinity,
  CheckCircle,
  XCircle,
  AlertCircle,
  Info,
  Code2,
  Wifi,
  Server,
  Activity,
  TrendingDown,
  ArrowUp,
  ArrowDown,
  Star as StarIcon,
  Sparkles as SparklesIcon,
  UserPlus,
  Mail,
} from "lucide-react";
import { useEffect, useState, useRef } from "react";
import { siteConfig } from "@/lib/site-settings";
import PublicHeader from "@/components/public-header";
import Footer from "@/components/footer";
import SectionAmbientGlow from "@/components/section-ambient-glow";
import PricingPlans from "@/components/pricing-plans";
import FaqSection from "@/components/faq-section";
import LandingFeaturesSection from "@/components/landing-features-section";
import { useRedirectIfAuthenticated } from "@/hooks/use-redirect-if-authenticated";
import { stripHtml } from "@/lib/safe-html";

export default function HomePage() {
  useRedirectIfAuthenticated();
  const [showChatDemo, setShowChatDemo] = useState(false);
  const [isVisible, setIsVisible] = useState<{ [key: string]: boolean }>({});
  const [stats, setStats] = useState({
    users: 0,
    chats: 0,
    satisfaction: 0,
    responseTime: 0,
    teamsConnected: 0,
  });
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

    const sections = document.querySelectorAll(
      "section[id], .animate-on-scroll"
    );
    sections.forEach((section) => {
      if (!section.id)
        section.id = `section-${Math.random().toString(36).substr(2, 9)}`;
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
        if (
          (increment > 0 && current >= end) ||
          (increment < 0 && current <= end)
        ) {
          current = end;
          clearInterval(timer);
        }
        setter(
          decimals > 0 ? Number(current.toFixed(decimals)) : Math.round(current)
        );
      }, stepDuration);
    };

    if (isVisible["stats-section"]) {
      animateCounter(0, 10000, (val) =>
        setStats((prev) => ({ ...prev, users: val }))
      );
      animateCounter(0, 1000000, (val) =>
        setStats((prev) => ({ ...prev, chats: val }))
      );
      animateCounter(0, 99, (val) =>
        setStats((prev) => ({ ...prev, satisfaction: val }))
      );
      animateCounter(
        0,
        0.8,
        (val) => setStats((prev) => ({ ...prev, responseTime: val })),
        1
      );
      animateCounter(0, 3500, (val) =>
        setStats((prev) => ({ ...prev, teamsConnected: val }))
      );
    }
  }, [isVisible["stats-section"]]);

  const siteName = siteConfig.siteName;

  const homepageContent = siteConfig.homepageContent as any;
  const heroContent = homepageContent?.hero;
  const featuresContent = homepageContent?.features;
  const statsContent = homepageContent?.stats;
  const testimonialsContent = homepageContent?.testimonials;
  const contactContent = homepageContent?.contact;

  return (
    <div className="min-h-screen bg-white relative overflow-x-clip pb-0">
      <PublicHeader />

      {/* Hero — deep indigo, same hue family as primary */}
      <section
        id="hero"
        className="relative bg-surface-deep text-white py-16 lg:py-24 overflow-hidden"
      >
        {/* Subtle Wave SVG Background Lines */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none opacity-20"
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 1440 600"
          preserveAspectRatio="none"
        >
          <path
            fill="none"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="1.5"
            d="M0,150 C320,300 420,0 720,150 C1020,300 1120,50 1440,200 M0,250 C360,400 480,100 800,250 C1120,400 1200,150 1440,300 M0,350 C400,500 520,200 880,350 C1200,500 1280,250 1440,400"
          />
        </svg>

        <div className="container mx-auto px-4 lg:px-8 relative z-10 max-w-7xl">
          <div className="grid lg:grid-cols-2 gap-10 lg:gap-14 items-center">
            {/* Left Copy Column */}
            <div className="flex flex-col items-start text-left space-y-5">
              <div className="on-navy-glass-soft inline-flex items-center gap-2 px-3 py-1 rounded-md">
                <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
                <span className="text-xs font-semibold uppercase tracking-wider text-white/80">
                  {heroContent?.badgeText || "New v2.0 Released"}
                </span>
              </div>

              {heroContent?.title ? (
                <h1 className="text-3xl font-bold tracking-tight leading-tight text-white">
                  {stripHtml(heroContent.title)}
                </h1>
              ) : (
                <h1 className="text-3xl font-bold tracking-tight leading-tight text-white">
                  Get More Done with<br />
                  <span className="text-primary-yellow">INSTANT CHAT SUPPORT</span>
                </h1>
              )}

              <p className="text-sm text-white/75 max-w-lg leading-relaxed">
                {heroContent?.description || (
                  <>
                    Deploy a production-ready AI Chatbot in minutes. Designed
                    for high-growth startups and enterprise needs.
                    <span className="block mt-1 font-medium text-white">
                      No monthly fees. 100% White-label ready.
                    </span>
                  </>
                )}
              </p>

              <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto pt-2">
                <Link
                  href={heroContent?.ctaPrimary?.url || "/register"}
                  className="w-full sm:w-auto"
                >
                  <Button
                    size="default"
                    className="w-full sm:w-auto h-11 px-6 text-sm font-semibold rounded-sm bg-primary text-primary-foreground hover:bg-[#2D4FD6] shadow-sm group transition-all"
                  >
                    {heroContent?.ctaPrimary?.text || "Try Whitespace free"}
                    <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </Link>
                <Link href="/login" className="w-full sm:w-auto">
                  <Button
                    variant="ghost"
                    size="default"
                    className="on-navy-glass-soft w-full sm:w-auto h-11 px-6 text-sm font-semibold rounded-sm text-white hover:bg-white/10"
                  >
                    Sign In
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </div>

              {(heroContent?.trustIndicators || []).length > 0 && (
                <div className="flex flex-wrap gap-x-5 gap-y-2 pt-3">
                  {heroContent!.trustIndicators.map((item: any) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-2 text-xs text-white/70 font-medium"
                    >
                      <CheckCircle2 className="h-4 w-4 text-white/80" />
                      {item.text}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Right SaaS Dashboard Illustration Vector */}
            <div className="relative w-full max-w-xl mx-auto lg:max-w-none">
              <div className="on-navy-glass rounded-xl p-5 relative overflow-hidden">
                <div className="flex items-center justify-between border-b border-white/15 pb-3 mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-sm bg-primary flex items-center justify-center text-primary-foreground">
                      <Bot className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-sm text-white">
                        AI Workstation
                      </h3>
                      <p className="text-xs text-white/65">
                        Automation Engine Active
                      </p>
                    </div>
                  </div>
                  <span className="on-navy-glass-soft px-2.5 py-0.5 rounded-full text-xs font-semibold text-white">
                    Live
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2.5 mb-5">
                  <div className="on-navy-glass-soft rounded-sm p-2.5 text-center">
                    <p className="text-xs text-white/60">Total Chats</p>
                    <p className="text-base font-bold text-white mt-0.5">24.5k</p>
                  </div>
                  <div className="on-navy-glass-soft rounded-sm p-2.5 text-center">
                    <p className="text-xs text-white/60">Accuracy</p>
                    <p className="text-base font-bold text-white mt-0.5">99.4%</p>
                  </div>
                  <div className="on-navy-glass-soft rounded-sm p-2.5 text-center">
                    <p className="text-xs text-white/60">Avg Time</p>
                    <p className="text-base font-bold text-white mt-0.5">0.8s</p>
                  </div>
                </div>

                {/* Dashboard Chart Illustration */}
                <div className="on-navy-glass-soft rounded-sm p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs text-white/60 mb-1">
                    <span>Performance Analytics</span>
                    <span className="text-white font-medium">+34% this week</span>
                  </div>
                  <div className="flex items-end gap-2 h-20 pt-2">
                    {[45, 60, 35, 80, 65, 95, 75, 90].map((h, idx) => (
                      <div
                        key={idx}
                        className="flex-1 bg-primary rounded-t transition-all hover:opacity-90"
                        style={{ height: `${h}%` }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Project Management / Feature Showcase Layout */}
      <section id="demo" className="pt-16 pb-8 lg:pt-24 lg:pb-12 bg-white border-b border-gray-100">
        <div className="container mx-auto px-4 lg:px-8 max-w-7xl">
          <div className="grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
            {/* Left Copy */}
            <div className="space-y-5 text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-blue-50 border border-blue-100 text-primary text-xs font-semibold uppercase tracking-wider">
                <Play className="h-3.5 w-3.5" />
                <span>Product Demo</span>
              </div>
              <h2 className="text-2xl font-bold tracking-tight text-gray-900">
                Project Management &amp; AI Support
              </h2>
              <p className="text-sm text-gray-600 leading-relaxed max-w-lg">
                Images, videos, docs and customer queries are handled seamlessly. Create automated flows, answer user questions in real-time, and save every detail with smart context tracking.
              </p>
              <div>
                <Link href="/register">
                  <Button
                    size="default"
                    className="h-10 px-6 font-semibold bg-primary text-primary-foreground hover:bg-[#2D4FD6] rounded-sm shadow-sm group"
                  >
                    Get Started
                    <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </Link>
              </div>
            </div>

            {/* Right Chatbot Interactive Mockup */}
            <div className="rounded-xl border border-gray-200/80 bg-gray-50 p-5 card-floating relative">
              <div className="flex items-center gap-3 border-b border-gray-200 pb-3 mb-3">
                <div className="w-7 h-7 rounded-md bg-primary text-primary-foreground flex items-center justify-center font-bold text-xs">
                  AI
                </div>
                <div>
                  <h4 className="text-xs font-bold text-gray-900">
                    Live Chat Assistant
                  </h4>
                  <p className="text-xs text-gray-500">Connected</p>
                </div>
              </div>

              <div className="space-y-3 min-h-[180px] bg-white p-3.5 rounded-sm border border-gray-100">
                <div className="flex gap-2">
                  <div className="w-6 h-6 rounded-md bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center shrink-0">
                    AI
                  </div>
                  <div className="bg-gray-100 p-2.5 rounded-sm text-xs text-gray-800 max-w-[80%]">
                    Hello! How can I assist you with your project today?
                  </div>
                </div>
                <div className="flex gap-2 justify-end">
                  <div className="bg-primary text-primary-foreground p-2.5 rounded-sm text-xs max-w-[80%]">
                    Can you explain how the AI integration works?
                  </div>
                  <div className="w-6 h-6 rounded-md bg-slate-900 text-white text-xs font-bold flex items-center justify-center shrink-0">
                    U
                  </div>
                </div>
              </div>

              <div className="mt-3 flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value="Type a query..."
                  className="flex-1 text-xs border border-gray-200 rounded-md px-3 py-2 bg-white text-gray-400"
                />
                <Button size="sm" className="bg-primary text-primary-foreground hover:bg-[#2D4FD6] px-3 rounded-sm">
                  <Send className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Work Together / Collaboration */}
      <section className="pt-8 pb-16 lg:pt-12 lg:pb-24 bg-white border-b border-gray-100">
        <div className="container mx-auto px-4 lg:px-8 max-w-7xl">
          <div className="grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
            {/* Left Concentric Orbit Network Vector Visual */}
            <div className="relative w-full max-w-md aspect-square flex items-center justify-center mx-auto">
              <div className="absolute w-[80%] h-[80%] rounded-full border-2 border-dashed border-primary/30 animate-rotate-slow" />
              <div className="absolute w-[55%] h-[55%] rounded-full border-2 border-dashed border-primary/40" />

              {/* Center Logo Node */}
              <div className="relative z-10 w-16 h-16 rounded-2xl bg-white shadow-lg border border-primary/30 flex items-center justify-center p-3">
                <MessageCircle className="w-8 h-8 text-primary fill-primary/10" />
              </div>

              {/* Satellite Node Avatars */}
              <div className="absolute top-[8%] left-[50%] -translate-x-1/2 w-9 h-9 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center shadow-md border-2 border-white">
                AI
              </div>
              <div className="absolute bottom-[12%] right-[12%] w-9 h-9 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center shadow-md border-2 border-white">
                JS
              </div>
              <div className="absolute top-[35%] left-[6%] w-9 h-9 rounded-full bg-slate-800 text-white text-xs font-bold flex items-center justify-center shadow-md border-2 border-white">
                AK
              </div>
              <div className="absolute bottom-[20%] left-[12%] w-9 h-9 rounded-full bg-blue-100 text-primary text-xs font-bold flex items-center justify-center shadow-md border-2 border-white">
                MK
              </div>
            </div>

            {/* Right Copy */}
            <div className="space-y-5 text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-blue-50 border border-blue-100 text-primary text-xs font-semibold uppercase tracking-wider">
                <Users className="h-3.5 w-3.5" />
                <span>Collaboration</span>
              </div>
              <h2 className="text-2xl font-bold tracking-tight text-gray-900">
                Work together
              </h2>
              <p className="text-sm text-gray-600 leading-relaxed max-w-lg">
                Share notes, tickets, and knowledge bases with your team in real-time. Publish instantly, collaborate seamlessly, and deliver superior support to every customer.
              </p>
              <div>
                <Link href="/register">
                  <Button
                    size="default"
                    className="h-10 px-6 font-semibold bg-primary text-primary-foreground hover:bg-[#2D4FD6] rounded-sm shadow-sm group"
                  >
                    Try it now
                    <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <LandingFeaturesSection enabled={featuresContent?.enabled !== false} />

      {/* Stats Section */}
      {statsContent?.enabled && statsContent?.items?.length > 0 && (
        <section className="py-16 lg:py-24 bg-slate-50 border-y border-gray-200">
          <div className="container mx-auto px-4 lg:px-8 max-w-7xl">
            <div className="text-center max-w-3xl mx-auto mb-10">
              <h2 className="text-2xl font-bold tracking-tight text-gray-900">
                {statsContent?.title || "Trusted at Scale"}
              </h2>
              <p className="text-xs text-gray-600 mt-1.5">
                {statsContent.description ||
                  "Real numbers from real businesses running their support on autopilot."}
              </p>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
              {statsContent.items.map((stat: any, i: number) => (
                <div
                  key={i}
                  className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm text-center"
                >
                  <p className="text-2xl font-bold text-primary">
                    {stat.value}
                    {stat.suffix}
                  </p>
                  <p className="text-xs font-semibold text-gray-600 mt-1">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Testimonials */}
      {testimonialsContent?.enabled && testimonialsContent?.items?.length > 0 && (
        <section className="py-16 lg:py-24 bg-white">
          <div className="container mx-auto px-4 lg:px-8 max-w-7xl">
            <div className="text-center max-w-3xl mx-auto mb-12">
              <h2 className="text-2xl font-bold tracking-tight text-gray-900">
                {testimonialsContent?.title || "Loved by Businesses"}
              </h2>
              <p className="text-xs text-gray-600 mt-1.5">
                {testimonialsContent.description ||
                  "See what our customers have to say about their experience."}
              </p>
            </div>
            <div className="grid md:grid-cols-3 gap-5">
              {testimonialsContent.items.slice(0, 3).map((item: any, i: number) => (
                <div
                  key={i}
                  className="bg-gray-50 border border-gray-200 rounded-xl p-5 shadow-sm flex flex-col justify-between"
                >
                  <p className="text-xs text-gray-700 italic mb-5 leading-relaxed">
                    &ldquo;{item.content}&rdquo;
                  </p>
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-primary text-primary-foreground font-bold text-xs flex items-center justify-center">
                      {item.name.charAt(0)}
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-gray-900">
                        {item.name}
                      </h4>
                      <p className="text-xs text-gray-500">{item.role}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Pricing Plans */}
      <PricingPlans />

      {/* Trust Stats Grid */}
      <section
        id="stats-section"
        className="py-16 lg:py-24 bg-surface-deep text-white"
      >
        <div className="container mx-auto px-4 lg:px-8 max-w-7xl">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <h2 className="text-2xl font-bold tracking-tight text-white">
              Thousands of Businesses Trust Us
            </h2>
            <p className="text-sm text-white/65 mt-1.5">
              High uptime, instant responses, and reliable global scale.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 max-w-5xl mx-auto">
            <div className="on-navy-glass p-5 rounded-xl">
              <p className="text-2xl font-bold text-primary-yellow">
                {stats.teamsConnected > 0
                  ? `${(stats.teamsConnected / 1000).toFixed(1)}K+`
                  : "3.5K+"}
              </p>
              <p className="text-xs text-white/70 mt-1 font-semibold">
                Teams Connected Worldwide
              </p>
            </div>
            <div className="on-navy-glass p-5 rounded-xl">
              <p className="text-2xl font-bold text-primary-yellow">
                {stats.chats > 0
                  ? `${(stats.chats / 1000000).toFixed(1)}M+`
                  : "1.0M+"}
              </p>
              <p className="text-xs text-white/70 mt-1 font-semibold">
                Conversations Handled
              </p>
            </div>
            <div className="on-navy-glass p-5 rounded-xl">
              <p className="text-2xl font-bold text-primary-yellow">
                {stats.satisfaction > 0 ? `${stats.satisfaction}%` : "99%"}
              </p>
              <p className="text-xs text-white/70 mt-1 font-semibold">
                Customer Satisfaction
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <FaqSection email={contactContent?.email} />

      {/* Footer */}
      <Footer />
    </div>
  );
}
