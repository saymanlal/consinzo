import React from "react";
import { CalendarDays, Flame, Trophy, Zap } from "lucide-react";
import {
  layoutActivityGrid,
  utcDayKey,
  type ActivityCalendar,
  type ActivityCell,
} from "@/lib/activity";

const CELL = 11;
const GAP = 3;
const STEP = CELL + GAP;
/** Extra space between one month's block and the next. */
const MONTH_GAP = 10;
const LEFT = 30;
const TOP = 18;
/** Empty to busiest, one hue. */
const LEVELS = ["rgba(255,255,255,0.09)", "#3b2a6b", "#5b3fb0", "#7c5cf0", "#b9a6ff"];
const WEEKDAYS: Array<[number, string]> = [
  [1, "Mon"],
  [3, "Wed"],
  [5, "Fri"],
];

interface MonthBlock {
  key: string;
  label: string;
  x: number;
  columns: number;
  cells: Array<{ key: string; count: number; level: number; column: number; row: number }>;
}

/**
 * Regroups the week columns into one block per calendar month, so months are visibly apart.
 * A week that straddles two months is split: each part sits in its own month's block.
 */
function layoutMonths(weeks: ActivityCell[][]): { blocks: MonthBlock[]; width: number } {
  const blocks: MonthBlock[] = [];
  let x = LEFT;
  let current: MonthBlock | null = null;
  let firstWeek = 0;
  weeks.forEach((column, w) => {
    column.forEach((cell, row) => {
      if (cell.future) return;
      const monthKey = cell.key.slice(0, 7);
      if (!current || current.key !== monthKey) {
        if (current) x += current.columns * STEP + MONTH_GAP;
        current = {
          key: monthKey,
          label: new Date(`${cell.key}T00:00:00Z`).toLocaleString("en-US", {
            month: "short",
            timeZone: "UTC",
          }),
          x,
          columns: 0,
          cells: [],
        };
        blocks.push(current);
        firstWeek = w;
      }
      const col = w - firstWeek;
      current.columns = Math.max(current.columns, col + 1);
      current.cells.push({ key: cell.key, count: cell.count, level: cell.level, column: col, row });
    });
  });
  const last = blocks[blocks.length - 1];
  return { blocks, width: last ? last.x + last.columns * STEP : LEFT };
}

function describe(key: string, count: number): string {
  const date = new Date(`${key}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
  return count === 0
    ? `No verified passes on ${date}`
    : `${count} verified ${count === 1 ? "pass" : "passes"} on ${date}`;
}

/**
 * A year of verified passes as a heatmap laid out month by month, with the streak above it. Days are UTC so
 * the grid matches the streak the server computes. `owner` adds the keep-your-streak nudge.
 */
export function ActivityHeatmap({
  activity,
  streak,
  owner = false,
  inset = true,
  className = "",
}: {
  activity?: ActivityCalendar | null;
  streak?: { currentDays: number; longestDays: number } | null;
  owner?: boolean;
  /** Side padding of its own; turn off when the parent already pads its sections. */
  inset?: boolean;
  className?: string;
}) {
  const calendar = activity ?? { days: {}, total: 0, activeDays: 0 };
  const now = Date.now();
  const { blocks, width } = layoutMonths(layoutActivityGrid(calendar, now).weeks);
  const current = streak?.currentDays ?? 0;
  const longest = streak?.longestDays ?? 0;
  const doneToday = (calendar.days[utcDayKey(now)] ?? 0) > 0;
  const height = TOP + 7 * STEP;

  const status = !owner
    ? null
    : doneToday
      ? { tone: "text-violet-200", text: "Today is counted. Streak safe." }
      : current > 0
        ? { tone: "text-amber-200", text: "Pass one challenge today to keep your streak." }
        : { tone: "text-zinc-400", text: "Pass a challenge today to start a streak." };

  const stats = [
    { icon: Flame, label: "Current streak", value: `${current}d`, hot: current > 0 },
    { icon: Trophy, label: "Longest streak", value: `${longest}d`, hot: false },
    { icon: CalendarDays, label: "Active days", value: String(calendar.activeDays), hot: false },
    { icon: Zap, label: "Passes this year", value: String(calendar.total), hot: false },
  ];

  return (
    <section aria-label="Activity" className={`cz-pf-section ${inset ? "px-5 sm:px-6" : ""} ${className}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="cz-pf-h2">
          Activity <span className="cz-pf-h2-note">last 12 months</span>
        </h2>
        {status ? <p className={`text-xs ${status.tone}`}>{status.text}</p> : null}
      </div>

      <dl className="cz-pf-stats mt-4">
        {stats.map((s) => (
          <div key={s.label}>
            <dt>
              <s.icon className={`h-3.5 w-3.5 ${s.hot ? "text-violet-300" : "text-zinc-500"}`} />
              {s.label}
            </dt>
            <dd>{s.value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-5 overflow-x-auto pb-2">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          width={width}
          height={height}
          role="img"
          aria-label={`${calendar.total} verified passes on ${calendar.activeDays} days in the last 12 months`}
          className="block"
        >
          {WEEKDAYS.map(([row, label]) => (
            <text key={label} x={0} y={TOP + row * STEP + 9} className="fill-zinc-500 text-[10px]">
              {label}
            </text>
          ))}
          {blocks.map((month) => (
            <g key={month.key} transform={`translate(${month.x} 0)`}>
              {/* A one-column month has no room for its name. */}
              {month.columns >= 2 && (
                <text x={0} y={10} className="fill-zinc-400 text-[10px] font-medium">
                  {month.label}
                </text>
              )}
              {month.cells.map((cell) => (
                <rect
                  key={cell.key}
                  x={cell.column * STEP}
                  y={TOP + cell.row * STEP}
                  width={CELL}
                  height={CELL}
                  rx={2.5}
                  fill={LEVELS[cell.level]}
                  className="cz-heat-cell"
                >
                  <title>{describe(cell.key, cell.count)}</title>
                </rect>
              ))}
            </g>
          ))}
        </svg>
      </div>

      <div className="mt-1 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11px] text-zinc-500">
        <span>One square per day (UTC), grouped by month. Only verified passes count.</span>
        <span className="flex shrink-0 items-center gap-1" aria-hidden>
          Less
          {LEVELS.map((fill) => (
            <span key={fill} className="h-2.5 w-2.5 rounded-[3px]" style={{ background: fill }} />
          ))}
          More
        </span>
      </div>
    </section>
  );
}
