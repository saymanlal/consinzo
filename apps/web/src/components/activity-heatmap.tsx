import React from "react";
import { CalendarDays, Flame, Trophy, Zap } from "lucide-react";
import { layoutActivityGrid, utcDayKey, type ActivityCalendar } from "@/lib/activity";

const CELL = 11;
const GAP = 3;
const STEP = CELL + GAP;
const LEFT = 26;
const TOP = 16;
/** Empty to busiest, in the platform's violet. */
const LEVELS = ["rgba(255,255,255,0.06)", "#3b1f7a", "#6d28d9", "#8b5cf6", "#c4b5fd"];
const WEEKDAYS: Array<[number, string]> = [
  [1, "Mon"],
  [3, "Wed"],
  [5, "Fri"],
];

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
 * A year of verified passes as a violet heatmap, with the streak beside it. Days are UTC so
 * the grid matches the streak the server computes. `owner` adds the keep-your-streak nudge.
 */
export function ActivityHeatmap({
  activity,
  streak,
  owner = false,
  className = "",
}: {
  activity?: ActivityCalendar | null;
  streak?: { currentDays: number; longestDays: number } | null;
  owner?: boolean;
  className?: string;
}) {
  const calendar = activity ?? { days: {}, total: 0, activeDays: 0 };
  const now = Date.now();
  const { weeks, months } = layoutActivityGrid(calendar, now);
  const current = streak?.currentDays ?? 0;
  const longest = streak?.longestDays ?? 0;
  const doneToday = (calendar.days[utcDayKey(now)] ?? 0) > 0;
  const width = LEFT + weeks.length * STEP;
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
    <section aria-label="Activity" className={`p-5 sm:p-6 ${className}`}>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
          <CalendarDays className="h-4 w-4 text-violet-300" />
          Activity
          <span className="font-normal text-zinc-500">last 12 months</span>
        </h2>
        {status ? <p className={`text-xs ${status.tone}`}>{status.text}</p> : null}
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {stats.map((s) => (
          <div
            key={s.label}
            className={`rounded-xl border px-3 py-2.5 ${
              s.hot ? "border-violet-400/40 bg-violet-500/10" : "border-white/10 bg-white/[0.03]"
            }`}
          >
            <dt className="flex items-center gap-1.5 text-[11px] text-zinc-400">
              <s.icon className={`h-3.5 w-3.5 ${s.hot ? "text-violet-300" : "text-zinc-500"}`} />
              {s.label}
            </dt>
            <dd className="mt-1 font-mono text-lg font-semibold text-white">{s.value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-4 overflow-x-auto pb-1">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          width={width}
          height={height}
          role="img"
          aria-label={`${calendar.total} verified passes on ${calendar.activeDays} days in the last 12 months`}
          className="block"
        >
          {months.map((m) => (
            <text
              key={m.week}
              x={LEFT + m.week * STEP}
              y={10}
              className="fill-zinc-500 text-[10px]"
            >
              {m.label}
            </text>
          ))}
          {WEEKDAYS.map(([row, label]) => (
            <text key={label} x={0} y={TOP + row * STEP + 9} className="fill-zinc-500 text-[10px]">
              {label}
            </text>
          ))}
          {weeks.map((column, w) =>
            column.map((cell, d) =>
              cell.future ? null : (
                <rect
                  key={cell.key}
                  x={LEFT + w * STEP}
                  y={TOP + d * STEP}
                  width={CELL}
                  height={CELL}
                  rx={3}
                  fill={LEVELS[cell.level]}
                  className="cz-heat-cell"
                >
                  <title>{describe(cell.key, cell.count)}</title>
                </rect>
              )
            )
          )}
        </svg>
      </div>

      <div className="mt-2 flex items-center justify-between gap-3 text-[11px] text-zinc-500">
        <span>Each square is a day (UTC). Only verified passes count.</span>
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
