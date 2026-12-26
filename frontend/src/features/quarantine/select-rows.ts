import type { EmailRow } from "@/features/emails/email-rows";
import { matchesSearch } from "@/lib/domain/search";

export const PERIODS = ["all", "day", "week", "month"] as const;
export type Period = (typeof PERIODS)[number];

export const SORTS = ["newest", "oldest", "highest", "lowest"] as const;
export type Sort = (typeof SORTS)[number];

const DAY_MS = 24 * 60 * 60 * 1000;
const PERIOD_MS: Record<Exclude<Period, "all">, number> = {
  day: DAY_MS,
  week: 7 * DAY_MS,
  month: 30 * DAY_MS,
};

/** Missing values sort last whichever way the list runs. */
function compare(a: number | null, b: number | null, direction: 1 | -1): number {
  if (a === b) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return (a - b) * direction;
}

const time = (row: EmailRow) => (row.analyzedAt ? Date.parse(row.analyzedAt) : null);

const COMPARATORS: Record<Sort, (a: EmailRow, b: EmailRow) => number> = {
  newest: (a, b) => compare(time(a), time(b), -1),
  oldest: (a, b) => compare(time(a), time(b), 1),
  highest: (a, b) => compare(a.riskScore, b.riskScore, -1) || compare(time(a), time(b), -1),
  lowest: (a, b) => compare(a.riskScore, b.riskScore, 1) || compare(time(a), time(b), -1),
};

export function selectRows(
  rows: readonly EmailRow[],
  options: { query: string; period: Period; sort: Sort; now: number },
): EmailRow[] {
  const { query, period, sort, now } = options;
  const since = period === "all" ? null : now - PERIOD_MS[period];
  return rows
    .filter((row) => {
      const analyzed = time(row);
      const inPeriod = since === null || (analyzed !== null && analyzed >= since);
      return inPeriod && matchesSearch(query, row.subject, row.sender);
    })
    .sort(COMPARATORS[sort]);
}
