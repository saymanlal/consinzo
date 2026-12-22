"use client";

import React from "react";
import { CalendarDays, Flame, Trophy, Zap } from "lucide-react";
import {
  layoutActivityGrid,
  utcDayKey,
  type ActivityCalendar,
  type ActivityCell,
} from "@/lib/activity";
import { useI18n } from "@/i18n/client";

const CELL = 11;
const GAP = 3;
const STEP = CELL + GAP;
/** Extra space between one month's block and the next. */
const MONTH_GAP = 10;
const LEFT = 30;
const TOP = 18;
/** Empty to busiest, one hue. */
const LEVELS = ["rgba(255,255,255,0.09)", "#3b2a6b", "#5b3fb0", "#7c5cf0", "#b9a6ff"];
/** Rows that get a weekday name (0 is Sunday). */
const WEEKDAY_ROWS = [1, 3, 5];
/** A Sunday, so adding a row index gives a date on that weekday. */
const WEEK_START = Date.UTC(2024, 0, 7);
const DAY_MS = 86_400_000;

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
function layoutMonths(
  weeks: ActivityCell[][],
  monthLabel: (dayKey: string) => string
): { blocks: MonthBlock[]; width: number } {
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
          label: monthLabel(cell.key),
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
  const { t, rich, number, date } = useI18n();
  const now = Date.now();
  const { blocks, width } = layoutMonths(layoutActivityGrid(calendar, now).weeks, (dayKey) =>
    date(`${dayKey}T00:00:00Z`, { month: "short", timeZone: "UTC" })
  );
  const describe = (key: string, count: number): string => {
    const day = date(`${key}T00:00:00Z`, {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    });
    return count === 0
      ? t("dashboard.activity.cell.none", { date: day })
      : t("dashboard.activity.cell.some", { count, date: day });
  };
  const current = streak?.currentDays ?? 0;
  const longest = streak?.longestDays ?? 0;
  const doneToday = (calendar.days[utcDayKey(now)] ?? 0) > 0;
  const height = TOP + 7 * STEP;

  const status = !owner
    ? null
    : doneToday
      ? { tone: "text-violet-200", text: t("dashboard.activity.status.done") }
      : current > 0
        ? { tone: "text-amber-200", text: t("dashboard.activity.status.keep") }
        : { tone: "text-zinc-400", text: t("dashboard.activity.status.start") };

  const stats = [
    {
      icon: Flame,
      label: t("dashboard.activity.stat.current"),
      value: t("dashboard.activity.days", { count: current }),
      hot: current > 0,
    },
    {
      icon: Trophy,
      label: t("dashboard.activity.stat.longest"),
      value: t("dashboard.activity.days", { count: longest }),
      hot: false,
    },
    {
      icon: CalendarDays,
      label: t("dashboard.activity.stat.activeDays"),
      value: number(calendar.activeDays),
      hot: false,
    },
    { icon: Zap, label: t("dashboard.activity.stat.passes"), value: number(calendar.total), hot: false },
  ];

  return (
    <section aria-label={t("dashboard.activity.aria")} className={`cz-pf-section ${inset ? "px-5 sm:px-6" : ""} ${className}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="cz-pf-h2">
          {rich("dashboard.activity.heading", {
            note: (chunks) => <span className="cz-pf-h2-note">{chunks}</span>,
          })}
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
          aria-label={t("dashboard.activity.summary", { total: calendar.total, days: calendar.activeDays })}
          className="block"
        >
          {WEEKDAY_ROWS.map((row) => (
            <text key={row} x={0} y={TOP + row * STEP + 9} className="fill-zinc-500 text-[10px]">
              {date(WEEK_START + row * DAY_MS, { weekday: "short", timeZone: "UTC" })}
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
        <span>{t("dashboard.activity.caption")}</span>
        <span className="flex shrink-0 items-center gap-1" aria-hidden>
          {t("dashboard.activity.less")}
          {LEVELS.map((fill) => (
            <span key={fill} className="h-2.5 w-2.5 rounded-[3px]" style={{ background: fill }} />
          ))}
          {t("dashboard.activity.more")}
        </span>
      </div>
    </section>
  );
}
