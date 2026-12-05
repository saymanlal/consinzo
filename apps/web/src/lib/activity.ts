/**
 * Activity calendar: verified passes per UTC day for the trailing year. Built from the same
 * timestamps the streak uses, so the heatmap and the streak can never disagree.
 */
export interface ActivityCalendar {
  /** `YYYY-MM-DD` (UTC) to number of verified passes that day. Days with none are absent. */
  days: Record<string, number>;
  /** Verified passes inside the window. */
  total: number;
  /** Distinct days with at least one pass inside the window. */
  activeDays: number;
}

export const ACTIVITY_WEEKS = 53;
const DAY_MS = 86_400_000;

export function utcDayKey(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

/** First day (a Sunday, UTC midnight) of the grid that ends in the week containing `nowMs`. */
export function activityWindowStart(nowMs = Date.now()): number {
  const now = new Date(nowMs);
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const weekStart = today - new Date(today).getUTCDay() * DAY_MS;
  return weekStart - (ACTIVITY_WEEKS - 1) * 7 * DAY_MS;
}

export function emptyActivityCalendar(): ActivityCalendar {
  return { days: {}, total: 0, activeDays: 0 };
}

export function buildActivityCalendar(timestamps: string[], nowMs = Date.now()): ActivityCalendar {
  const start = activityWindowStart(nowMs);
  const days: Record<string, number> = {};
  let total = 0;
  for (const ts of timestamps) {
    const ms = Date.parse(ts);
    if (!Number.isFinite(ms) || ms < start || ms > nowMs + DAY_MS) continue;
    const key = utcDayKey(ms);
    days[key] = (days[key] ?? 0) + 1;
    total += 1;
  }
  return { days, total, activeDays: Object.keys(days).length };
}

export interface ActivityCell {
  key: string;
  count: number;
  /** 0 (none) to 4 (busiest). */
  level: 0 | 1 | 2 | 3 | 4;
  future: boolean;
}

/** The calendar as week columns (Sunday first), with intensity levels relative to the busiest day. */
export function layoutActivityGrid(
  calendar: ActivityCalendar,
  nowMs = Date.now()
): { weeks: ActivityCell[][]; months: Array<{ week: number; label: string }> } {
  const start = activityWindowStart(nowMs);
  const todayKey = utcDayKey(nowMs);
  const max = Math.max(1, ...Object.values(calendar.days));
  const weeks: ActivityCell[][] = [];
  const months: Array<{ week: number; label: string }> = [];
  let lastMonth = -1;

  for (let w = 0; w < ACTIVITY_WEEKS; w++) {
    const column: ActivityCell[] = [];
    for (let d = 0; d < 7; d++) {
      const ms = start + (w * 7 + d) * DAY_MS;
      const key = utcDayKey(ms);
      const count = calendar.days[key] ?? 0;
      const level = count === 0 ? 0 : (Math.min(4, Math.ceil((count / max) * 4)) as 1 | 2 | 3 | 4);
      column.push({ key, count, level, future: key > todayKey });
    }
    const month = new Date(start + w * 7 * DAY_MS).getUTCMonth();
    if (month !== lastMonth) {
      // Skip a label that would collide with the previous one.
      const prev = months[months.length - 1];
      if (!prev || w - prev.week >= 3) {
        months.push({
          week: w,
          label: new Date(start + w * 7 * DAY_MS).toLocaleString("en-US", {
            month: "short",
            timeZone: "UTC",
          }),
        });
      }
      lastMonth = month;
    }
    weeks.push(column);
  }
  return { weeks, months };
}
