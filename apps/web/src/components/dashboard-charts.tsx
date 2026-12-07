"use client";

import React, { useState } from "react";

/**
 * Small hand-built SVG charts for the dashboard. Colours come from --cz-series-* tokens
 * (validated for colour-blind separation in both themes); text always uses text inks and
 * every chart labels its values directly, so nothing is told by colour alone.
 */

interface Slice {
  label: string;
  value: number;
  color: string;
}

export function DonutChart({
  slices,
  emptyText,
  className = "",
}: {
  slices: Slice[];
  emptyText: string;
  className?: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const total = slices.reduce((a, s) => a + s.value, 0);
  const size = 132;
  const stroke = 16;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  // A 2px surface gap between segments.
  const gap = slices.filter((s) => s.value > 0).length > 1 ? 2 : 0;

  let offset = 0;
  const arcs = slices.map((s, i) => {
    const len = total > 0 ? (s.value / total) * c : 0;
    const arc = { ...s, i, dash: Math.max(0, len - gap), offset };
    offset += len;
    return arc;
  });

  const shown = hover === null ? null : slices[hover];

  return (
    <div className={`flex items-center gap-5 ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        role="img"
        aria-label={slices.map((s) => `${s.label}: ${s.value}`).join(", ")}
        className="shrink-0"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          className="stroke-zinc-100"
        />
        {total > 0 &&
          arcs.map((a) =>
            a.value > 0 ? (
              <circle
                key={a.label}
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke={a.color}
                strokeWidth={hover === a.i ? stroke + 3 : stroke}
                strokeDasharray={`${a.dash} ${c - a.dash}`}
                strokeDashoffset={-a.offset}
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
                onMouseEnter={() => setHover(a.i)}
                onMouseLeave={() => setHover(null)}
                style={{ transition: "stroke-width 120ms" }}
              >
                <title>{`${a.label}: ${a.value}`}</title>
              </circle>
            ) : null
          )}
        <text
          x="50%"
          y="47%"
          textAnchor="middle"
          className="fill-zinc-950 font-mono text-[22px] font-semibold"
        >
          {shown ? shown.value : total}
        </text>
        <text x="50%" y="62%" textAnchor="middle" className="fill-zinc-500 text-[10px]">
          {shown ? shown.label : "solved"}
        </text>
      </svg>
      {total === 0 ? (
        <p className="text-xs text-zinc-500">{emptyText}</p>
      ) : (
        <ul className="space-y-2 text-xs">
          {slices.map((s, i) => (
            <li
              key={s.label}
              className="flex items-center gap-2"
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
            >
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} />
              <span className="text-zinc-700">{s.label}</span>
              <span className="font-mono text-zinc-950">{s.value}</span>
              <span className="font-mono text-zinc-500">
                {total > 0 ? `${Math.round((s.value / total) * 100)}%` : ""}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const LEVEL_NAMES: Record<string, string> = {
  beginner: "Beginner",
  easy: "Easy",
  normal: "Normal",
  intermediate: "Intermediate",
  hard: "Hard",
  legend: "Legend",
};

const SHORT_LEVEL: Record<string, string> = {
  beginner: "Beginner",
  easy: "Easy",
  normal: "Normal",
  intermediate: "Interm.",
  hard: "Hard",
  legend: "Legend",
};

/** Vertical bars, one per level, in level order. One series, one colour. */
export function LevelBars({
  data,
  className = "",
}: {
  data: Array<{ level: string; count: number }>;
  className?: string;
}) {
  const max = Math.max(1, ...data.map((d) => d.count));
  return (
    <div className={className}>
      <div className="flex h-32 items-end gap-2 border-b border-zinc-200">
        {data.map((d) => (
          <div
            key={d.level}
            className="group relative flex h-full flex-1 flex-col items-center justify-end"
            title={`${LEVEL_NAMES[d.level] ?? d.level}: ${d.count}`}
          >
            <span className="mb-1 font-mono text-[10px] text-zinc-600">{d.count || ""}</span>
            <div
              className="w-full max-w-[28px] rounded-t-[4px] transition-opacity group-hover:opacity-80"
              style={{
                height: `${(d.count / max) * 100}%`,
                minHeight: d.count > 0 ? 3 : 0,
                background: "var(--cz-series-1)",
              }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex gap-2">
        {data.map((d) => (
          <span key={d.level} className="min-w-0 flex-1 text-center text-[9px] leading-tight text-zinc-500 sm:text-[10px]">
            {SHORT_LEVEL[d.level] ?? d.level}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Horizontal bars sorted by value, labelled directly. Shows the top five, the rest folded. */
export function RankedBars({
  data,
  emptyText,
  className = "",
}: {
  data: Array<{ label: string; value: number }>;
  emptyText: string;
  className?: string;
}) {
  if (data.length === 0) return <p className={`text-xs text-zinc-500 ${className}`}>{emptyText}</p>;
  const top = data.slice(0, 5);
  const rest = data.slice(5).reduce((a, d) => a + d.value, 0);
  const rows = rest > 0 ? [...top, { label: "Other", value: rest }] : top;
  const max = Math.max(1, ...rows.map((d) => d.value));
  return (
    <ul className={`space-y-2.5 ${className}`}>
      {rows.map((d) => (
        <li key={d.label} title={`${d.label}: ${d.value}`}>
          <div className="flex items-center justify-between text-xs">
            <span className="truncate text-zinc-700">{d.label}</span>
            <span className="font-mono text-zinc-950">{d.value}</span>
          </div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-zinc-100">
            <div
              className="h-full rounded-full"
              style={{ width: `${(d.value / max) * 100}%`, background: "var(--cz-series-1)" }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
