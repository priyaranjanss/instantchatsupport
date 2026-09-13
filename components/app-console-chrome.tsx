"use client";

import { type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ChevronDown, LogOut, Menu, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

/** Matches dashboard page controls: h-8 / text-xs / 10px badges. */
export const consoleIconBtnClass = "h-8 w-8 shrink-0 rounded-sm";
export const consoleHeaderBadgeClass =
  "shrink-0 border-border bg-muted px-2 py-0 text-[10px] font-semibold uppercase tracking-wide text-foreground";
export const consoleSidebarBadgeClass =
  "ml-auto shrink-0 border-border bg-muted px-1.5 py-0 text-[9px] font-semibold uppercase tracking-wide text-muted-foreground";

export function ConsoleBrandRow({
  href,
  logoUrl,
  siteName,
  badge,
}: {
  href: string;
  logoUrl?: string | null;
  siteName: string;
  badge: ReactNode;
}) {
  return (
    <div className="flex h-14 shrink-0 items-center gap-2 border-b-2 border-border px-4">
      <Link href={href} className="flex min-w-0 items-center gap-2.5">
        <Image
          src="/icon.svg"
          alt={siteName}
          width={28}
          height={28}
          className="h-7 w-7 object-contain rounded-md shrink-0"
        />
        <span className="truncate text-sm font-semibold tracking-tight text-foreground">
          {siteName}
        </span>
      </Link>
      <Badge variant="outline" className={consoleSidebarBadgeClass}>
        {badge}
      </Badge>
    </div>
  );
}

export function ConsoleNavLink({
  href,
  active,
  icon: Icon,
  label,
  extra,
  onClick,
}: {
  href: string;
  active: boolean;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  extra?: ReactNode;
  onClick?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={`group flex items-center gap-3 rounded-sm px-3 py-2 text-[13px] font-medium transition-colors ${
        active
          ? "bg-muted text-foreground"
          : "text-muted-foreground hover:bg-muted hover:text-foreground"
      }`}
    >
      <Icon
        className={`h-4 w-4 shrink-0 ${
          active ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
        }`}
      />
      <span className="flex-1 truncate">{label}</span>
      {extra}
    </Link>
  );
}

export function ConsoleHeader({
  showBack,
  onBack,
  onToggleMenu,
  title,
  description,
  trailing,
}: {
  showBack: boolean;
  onBack: () => void;
  onToggleMenu: () => void;
  title?: ReactNode;
  description?: string;
  trailing?: ReactNode;
}) {
  return (
    <header className="relative flex h-14 shrink-0 items-center justify-between gap-3 border-b-2 border-black/20 bg-card px-4">
      <div className="flex min-w-0 items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          className={consoleIconBtnClass}
          onClick={showBack ? onBack : onToggleMenu}
          aria-label={showBack ? "Go back" : "Toggle menu"}
        >
          {showBack ? <ArrowLeft className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </Button>
        <div className="min-w-0 leading-tight">
          {title ? (
            <h1 className="truncate text-sm font-semibold tracking-tight text-foreground">
              {title}
            </h1>
          ) : null}
          {description ? (
            <p className="truncate text-xs text-muted-foreground">{description}</p>
          ) : null}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">{trailing}</div>
    </header>
  );
}

export function ConsoleUserFooter({
  email,
  name,
  menuOpen,
  onToggleMenu,
  items,
  onSignOut,
}: {
  email: string;
  name?: string | null;
  menuOpen: boolean;
  onToggleMenu: () => void;
  items: Array<{ label: string; icon: React.ComponentType<{ className?: string }>; onClick: () => void }>;
  onSignOut: () => void;
}) {
  const displayName = name || email?.split("@")[0];
  return (
    <div className="shrink-0 border-t border-border p-1.5">
      <div className="relative">
        <button
          type="button"
          onClick={onToggleMenu}
          className="flex w-full items-center gap-3 rounded-sm px-2 py-2.5 text-left transition-colors hover:bg-muted"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm bg-muted text-sm font-bold text-foreground">
            {email?.[0]?.toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-foreground">{displayName}</p>
            <p className="truncate text-xs text-muted-foreground">{email}</p>
          </div>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${
              menuOpen ? "rotate-180" : ""
            }`}
          />
        </button>
        {menuOpen && (
          <div className="absolute bottom-full left-0 right-0 z-50 mb-1 rounded-sm border border-border bg-card p-1 shadow-sm">
            {items.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.onClick}
                  className="flex w-full items-center gap-2 rounded-sm px-3 py-2 text-sm text-foreground hover:bg-muted"
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={onSignOut}
              className="flex w-full items-center gap-2 rounded-sm px-3 py-2 text-sm text-destructive hover:bg-destructive/10"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
