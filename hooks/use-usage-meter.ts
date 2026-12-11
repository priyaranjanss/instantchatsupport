"use client";

import { useEffect, useState } from "react";

export type UsageMeterReading = {
  used: number;
  max: number;
  percentage: number;
};

const REFRESH_MS = 60_000;
let shared: { at: number; value: UsageMeterReading | null } | null = null;

/**
 * The month's AI replies, for the always-visible meter in the dashboard top bar.
 * Reads /api/limits (cached 15 s on the server), refreshes every minute while the
 * tab is visible, and shares one reading across page changes.
 */
export function useUsageMeter(enabled: boolean): UsageMeterReading | null {
  const [reading, setReading] = useState<UsageMeterReading | null>(shared?.value ?? null);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;

    const load = async () => {
      if (document.visibilityState === "hidden") return;
      if (shared && Date.now() - shared.at < REFRESH_MS / 2) {
        setReading(shared.value);
        return;
      }
      try {
        const response = await fetch("/api/limits", { cache: "no-store" });
        if (!response.ok) return;
        const data = await response.json();
        const ai = data?.aiResponse;
        const value: UsageMeterReading | null =
          ai && typeof ai.current === "number" && typeof ai.max === "number"
            ? { used: ai.current, max: ai.max, percentage: Number(ai.percentage) || 0 }
            : null;
        shared = { at: Date.now(), value };
        if (!cancelled) setReading(value);
      } catch {
        // The meter is a convenience: a failed read leaves the last value.
      }
    };

    void load();
    const timer = setInterval(load, REFRESH_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") void load();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [enabled]);

  return reading;
}
