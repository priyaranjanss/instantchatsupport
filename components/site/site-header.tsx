"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getClientPostLoginPath } from "@/lib/client-auth";
import { cn } from "@/lib/utils";

export const SITE_NAV = [
  { href: "/features", label: "Features" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/use-cases", label: "Use cases" },
  { href: "/integrations", label: "Integrations" },
  { href: "/pricing", label: "Pricing" },
  { href: "/contact", label: "Contact" },
] as const;

function isCurrent(pathname: string | null, href: string) {
  if (!pathname) return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteLogo({ inverted = false }: { inverted?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label="Instant Chat Support home">
      {/* No tile: white mark on dark backgrounds, dark mark on light ones. */}
      <Image src="/icon.svg" alt="" width={24} height={24} className={cn("h-6 w-6", inverted && "invert")} />
      <span className={cn("whitespace-nowrap text-base font-semibold tracking-tight", inverted ? "text-white" : "text-foreground")}>
        Instant Chat Support
      </span>
    </Link>
  );
}

export default function SiteHeader() {
  const pathname = usePathname();
  // undefined = session not checked yet, null = guest, string = signed in (where "Open dashboard" goes).
  const [appHome, setAppHome] = useState<string | null | undefined>(undefined);
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  // The marketing HTML is shared, so the signed-in state is read in the browser.
  useEffect(() => {
    let cancelled = false;
    getClientPostLoginPath().then((path) => {
      if (!cancelled) setAppHome(path);
    });
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  useEffect(() => setOpen(false), [pathname]);

  // The chat launcher lives in a fixed host above everything (z-index 999999), so it would sit on top
  // of the menu's bottom actions. Hide it while the phone menu is open and give it back on close.
  useEffect(() => {
    if (!open) return;
    const host = document.getElementById("ics-widget-host");
    if (!host) return;
    const previous = host.style.display;
    host.style.display = "none";
    return () => {
      host.style.display = previous;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const root = document.getElementById("mobile-nav");
    const toggle = document.getElementById("mobile-nav-toggle");
    const focusable = () => {
      const nodes = root
        ? Array.from(root.querySelectorAll<HTMLElement>("a[href], button:not([disabled])"))
        : [];
      return toggle ? [toggle, ...nodes] : nodes;
    };
    focusable()[toggle ? 1 : 0]?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        toggle?.focus();
        return;
      }
      if (event.key !== "Tab") return;
      const nodes = focusable();
      if (!nodes.length) return;
      // The toggle sits in the header and the menu is portalled to the end of <body>, so the
      // browser's own Tab order would jump from the toggle into the page behind. Move focus
      // by hand on every Tab so it can only travel through the toggle and the menu.
      event.preventDefault();
      const index = nodes.indexOf(document.activeElement as HTMLElement);
      const last = nodes.length - 1;
      const next = event.shiftKey
        ? index <= 0 ? last : index - 1
        : index === -1 || index === last ? 0 : index + 1;
      nodes[next].focus();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80">
      <div className="site-container flex h-16 items-center gap-6 xl:gap-8">
        <SiteLogo />

        <nav aria-label="Primary" className="hidden flex-1 items-center gap-1 lg:flex">
          {SITE_NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isCurrent(pathname, item.href) ? "page" : undefined}
              className={cn(
                "whitespace-nowrap rounded-md px-2.5 py-2 text-sm transition-colors xl:px-3",
                isCurrent(pathname, item.href)
                  ? "font-medium text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto hidden items-center gap-2 lg:flex">
          {appHome === undefined ? (
            // Reserve the space until we know who is signed in, so signed-in readers never see the guest buttons flash.
            <div aria-hidden className="h-10 w-36" />
          ) : appHome ? (
            <Button asChild>
              <Link href={appHome}>Open dashboard</Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost">
                <Link href="/login">Sign in</Link>
              </Button>
              <Button asChild>
                <Link href="/register">Start free</Link>
              </Button>
            </>
          )}
        </div>

        <button
          id="mobile-nav-toggle"
          type="button"
          className="ml-auto grid h-9 w-9 place-items-center rounded-md hover:bg-muted lg:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {mounted && open
        ? createPortal(
            <div
              id="mobile-nav"
              role="dialog"
              aria-modal="true"
              aria-label="Menu"
              className="fixed inset-x-0 bottom-0 top-16 z-[60] bg-white lg:hidden"
            >
              <nav aria-label="Mobile" className="site-container flex h-full flex-col overflow-y-auto bg-white py-4">
                {SITE_NAV.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "border-b border-border bg-white py-3.5 text-base",
                      isCurrent(pathname, item.href) ? "font-medium text-foreground" : "text-muted-foreground"
                    )}
                  >
                    {item.label}
                  </Link>
                ))}
                <div className="mt-auto grid gap-2 bg-white pb-6 pt-6">
                  {appHome === undefined ? null : appHome ? (
                    <Button asChild size="lg">
                      <Link href={appHome}>Open dashboard</Link>
                    </Button>
                  ) : (
                    <>
                      <Button asChild size="lg">
                        <Link href="/register">Start free</Link>
                      </Button>
                      <Button asChild size="lg" variant="outline">
                        <Link href="/login">Sign in</Link>
                      </Button>
                    </>
                  )}
                </div>
              </nav>
            </div>,
            document.body
          )
        : null}
    </header>
  );
}
