"use client";

import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { MessageSquare, ArrowRight, Menu, X } from "lucide-react";
import { siteConfig } from "@/lib/site-settings";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { getClientPostLoginPath } from "@/lib/client-auth";

const NAVBAR_NAME = process.env.NEXT_PUBLIC_NAVBAR_NAME || siteConfig.siteName;

export default function PublicHeader() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [appHome, setAppHome] = useState<string | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    setAppHome(getClientPostLoginPath());
  }, [pathname]);
  
  const siteName = NAVBAR_NAME;
  const logoUrl = siteConfig.logoUrl;

  const navItems = [
    { href: "/", label: "Home" },
    { href: "/features", label: "Features" },
    { href: "/how-it-works", label: "How It Works" },
    { href: "/use-cases", label: "Use Cases" },
    { href: "/pricing", label: "Pricing" },
    { href: "/contact", label: "Contact" },
  ] as const;

  const isActive = (href: string) => {
    if (href.startsWith("/#")) return false;
    return pathname === href;
  };

  const navLinkClass = (href: string) =>
    `text-sm font-medium transition-all duration-200 relative px-3 py-2 rounded-md border ${
      isActive(href)
        ? "text-brand-blue bg-brand-blue/5 border-brand-blue/40 shadow-[0_0_5px_1px_rgba(59,130,246,0.22)]"
        : "text-gray-800 border-transparent hover:text-brand-blue hover:bg-brand-blue/8 hover:border-brand-blue/30 hover:shadow-[0_0_5px_1px_rgba(59,130,246,0.15)]"
    }`;

  const mobileNavLinkClass = (href: string) =>
    `text-sm font-medium transition-colors py-2 ${
      isActive(href)
        ? "text-brand-blue"
        : "text-muted-foreground hover:text-brand-blue"
    }`;

  return (
    <header className="sticky top-0 z-50 w-full border-b-2 border-brand-blue/20 bg-white/80 backdrop-blur-xl shadow-brand">
      <div className="container mx-auto px-4 lg:px-8 h-16 flex items-center justify-center gap-[200px]">
        <Link href="/" className="flex items-center gap-2 sm:gap-3 group relative z-10">
          {logoUrl ? (
            <>
              <div className="relative h-6 sm:h-8 w-auto flex-shrink-0">
                <Image 
                  src={logoUrl} 
                  alt={siteName}
                  width={120}
                  height={32}
                  className="h-6 sm:h-8 w-auto object-contain"
                />
              </div>
              <span className="text-base bg-gradient-to-r from-brand-blue-light to-brand-blue-dark bg-clip-text text-transparent bg-[length:200%_200%] animate-gradient whitespace-nowrap">
                {siteName}
              </span>
            </>
          ) : (
            <>
              <div className="relative flex-shrink-0">
                <MessageSquare className="h-6 sm:h-8 w-6 sm:w-8 text-brand-blue transition-all duration-300 group-hover:scale-110 group-hover:rotate-12" />
                <div className="absolute inset-0 bg-brand-cyan/20 blur-xl rounded-sm opacity-0 group-hover:opacity-100 transition-opacity duration-300 animate-pulse-glow" />
              </div>
              <span className="text-base bg-gradient-to-r from-brand-blue-light to-brand-blue-dark bg-clip-text text-transparent bg-[length:200%_200%] animate-gradient whitespace-nowrap">
                {siteName}
              </span>
            </>
          )}
        </Link>
        
        {/* Desktop Navigation */}
        <nav className="hidden lg:flex items-center space-x-6">
          {navItems.map(({ href, label }) => (
            <Link key={href} href={href} className={navLinkClass(href)}>
              {label}
            </Link>
          ))}
        </nav>

        {/* Desktop Auth Buttons */}
        <div className="hidden lg:flex items-center gap-3">
          {appHome ? (
            <Link href={appHome}>
              <Button size="sm" className="font-semibold rounded-md shadow-brand-glow group">
                Open dashboard
                <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Button>
            </Link>
          ) : (
            <>
              <Link href="/login">
                <Button
                  variant="ghost"
                  size="sm"
                  className="font-medium text-gray-800 rounded-md border border-gray-200 bg-gray-200 transition-colors duration-200 hover:bg-brand-blue/20 hover:text-gray-900"
                >
                  Sign In
                </Button>
              </Link>
              <Link href="/register">
                <Button
                  size="sm"
                  className="font-semibold rounded-md shadow-brand-glow group"
                >
                  Get Started
                  <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </Button>
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="lg:hidden p-2 hover:bg-brand-blue/10 rounded-md transition-colors"
          aria-label="Toggle menu"
        >
          {mobileMenuOpen ? (
            <X className="h-6 w-6 text-brand-blue" />
          ) : (
            <Menu className="h-6 w-6 text-brand-blue" />
          )}
        </button>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t bg-background/95 backdrop-blur-xl">
          <nav className="container mx-auto px-4 py-4 flex flex-col space-y-4">
            {navItems.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className={mobileNavLinkClass(href)}
                onClick={() => setMobileMenuOpen(false)}
              >
                {label}
              </Link>
            ))}
            <div className="pt-4 border-t flex flex-col gap-3">
              {appHome ? (
                <Link href={appHome} className="w-full" onClick={() => setMobileMenuOpen(false)}>
                  <Button className="w-full font-semibold rounded-md shadow-brand-glow group">
                    Open dashboard
                    <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </Link>
              ) : (
                <>
                  <Link href="/login" className="w-full" onClick={() => setMobileMenuOpen(false)}>
                    <Button
                      variant="ghost"
                      className="w-full font-medium text-gray-800 rounded-md border border-gray-100 bg-gray-100 transition-colors duration-200 hover:bg-gray-200 hover:text-gray-900"
                    >
                      Sign In
                    </Button>
                  </Link>
                  <Link href="/register" className="w-full" onClick={() => setMobileMenuOpen(false)}>
                    <Button className="w-full font-semibold rounded-md shadow-brand-glow group">
                      Get Started
                      <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}

