import { NextRequest, NextResponse } from "next/server";
import { assertCronAuthorized } from "@/lib/cron-auth";
import { loadSourceGroups, refreshSourceGroup } from "@/lib/knowledge-refresh.server";

/**
 * Cron Job: keeps web-page knowledge current.
 *
 * Every knowledge source added from a URL is re-read about once a day. If the
 * page text changed, its passages are rebuilt and re-embedded; if the page
 * could not be read, the old passages stay and the failure is noted on them.
 * Runs daily (see vercel.json); each run handles the sources checked longest ago.
 */

export const maxDuration = 300;

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_SOURCES_PER_RUN = 40;
const TIME_BUDGET_MS = 240_000;

export async function GET(request: NextRequest) {
  const authError = assertCronAuthorized(request);
  if (authError) return authError;

  const started = Date.now();
  const due = (await loadSourceGroups())
    .filter((g) => started - g.checkedAt > DAY_MS - 60 * 60 * 1000)
    .sort((a, b) => a.checkedAt - b.checkedAt)
    .slice(0, MAX_SOURCES_PER_RUN);

  const result = { checked: 0, updated: 0, unchanged: 0, failed: 0 };
  for (const group of due) {
    if (Date.now() - started > TIME_BUDGET_MS) break;
    result.checked++;
    result[await refreshSourceGroup(group)]++;
  }

  return NextResponse.json({ ok: true, ...result, due: due.length });
}
