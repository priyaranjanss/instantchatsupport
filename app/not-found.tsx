"use client";

import Link from "next/link";
import {
  Bot,
  Home,
  MessageSquare,
  Sparkles,
  Search,
  LayoutGrid,
  Zap,
  BookOpen,
  ShieldCheck,
  BarChart3,
  Ticket,
  Star,
  Settings2,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";

// 12 icons spread across 3 rows × 4 columns, sizes randomly between h-7 and h-48
const decorativeIcons = [
  { icon: Sparkles,      top: "4%",  left: "18%",  color: "text-brand-violet/5", size: "h-48 w-48" },
  { icon: Settings2,     top: "9%",  left: "72%",  color: "text-brand-purple/20", size: "h-12 w-12"   },
  { icon: BarChart3,     top: "14%", right: "8%",  color: "text-brand-cyan/20",   size: "h-20 w-20" },
  { icon: BookOpen,      top: "22%", left: "4%",   color: "text-brand-blue/15",   size: "h-11 w-11" },
  { icon: ShieldCheck,   top: "45%", right: "25%",  color: "text-brand-teal/5",   size: "h-32 w-32" },
  { icon: MessageSquare, top: "68%", right: "4%",  color: "text-brand-blue/10",   size: "h-32 w-32" },
  { icon: Zap,           top: "58%", left: "12%",  color: "text-brand-orange/20", size: "h-14 w-14" },
  { icon: Star,          top: "52%", left: "28%",  color: "text-brand-pink/15",   size: "h-16 w-16" },
  { icon: Search,        top: "91%", left: "30%",  color: "text-brand-teal/25",   size: "h-10 w-10" },
];

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-4 overflow-hidden relative">

      {/* Ambient blobs + background decorative icons */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-80 h-80 bg-brand-blue/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-brand-violet/5 rounded-full blur-3xl" />

        {decorativeIcons.map(({ icon: Icon, top, left, right, color, size }, i) => (
          <div key={i} className="absolute" style={{ top, left, right }}>
            <Icon className={`${size} ${color}`} />
          </div>
        ))}
      </div>

      {/* Main content */}
      <div className="relative z-10 text-center max-w-lg">

        {/* 404 */}
        <div className="flex items-center justify-center gap-2 mb-6 select-none">
          <span
            className="text-[8rem] sm:text-[10rem] font-black leading-none tracking-tighter"
            style={{ WebkitTextStroke: "3px", WebkitTextStrokeColor: "#EC4899", color: "transparent" }}
          >
            4
          </span>

          {/* Bot in circle — replaces the zero */}
          <div className="relative w-28 h-28 sm:w-36 sm:h-36 rounded-full border-[3px] border-brand-pink bg-transparent flex items-center justify-center">
            <div className="absolute top-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-brand-pink" />
            <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-brand-pink" />
            <div className="absolute left-1.5 top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-brand-pink" />
            <div className="absolute right-1.5 top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-brand-pink" />
            <Bot className="h-12 w-12 sm:h-16 sm:w-16 text-brand-pink" />
          </div>

          <span
            className="text-[8rem] sm:text-[10rem] font-black leading-none tracking-tighter"
            style={{ WebkitTextStroke: "3px", WebkitTextStrokeColor: "#EC4899", color: "transparent" }}
          >
            4
          </span>
        </div>

        {/* Badge */}
        <div className="mb-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-full border-2 border-brand-pink/40 bg-transparent">
          <AlertTriangle className="h-3.5 w-3.5 text-brand-pink" />
          <span className="text-xs font-semibold tracking-wider uppercase text-brand-pink">Oops! Page Not Found</span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 mb-3">
          Looks like this page wandered off
        </h1>
        <p className="text-gray-500 leading-relaxed mb-8 text-sm sm:text-base">
          The page you are looking for does not exist or may have been moved.
          Head back to the homepage or dashboard and pick up where you left off.
        </p>

        {/* CTAs */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link href="/">
            <Button className="rounded-full h-11 px-6 font-semibold bg-gradient-to-r from-brand-cyan-dark to-brand-blue text-white hover:opacity-90 transition-opacity shadow-[0_0_16px_3px_rgba(59,130,246,0.2)]">
              <Home className="mr-2 h-4 w-4" />
              Go to Homepage
            </Button>
          </Link>
          <Link href="/dashboard">
            <Button
              variant="ghost"
              className="rounded-full h-11 px-6 font-semibold bg-white text-brand-blue border-2 border-brand-blue/25 hover:bg-brand-blue/8 hover:border-brand-blue/60 transition-all"
            >
              <LayoutGrid className="mr-2 h-4 w-4" />
              Open Dashboard
            </Button>
          </Link>
        </div>

        {/* Quick links */}
        <div className="mt-10 pt-8 border-t border-gray-100">
          <p className="text-xs text-gray-400 mb-4 uppercase tracking-wider font-semibold">Or explore</p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {[
              { href: "/features",     label: "Features",      icon: Sparkles      },
              { href: "/how-it-works", label: "How It Works",  icon: Zap           },
              { href: "/contact",      label: "Contact",       icon: MessageSquare },
            ].map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-gray-500 border border-gray-200 bg-white hover:text-brand-blue hover:border-brand-blue/25 hover:bg-brand-blue/5 transition-all"
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
