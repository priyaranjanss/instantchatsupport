/**
 * The published support promise: when the ICS team answers, in IST, and how fast.
 * Nothing here has a default value. The page stays hidden until a super admin
 * fills it in, so the site never states hours the team has not committed to.
 */

export type SupportPromise = {
  enabled: boolean;
  /** 0 = Sunday … 6 = Saturday. */
  days: number[];
  /** "HH:MM", 24-hour, IST. */
  start: string;
  end: string;
  /** Longest wait for a first reply inside the window, in hours. */
  firstReplyHours: number;
  /** When a message sent outside the window is answered, e.g. "by 11:00 am the next working day". */
  outsideHours: string;
  /** Optional extra commitments, one per line. */
  extra: string;
};

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;

export type PromiseValidation = { ok: true; value: SupportPromise } | { ok: false; error: string };

export function validateSupportPromise(input: unknown): PromiseValidation {
  const body = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const days = Array.isArray(body.days)
    ? [...new Set(body.days.filter((d): d is number => Number.isInteger(d) && (d as number) >= 0 && (d as number) <= 6))].sort()
    : [];
  const start = typeof body.start === "string" ? body.start.trim() : "";
  const end = typeof body.end === "string" ? body.end.trim() : "";
  const firstReplyHours = Number(body.firstReplyHours);
  const value: SupportPromise = {
    enabled: body.enabled === true,
    days,
    start,
    end,
    firstReplyHours,
    outsideHours: typeof body.outsideHours === "string" ? body.outsideHours.trim().slice(0, 200) : "",
    extra: typeof body.extra === "string" ? body.extra.trim().slice(0, 1000) : "",
  };
  if (!value.enabled) return { ok: true, value };
  if (days.length === 0) return { ok: false, error: "Pick at least one day" };
  if (!TIME.test(start) || !TIME.test(end)) return { ok: false, error: "Times must be HH:MM, 24-hour" };
  if (minutes(end) <= minutes(start)) return { ok: false, error: "The window must end after it starts" };
  if (!Number.isFinite(firstReplyHours) || firstReplyHours <= 0 || firstReplyHours > 72) {
    return { ok: false, error: "First reply time must be between 0 and 72 hours" };
  }
  if (!value.outsideHours) return { ok: false, error: "Say when messages sent outside the window are answered" };
  return { ok: true, value };
}

/** The stored value, or null when it is missing, invalid or switched off. */
export function publishedPromise(stored: unknown): SupportPromise | null {
  const result = validateSupportPromise(stored);
  return result.ok && result.value.enabled ? result.value : null;
}

function minutes(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

export function formatTime(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  const suffix = h >= 12 ? "pm" : "am";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, "0")} ${suffix}`;
}

/** "Monday to Saturday", "Monday, Wednesday and Friday", "Every day". */
export function formatDays(days: number[]): string {
  const sorted = [...days].sort();
  if (sorted.length === 7) return "Every day";
  const contiguous = sorted.length > 2 && sorted.every((d, i) => i === 0 || d === sorted[i - 1] + 1);
  if (contiguous) return `${DAY_NAMES[sorted[0]]} to ${DAY_NAMES[sorted[sorted.length - 1]]}`;
  const names = sorted.map((d) => DAY_NAMES[d]);
  return names.length <= 1 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

export function formatReplyTime(hours: number): string {
  if (hours < 1) return `${Math.round(hours * 60)} minutes`;
  return hours === 1 ? "1 hour" : `${hours} hours`;
}

/** Whether a moment falls inside the window, judged in IST (UTC+5:30, no daylight saving). */
export function isWithinWindow(promise: SupportPromise, now: Date = new Date()): boolean {
  const ist = new Date(now.getTime() + 330 * 60_000);
  const day = ist.getUTCDay();
  const minute = ist.getUTCHours() * 60 + ist.getUTCMinutes();
  return promise.days.includes(day) && minute >= minutes(promise.start) && minute < minutes(promise.end);
}
