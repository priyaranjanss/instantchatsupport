import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { MoreHorizontal } from "lucide-react";

/** Soft white panel — rounded, light shadow, no gradients */
export function DashboardPanel({
  title,
  description,
  action,
  children,
  className,
  contentClassName,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border border-gray-100 bg-white shadow-[0_1px_3px_rgba(16,24,40,0.06),0_1px_2px_rgba(16,24,40,0.04)]",
        className
      )}
    >
      {(title || action) && (
        <div className="flex items-start justify-between gap-3 border-b border-gray-100 px-5 py-4">
          <div className="min-w-0">
            {title ? (
              <h2 className="text-[15px] font-semibold text-gray-900">{title}</h2>
            ) : null}
            {description ? (
              <p className="mt-0.5 text-xs text-gray-500">{description}</p>
            ) : null}
          </div>
          {action !== undefined ? (
            action
          ) : (
            <button
              type="button"
              className="rounded-md p-1 text-gray-400 hover:bg-gray-50 hover:text-gray-600"
              aria-label="More"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
          )}
        </div>
      )}
      <div className={cn("p-5", contentClassName)}>{children}</div>
    </div>
  );
}

/** Top-row metric card: label, value, change pill, progress bar */
export function DashboardMetricCard({
  title,
  value,
  change,
  changePositive = true,
  progress = 0,
  accent = "#436CF4",
  onClick,
}: {
  title: string;
  value: string | number;
  change?: string;
  changePositive?: boolean;
  /** 0–100 */
  progress?: number;
  accent?: string;
  onClick?: () => void;
}) {
  const clamped = Math.max(0, Math.min(100, progress));
  const Wrapper = onClick ? "button" : "div";

  return (
    <Wrapper
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={cn(
        "flex w-full flex-col rounded-xl border border-gray-100 bg-white p-5 text-left shadow-[0_1px_3px_rgba(16,24,40,0.06),0_1px_2px_rgba(16,24,40,0.04)]",
        onClick && "transition-shadow hover:shadow-md"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium text-gray-500">{title}</p>
        {change ? (
          <span
            className={cn(
              "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold",
              changePositive
                ? "bg-emerald-50 text-emerald-700"
                : "bg-rose-50 text-rose-700"
            )}
          >
            {change}
          </span>
        ) : null}
      </div>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-gray-900">
        {value}
      </p>
      <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
        <div
          className="h-full rounded-full transition-all"
          style={{ width: `${clamped}%`, backgroundColor: accent }}
        />
      </div>
    </Wrapper>
  );
}

/** Bottom-style card with brand icon + value + meta row */
export function DashboardIconStatCard({
  title,
  value,
  icon: Icon,
  accent = "#436CF4",
  meta,
  onClick,
}: {
  title: string;
  value: string | number;
  icon: React.ComponentType<{ className?: string; style?: CSSProperties }>;
  accent?: string;
  meta?: Array<{ label: string; value: string }>;
  onClick?: () => void;
}) {
  const Wrapper = onClick ? "button" : "div";

  return (
    <Wrapper
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={cn(
        "flex w-full flex-col rounded-xl border border-gray-100 bg-white p-5 text-left shadow-[0_1px_3px_rgba(16,24,40,0.06),0_1px_2px_rgba(16,24,40,0.04)]",
        onClick && "transition-shadow hover:shadow-md"
      )}
    >
      <div
        className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl"
        style={{ backgroundColor: `${accent}14` }}
      >
        <Icon className="h-5 w-5" style={{ color: accent }} />
      </div>
      <p className="text-sm font-medium text-gray-500">{title}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight text-gray-900">
        {value}
      </p>
      {meta && meta.length > 0 ? (
        <div className="mt-4 flex divide-x divide-gray-100 border-t border-gray-100 pt-3">
          {meta.map((item) => (
            <div key={item.label} className="flex-1 px-3 first:pl-0 last:pr-0">
              <p className="text-[11px] uppercase tracking-wide text-gray-400">
                {item.label}
              </p>
              <p className="mt-0.5 text-sm font-semibold text-gray-700">
                {item.value}
              </p>
            </div>
          ))}
        </div>
      ) : null}
    </Wrapper>
  );
}
