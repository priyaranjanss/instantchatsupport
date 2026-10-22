"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Menu, MessageSquare, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/lib/site-settings";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { getClientPostLoginPath } from "@/lib/client-auth";
import { useAuthBootstrap } from "@/components/auth-bootstrap-provider";
import { cn } from "@/lib/utils";

const PRODUCT_LINKS = [
  { href: "/features", label: "Features" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/use-cases", label: "Use cases" },
] as const;

const COMPANY_LINKS = [
  { href: "/pricing", label: "Pricing" },
  { href: "/contact", label: "Contact" },
] as const;

const ALL_LINKS = [...PRODUCT_LINKS, ...COMPANY_LINKS];

function isCurrent(pathname: string | null, href: string) {
  if (!pathname) return false;
  const path = pathname.replace(/\/$/, "") || "/";
  const target = href.replace(/\/$/, "") || "/";
  return path === target || path.startsWith(`${target}/`);
}

function BrandMark({ logoUrl }: { logoUrl: string | null }) {
  return (
    <Link href="/" className="flex min-w-0 items-center gap-2.5">
      {logoUrl ? (
        <Image
          src={logoUrl}
          alt="Instant Chat Support"
          width={112}
          height={28}
          className="h-7 w-auto max-w-[7rem] object-contain brightness-0 invert"
        />
      ) : (
        <Image
          src="/icon.svg"
          alt="Instant Chat Support"
          width={28}
          height={28}
          className="h-7 w-7 object-contain rounded-md invert"
        />
      )}
      <span className="truncate text-lg font-bold tracking-tight text-white">
        Instant Chat Support
      </span>
    </Link>
  );
}

export default function PublicHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { appHome: serverAppHome } = useAuthBootstrap();
  const [appHome, setAppHome] = useState<string | null>(serverAppHome);
  const pathname = usePathname();
  const bootstrapped = useRef(false);

  // The server render already resolved the cookie session; re-check only on
  // client-side navigation, where the header outlives the page that changed it.
  useEffect(() => {
    if (!bootstrapped.current) {
      bootstrapped.current = true;
      return;
    }
    let cancelled = false;
    getClientPostLoginPath().then((path) => {
      if (!cancelled) setAppHome(path);
    });
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const logoUrl = siteConfig.logoUrl;

  return (
    <header className="sticky top-0 z-50">
      <div className="on-navy-bar relative z-50">
        <div className="container mx-auto flex h-16 items-center gap-4 px-4 lg:px-8">
          <BrandMark logoUrl={logoUrl} />

          <nav
            aria-label="Primary"
            className="hidden min-w-0 flex-1 items-center justify-center lg:flex"
          >
            <div className="on-navy-glass flex items-center rounded-full p-1">
              {PRODUCT_LINKS.map((item) => (
                <NavChip
                  key={item.href}
                  href={item.href}
                  label={item.label}
                  active={isCurrent(pathname, item.href)}
                />
              ))}
              <span className="mx-1.5 h-4 w-px bg-white/25" aria-hidden />
              {COMPANY_LINKS.map((item) => (
                <NavChip
                  key={item.href}
                  href={item.href}
                  label={item.label}
                  active={isCurrent(pathname, item.href)}
                />
              ))}
            </div>
          </nav>

          <div className="ml-auto hidden items-center gap-2 lg:flex">
            {appHome ? (
              <Link href={appHome}>
                <Button size="sm" className="font-semibold bg-primary text-primary-foreground hover:bg-[#2D4FD6] rounded-sm shadow-sm group">
                  Dashboard
                  <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </Button>
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="inline-flex h-9 items-center rounded-sm px-4 text-sm font-semibold text-white transition-colors hover:bg-white/15"
                >
                  Sign in
                </Link>
                <Link href="/register">
                  <Button size="sm" className="font-semibold bg-primary text-primary-foreground hover:bg-[#2D4FD6] rounded-sm shadow-sm group px-4">
                    Start free
                    <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            className="ml-auto grid h-9 w-9 place-items-center rounded-full text-white hover:bg-white/10 lg:hidden"
            aria-expanded={menuOpen}
            aria-controls="public-nav-overlay"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div
          id="public-nav-overlay"
          className="fixed inset-0 z-40 bg-surface-deep lg:hidden"
        >
          <div className="flex h-full flex-col px-5 pt-20 pb-8">
            <nav aria-label="Mobile" className="flex flex-1 flex-col gap-1">
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-white">
                Explore
              </p>
              {ALL_LINKS.map((item) => {
                const active = isCurrent(pathname, item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setMenuOpen(false)}
                    className={cn(
                      "rounded-xl px-3 py-3 text-2xl font-semibold tracking-tight transition-colors",
                      active ? "bg-[#F3EEE6] text-surface-deep" : "text-white/70 hover:bg-white/10 hover:text-white"
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="grid gap-2">
              {appHome ? (
                <Link href={appHome} className="w-full" onClick={() => setMenuOpen(false)}>
                  <Button className="w-full font-semibold bg-primary text-primary-foreground hover:bg-[#2D4FD6] rounded-sm shadow-sm group">
                    Open dashboard
                    <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </Link>
              ) : (
                <>
                  <Link href="/register" className="w-full" onClick={() => setMenuOpen(false)}>
                    <Button className="w-full font-semibold bg-primary text-primary-foreground hover:bg-[#2D4FD6] rounded-sm shadow-sm group">
                      Start free
                      <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                    </Button>
                  </Link>
                  <Link
                    href="/login"
                    onClick={() => setMenuOpen(false)}
                    className="inline-flex h-12 items-center justify-center rounded-sm text-sm font-semibold text-white"
                  >
                    Sign in
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

function NavChip({
  href,
  label,
  active,
}: {
  href: string;
  label: string;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "rounded-full px-3.5 py-1.5 text-sm font-semibold tracking-normal transition-colors",
        active
          ? "bg-[#F3EEE6] text-surface-deep"
          : "text-white/70 hover:bg-white/10 hover:text-white"
      )}
    >
      {label}
    </Link>
  );
}
