"use client";

import { useEffect, useState, type ComponentType, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { ArrowLeft, ChevronsUpDown, LogOut, Menu, X } from "lucide-react";
import NotificationDropdown from "@/components/notification-dropdown";
import { PageActionsProvider, usePageIntroVisible } from "@/components/console/page";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

/*
 * Application frame for signed-in areas.
 *  - "light": user workspace — white sidebar and top bar.
 *  - "navy":  super-admin console — navy sidebar and top bar.
 * Content always sits on the same light canvas.
 */

export type ShellIcon = ComponentType<{ className?: string }>;

export interface ShellNavItem {
  href: string;
  label: string;
  icon: ShellIcon;
  /** Small text marker on the right (e.g. "Pro"). */
  tag?: string;
}

export interface ShellNavSection {
  label?: string;
  items: ShellNavItem[];
}

export interface ShellMenuItem {
  label: string;
  onSelect: () => void;
}

interface ShellProps {
  tone: "light" | "navy";
  homeHref: string;
  /** Label next to the logo, e.g. "Admin". */
  product?: string;
  sections: ShellNavSection[];
  isActive: (href: string) => boolean;
  user: { name?: string | null; email?: string | null };
  /** Second line under the name in the account button, e.g. "Starter plan" or "Super admin". */
  userSubtitle?: string;
  menuItems: ShellMenuItem[];
  onSignOut: () => void;
  /** Extra controls on the right side of the top bar. */
  topbarExtra?: ReactNode;
  /** Bottom of the sidebar (plan / usage). */
  sidebarFooter?: ReactNode;
  /** Pages that manage their own scrolling (inbox, boards). */
  fullHeight?: boolean;
  /** Page heading shown in the top bar, so the body starts straight with content. */
  page?: ShellPage;
  children: ReactNode;
}

export interface ShellPage {
  title?: ReactNode;
  description?: ReactNode;
  /** Page buttons: shown in the page's search row, or beside the description when there is none. */
  actions?: ReactNode;
  /** Custom content for the body intro row (e.g. a greeting); replaces the description there. */
  intro?: ReactNode;
  /** Badge or status next to the title. */
  meta?: ReactNode;
  backHref?: string;
}

/** Top-bar description; hidden while the body intro row shows it instead. */
function TopbarDescription({ children, dark }: { children?: ReactNode; dark: boolean }) {
  const introVisible = usePageIntroVisible();
  if (!children || introVisible) return null;
  return (
    <p className={cn("hidden max-w-[56ch] truncate text-xs leading-4 sm:block", dark ? "text-white/55" : "text-muted-foreground")}>
      {children}
    </p>
  );
}

export function initials(name?: string | null, email?: string | null) {
  const source = (name || email?.split("@")[0] || "U").trim();
  const parts = source.split(/[\s._-]+/).filter(Boolean);
  return (parts.length > 1 ? parts[0][0] + parts[1][0] : source.slice(0, 2)).toUpperCase();
}

export function ShellLoading() {
  return (
    <div className="flex h-[100dvh] items-center justify-center bg-canvas">
      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-border border-t-primary" />
        Loading…
      </div>
    </div>
  );
}

export function BrandMark({ tone, href, product }: { tone: "light" | "navy"; href: string; product?: string }) {
  const dark = tone === "navy";
  return (
    <Link href={href} className="flex min-w-0 items-center gap-2.5">
      <Image src="/icon.svg" alt="" width={22} height={22} className={cn("h-[22px] w-[22px] shrink-0", dark && "invert")} />
      <span className={cn("truncate text-sm font-semibold", dark ? "text-white" : "text-foreground")}>
        {product ? "ICS" : "Instant Chat Support"}
      </span>
      {product ? (
        <span
          className={cn(
            "rounded px-1.5 py-0.5 text-xs font-medium",
            dark ? "bg-primary-yellow text-navy" : "bg-muted text-muted-foreground"
          )}
        >
          {product}
        </span>
      ) : null}
    </Link>
  );
}

export default function Shell({
  tone,
  homeHref,
  product,
  sections,
  isActive,
  user,
  userSubtitle,
  menuItems,
  onSignOut,
  topbarExtra,
  sidebarFooter,
  fullHeight = false,
  page,
  children,
}: ShellProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const dark = tone === "navy";

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const current = sections.flatMap((s) => s.items).find((item) => isActive(item.href));
  const displayName = user.name || user.email?.split("@")[0] || "Account";

  return (
    <PageActionsProvider
      actions={page?.actions}
      intro={page?.intro ?? page?.description}
      customIntro={Boolean(page?.intro)}
    >
    {/* `relative` here and on <main> keeps absolutely positioned helpers (sr-only labels, Radix's hidden
        form inputs) inside the shell; otherwise they anchor to the page and stretch it past the screen. */}
    <div className={cn("relative flex h-[100dvh] overflow-hidden", dark ? "bg-navy" : "bg-canvas")}>
      {/* Mobile scrim */}
      <div
        aria-hidden
        onClick={() => setOpen(false)}
        className={cn(
          "fixed inset-0 z-40 bg-slate-950/40 transition-opacity lg:hidden",
          open ? "opacity-100" : "pointer-events-none opacity-0"
        )}
      />

      {/* Sidebar */}
      <aside
        aria-label="Primary"
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-60 shrink-0 flex-col transition-transform duration-200 lg:static lg:translate-x-0",
          dark ? "bg-navy text-white" : "border-r border-border bg-white",
          open ? "translate-x-0 shadow-xl" : "-translate-x-full"
        )}
      >
        <div
          className={cn(
            "flex h-14 shrink-0 items-center justify-between gap-2 border-b px-4",
            dark ? "border-transparent" : "border-border"
          )}
        >
          <BrandMark tone={tone} href={homeHref} product={product} />
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setOpen(false)}
            className={cn(
              "grid h-8 w-8 place-items-center rounded-md lg:hidden",
              dark ? "text-white/70 hover:bg-white/10" : "text-muted-foreground hover:bg-muted"
            )}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className={cn("flex-1 space-y-5 overflow-y-auto px-3 py-4", dark ? "scroll-thin-dark" : "scroll-thin")}>
          {sections.map((section, index) => (
            <div key={section.label ?? index}>
              {section.label ? (
                <p className={cn("mb-1 px-2.5 text-xs font-medium", dark ? "text-white/40" : "text-muted-foreground")}>
                  {section.label}
                </p>
              ) : null}
              <ul className="space-y-0.5">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex h-8 items-center gap-2.5 rounded-md px-2.5 text-sm transition-colors",
                          dark
                            ? active
                              ? "bg-white/10 font-medium text-white"
                              : "text-white/65 hover:bg-white/5 hover:text-white"
                            : active
                              ? "bg-muted font-medium text-foreground"
                              : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                        )}
                      >
                        <Icon
                          className={cn(
                            "h-4 w-4 shrink-0",
                            active ? (dark ? "text-primary-yellow" : "text-primary") : "opacity-80"
                          )}
                        />
                        <span className="flex-1 truncate">{item.label}</span>
                        {item.tag ? (
                          <span className={cn("text-xs", dark ? "text-white/40" : "text-muted-foreground")}>
                            {item.tag}
                          </span>
                        ) : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {sidebarFooter ? (
          <div className={cn("border-t p-3", dark ? "border-white/10" : "border-border")}>{sidebarFooter}</div>
        ) : null}

        {/* Account */}
        <div className={cn("border-t p-3", dark ? "border-white/10" : "border-border")}>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label={`Account menu for ${displayName}`}
                className={cn(
                  "flex w-full items-center gap-3 rounded-lg p-2 text-left transition-colors",
                  dark
                    ? "hover:bg-white/10 data-[state=open]:bg-white/10"
                    : "hover:bg-muted data-[state=open]:bg-muted"
                )}
              >
                <span
                  className={cn(
                    "grid h-9 w-9 shrink-0 place-items-center rounded-full text-xs font-semibold",
                    dark ? "bg-primary-yellow text-navy" : "bg-navy text-white"
                  )}
                >
                  {initials(user.name, user.email)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium leading-5">{displayName}</span>
                  <span className={cn("block truncate text-xs leading-4", dark ? "text-white/55" : "text-muted-foreground")}>
                    {userSubtitle ?? user.email}
                  </span>
                </span>
                <ChevronsUpDown className={cn("h-4 w-4 shrink-0", dark ? "text-white/50" : "text-muted-foreground")} />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent side="top" align="start" sideOffset={8} className="w-[var(--radix-dropdown-menu-trigger-width)] min-w-56">
              <DropdownMenuLabel className="font-normal">
                <span className="block truncate text-sm font-medium">{displayName}</span>
                <span className="block truncate text-xs text-muted-foreground">{user.email}</span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {menuItems.map((item) => (
                <DropdownMenuItem key={item.label} onSelect={item.onSelect}>
                  {item.label}
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={onSignOut} className="text-destructive focus:text-destructive">
                <LogOut className="mr-2 h-4 w-4" />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </aside>

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header
          className={cn(
            "flex h-14 shrink-0 items-center justify-between gap-3 border-b px-4 lg:px-5",
            dark ? "border-transparent bg-navy text-white" : "border-border bg-white"
          )}
        >
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setOpen(true)}
              className={cn(
                "-ml-1 grid h-8 w-8 shrink-0 place-items-center rounded-md lg:hidden",
                dark ? "hover:bg-white/10" : "hover:bg-muted"
              )}
            >
              <Menu className="h-4 w-4" />
            </button>
            {page?.backHref ? (
              <Link
                href={page.backHref}
                aria-label="Back"
                className={cn(
                  "grid h-8 w-8 shrink-0 place-items-center rounded-full border transition-colors",
                  dark
                    ? "border-white/15 text-white/70 hover:bg-white/10 hover:text-white"
                    : "border-border text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <ArrowLeft className="h-4 w-4" />
              </Link>
            ) : null}
            <div className="min-w-0">
              <div className="flex min-w-0 items-center gap-2">
                <h1 className={cn("truncate text-[15px] font-semibold leading-5", dark ? "text-white" : "text-foreground")}>
                  {page?.title ?? current?.label ?? ""}
                </h1>
                {page?.meta ? <span className="hidden shrink-0 sm:inline-flex">{page.meta}</span> : null}
              </div>
              <TopbarDescription dark={dark}>{page?.description}</TopbarDescription>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            {topbarExtra}
            <NotificationDropdown
              tone={dark ? "dark" : "light"}
              triggerClassName={cn(
                "h-9 w-9 rounded-full border transition-colors",
                dark
                  ? "border-white/15 text-white/80 hover:border-white/30 hover:bg-white/10 hover:text-white"
                  : "border-border text-muted-foreground hover:border-slate-300 hover:bg-muted hover:text-foreground"
              )}
            />
          </div>
        </header>

        <main
          className={cn(
            "relative flex min-h-0 flex-1 flex-col",
            fullHeight ? "overflow-hidden" : "overflow-y-auto",
            // Admin: the page floats as a light sheet on the navy frame.
            dark &&
              "mb-3 ml-3 mr-3 rounded-2xl bg-canvas shadow-[0_12px_40px_-12px_rgba(2,6,23,0.55)] ring-1 ring-white/10 lg:ml-0"
          )}
        >
          {children}
        </main>
      </div>
    </div>
    </PageActionsProvider>
  );
}
