"use client";

import {
  createContext,
  useCallback,
  useContext,
  useId,
  useLayoutEffect,
  useMemo,
  useEffect,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { TONES, statusTone, type ToneName } from "@/components/console/tones";

/*
 * Page building blocks shared by the user workspace and the admin console.
 * The page title lives in the shell's top bar, so bodies start straight with content.
 * Page buttons sit at the end of the page's first <Toolbar> (the search/filter row);
 * pages without one show them in a right-aligned row at the top of the content.
 * Rhythm: 16px page padding and gaps, 14px panel title, 14px body, 12px meta.
 */

/* ---------- Page actions & intro ---------- */

interface PageActionsValue {
  actions?: ReactNode;
  /** Shown on the left of the intro row (defaults to the page description). */
  intro?: ReactNode;
  /** True when the page supplied its own intro (e.g. a greeting) that should always show. */
  customIntro: boolean;
  /** Toolbars register here; the first one registered shows the actions. */
  owner: string | null;
  claim: (id: string) => () => void;
}

const PageActionsContext = createContext<PageActionsValue | null>(null);

/**
 * Wraps a signed-in page (top bar + body). Page buttons go to the first <Toolbar>;
 * without one they sit in an intro row next to the page description, so that row is never half empty.
 */
export function PageActionsProvider({
  actions,
  intro,
  customIntro = false,
  children,
}: {
  actions?: ReactNode;
  intro?: ReactNode;
  customIntro?: boolean;
  children: ReactNode;
}) {
  const [claims, setClaims] = useState<string[]>([]);
  const claim = useCallback((id: string) => {
    setClaims((current) => (current.includes(id) ? current : [...current, id]));
    return () => setClaims((current) => current.filter((item) => item !== id));
  }, []);
  const value = useMemo(
    () => ({ actions, intro, customIntro, owner: claims[0] ?? null, claim }),
    [actions, intro, customIntro, claims, claim]
  );
  return <PageActionsContext.Provider value={value}>{children}</PageActionsContext.Provider>;
}

/** Whether the body intro row is showing (so the top bar can drop its description). */
export function usePageIntroVisible() {
  const ctx = useContext(PageActionsContext);
  if (!ctx) return false;
  return ctx.customIntro || (Boolean(ctx.actions) && ctx.owner === null);
}

function PageIntroRow() {
  const ctx = useContext(PageActionsContext);
  const visible = usePageIntroVisible();
  if (!ctx || !visible) return null;
  const showActions = Boolean(ctx.actions) && ctx.owner === null;
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        {ctx.customIntro ? (
          ctx.intro
        ) : ctx.intro ? (
          <p className="text-sm leading-6 text-muted-foreground">{ctx.intro}</p>
        ) : null}
      </div>
      {showActions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{ctx.actions}</div> : null}
    </div>
  );
}

export function PageContainer({
  children,
  fullHeight = false,
  wide = false,
  className,
}: {
  children: ReactNode;
  fullHeight?: boolean;
  wide?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex w-full flex-col gap-4 p-4 lg:px-5",
        wide ? "max-w-none" : "max-w-[1600px]",
        fullHeight && "min-h-0 flex-1 overflow-hidden",
        className
      )}
    >
      <PageIntroRow />
      {children}
    </div>
  );
}

export function Panel({
  title,
  description,
  actions,
  footer,
  children,
  className,
  bodyClassName,
  flush = false,
}: {
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  footer?: ReactNode;
  children?: ReactNode;
  className?: string;
  bodyClassName?: string;
  /** Remove body padding (tables, lists). */
  flush?: boolean;
}) {
  return (
    <section className={cn("console-panel flex min-w-0 flex-col", className)}>
      {title || actions ? (
        <header
          className={cn(
            "flex min-h-12 items-center justify-between gap-3 px-4 pt-3",
            flush ? "border-b border-border/70 pb-3" : "pb-0"
          )}
        >
          <div className="min-w-0">
            {title ? <h2 className="console-panel-title">{title}</h2> : null}
            {description ? <p className="mt-0.5 text-xs leading-5 text-muted-foreground">{description}</p> : null}
          </div>
          {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
        </header>
      ) : null}
      <div className={cn("min-h-0 flex-1", flush ? "" : "px-4 pb-4 pt-3", !flush && !(title || actions) && "pt-4", bodyClassName)}>
        {children}
      </div>
      {footer ? <footer className="rounded-b-[inherit] border-t border-border/70 bg-canvas/60 px-4 py-2.5">{footer}</footer> : null}
    </section>
  );
}

/** Row of metrics separated by hairlines — one bordered surface, no card soup. */
export function StatStrip({
  items,
  loading,
}: {
  items: Array<{
    label: string;
    value: ReactNode;
    hint?: ReactNode;
    href?: string;
    /** Small icon tile next to the label. */
    icon?: ComponentType<{ className?: string }>;
  }>;
  loading?: boolean;
}) {
  return (
    <div className="console-panel grid overflow-hidden sm:grid-cols-2 lg:grid-flow-col lg:auto-cols-fr lg:grid-cols-none">
      {items.map((item, index) => {
        const Icon = item.icon;
        const body = (
          <>
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-medium uppercase tracking-[0.06em] text-muted-foreground">{item.label}</p>
              {Icon ? (
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-blue-50 text-blue-600">
                  <Icon className="h-3.5 w-3.5" />
                </span>
              ) : null}
            </div>
            {loading ? (
              <div className="mt-2 h-7 w-20 animate-pulse rounded bg-muted" />
            ) : (
              <p className="mt-1.5 text-2xl font-semibold leading-8 tracking-tight tabular-nums">{item.value}</p>
            )}
            {item.hint ? <p className="mt-1 truncate text-xs text-muted-foreground">{item.hint}</p> : null}
          </>
        );
        const className = cn(
          "relative block min-w-0 px-4 py-3.5",
          index > 0 && "border-t border-border sm:border-t-0 lg:border-l",
          index % 2 === 1 && "sm:border-l",
          index > 1 && "sm:border-t lg:border-t-0"
        );
        return item.href ? (
          <Link
            key={item.label}
            href={item.href}
            className={cn(
              className,
              "transition-colors hover:bg-blue-50/50 after:absolute after:inset-x-4 after:top-0 after:h-0.5 after:rounded-b after:bg-blue-600 after:opacity-0 after:transition-opacity hover:after:opacity-100"
            )}
          >
            {body}
          </Link>
        ) : (
          <div key={item.label} className={className}>
            {body}
          </div>
        );
      })}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ComponentType<{ className?: string }>;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center px-6 py-10 text-center", className)}>
      {Icon ? (
        <span className="mb-3 grid h-11 w-11 place-items-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-blue-100">
          <Icon className="h-5 w-5" />
        </span>
      ) : null}
      <p className="text-sm font-medium">{title}</p>
      {description ? <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function LoadingRows({ rows = 4 }: { rows?: number }) {
  return (
    <div className="divide-y divide-border">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="flex items-center gap-3 px-4 py-3">
          <div className="h-8 w-8 animate-pulse rounded-md bg-muted" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-1/3 animate-pulse rounded bg-muted" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function toTitle(value: string) {
  return value
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/^\w/, (c) => c.toUpperCase());
}

/** Coloured status chip: dot + label, so meaning never depends on colour alone. */
export function StatusBadge({
  status,
  label,
  className,
}: {
  status?: string | null;
  label?: string;
  className?: string;
}) {
  const key = (status || "").toUpperCase();
  const tone = statusTone(key);
  return (
    <span
      className={cn(
        "inline-flex h-[22px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2 text-xs font-medium",
        tone.badge,
        className
      )}
    >
      <span aria-hidden className={cn("h-1.5 w-1.5 rounded-full", tone.dot)} />
      {label ?? toTitle(key || "Unknown")}
    </span>
  );
}

/** Small coloured dot for lists and column headers. */
export function StatusDot({ status, className }: { status?: string | null; className?: string }) {
  return <span aria-hidden className={cn("inline-block h-2 w-2 shrink-0 rounded-full", statusTone(status).dot, className)} />;
}

/** Search/filter row. The page's first toolbar also carries the page buttons at its right end. */
export function Toolbar({ children, className }: { children: ReactNode; className?: string }) {
  const id = useId();
  const pageActions = useContext(PageActionsContext);
  const hasActions = Boolean(pageActions?.actions);
  const claim = pageActions?.claim;

  // Layout effect so the fallback row is removed before the first paint.
  useLayoutEffect(() => {
    if (!hasActions || !claim) return;
    return claim(id);
  }, [hasActions, claim, id]);

  const showActions = hasActions && pageActions?.owner === id;

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      {children}
      {showActions ? <div className="ml-auto flex flex-wrap items-center gap-2">{pageActions?.actions}</div> : null}
    </div>
  );
}

export function SearchField({
  value,
  onChange,
  placeholder = "Search",
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={cn("relative w-full sm:w-64", className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="pl-9"
      />
    </div>
  );
}

/** Compact single-choice control (filters, view switches). */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: Array<{ value: T; label: string; count?: number }>;
  value: T;
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex h-9 items-center rounded-md border border-input bg-white p-0.5">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.value)}
            className={cn(
              "inline-flex h-full items-center gap-1.5 rounded px-3 text-sm transition-colors",
              selected ? "bg-navy font-medium text-white" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {option.label}
            {option.count !== undefined ? (
              <span className={cn("text-xs tabular-nums", selected ? "text-white/70" : "text-muted-foreground/80")}>
                {option.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

export function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
  className,
}: {
  label: ReactNode;
  htmlFor?: string;
  hint?: ReactNode;
  error?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {error ? (
        <p className="text-xs text-destructive">{error}</p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

/** Two-column label/value rows. */
export function DetailList({ items }: { items: Array<{ label: string; value: ReactNode }> }) {
  return (
    <dl className="divide-y divide-border">
      {items.map((item) => (
        <div key={item.label} className="flex items-start justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
          <dt className="shrink-0 text-sm text-muted-foreground">{item.label}</dt>
          <dd className="min-w-0 text-right text-sm font-medium break-words">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Neutral initials avatar. */
export function Avatar({ name, className }: { name?: string | null; className?: string }) {
  const source = (name || "?").trim();
  const parts = source.split(/[\s._@-]+/).filter(Boolean);
  const letters = (parts.length > 1 ? parts[0][0] + parts[1][0] : source.slice(0, 1)).toUpperCase() || "?";
  return (
    <span
      className={cn(
        "grid h-8 w-8 shrink-0 place-items-center rounded-full bg-muted text-xs font-semibold text-muted-foreground",
        className
      )}
    >
      {letters}
    </span>
  );
}

/** Re-render relative labels such as "Just now" once a minute. Returns the clock so each row can depend on it. */
export function useRelativeClock() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

export function formatRelative(date?: string | Date | null, now = Date.now()) {
  if (!date) return "—";
  const diff = Math.floor((now - new Date(date).getTime()) / 60000);
  if (diff < 1) return "Just now";
  if (diff < 60) return `${diff}m ago`;
  const hours = Math.floor(diff / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(date);
}

export function formatDate(date?: string | Date | null) {
  if (!date) return "—";
  return new Date(date).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

export function formatNumber(value?: number | null) {
  return (value ?? 0).toLocaleString();
}

/** One bar split by category (lead stages, ticket statuses…) with a labelled legend. */
export function DistributionBar({
  items,
  className,
  columns = 3,
}: {
  items: Array<{ key: string; label: string; value: number; tone?: ToneName }>;
  className?: string;
  /** 1 stacks the legend chips; anything else lets them wrap in a row. */
  columns?: 1 | 2 | 3 | 6;
}) {
  const total = items.reduce((sum, item) => sum + item.value, 0);
  const toneOf = (item: (typeof items)[number]) => (item.tone ? TONES[item.tone] : statusTone(item.key));
  return (
    <div className={className}>
      <div
        role="img"
        aria-label={items.map((item) => `${item.label}: ${item.value}`).join(", ")}
        className="flex h-2.5 w-full gap-0.5 overflow-hidden rounded-full bg-muted"
      >
        {total > 0
          ? items
              .filter((item) => item.value > 0)
              .map((item) => (
                <span
                  key={item.key}
                  className={cn("h-full first:rounded-l-full last:rounded-r-full", toneOf(item).bar)}
                  style={{ width: `${(item.value / total) * 100}%` }}
                />
              ))
          : null}
      </div>
      <ul className={cn("mt-3 flex gap-2", columns === 1 ? "flex-col items-start" : "flex-wrap")}>
        {items.map((item) => {
          const tone = toneOf(item);
          return (
            <li
              key={item.key}
              className={cn(
                "inline-flex h-7 max-w-full items-center gap-1.5 rounded-full border pl-2.5 pr-1 text-xs font-medium",
                tone.badge
              )}
            >
              <span aria-hidden className={cn("h-2 w-2 shrink-0 rounded-full", tone.dot)} />
              <span className="truncate">{item.label}</span>
              <span className="min-w-[1.25rem] rounded-full bg-white px-1.5 text-center tabular-nums text-foreground shadow-[0_0_0_1px_rgba(15,23,42,0.06)]">
                {formatNumber(item.value)}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
