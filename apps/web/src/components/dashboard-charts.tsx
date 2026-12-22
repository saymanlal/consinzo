"use client";

import React, { useState } from "react";
import { useI18n } from "@/i18n/client";
import type { MessageKey } from "@/i18n/types";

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
  const { t, number, list } = useI18n();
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
        aria-label={list(slices.map((s) => t("dashboard.charts.pair", { label: s.label, value: s.value })))}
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
                <title>{t("dashboard.charts.pair", { label: a.label, value: a.value })}</title>
              </circle>
            ) : null
          )}
        <text
          x="50%"
          y="47%"
          textAnchor="middle"
          className="fill-zinc-950 font-mono text-[22px] font-semibold"
        >
          {number(shown ? shown.value : total)}
        </text>
        <text x="50%" y="62%" textAnchor="middle" className="fill-zinc-500 text-[10px]">
          {shown ? shown.label : t("dashboard.charts.solved.center")}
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
              <span className="font-mono text-zinc-950">{number(s.value)}</span>
              <span className="font-mono text-zinc-500">
                {total > 0
                  ? number(Math.round((s.value / total) * 100) / 100, {
                      style: "percent",
                      maximumFractionDigits: 0,
                    })
                  : ""}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const LEVEL_NAMES: Record<string, MessageKey> = {
  beginner: "common.difficulty.beginner",
  easy: "common.difficulty.easy",
  normal: "common.difficulty.normal",
  intermediate: "common.difficulty.intermediate",
  hard: "common.difficulty.hard",
  legend: "common.difficulty.legend",
};

const SHORT_LEVEL: Record<string, MessageKey> = {
  beginner: "dashboard.charts.levelShort.beginner",
  easy: "dashboard.charts.levelShort.easy",
  normal: "dashboard.charts.levelShort.normal",
  intermediate: "dashboard.charts.levelShort.intermediate",
  hard: "dashboard.charts.levelShort.hard",
  legend: "dashboard.charts.levelShort.legend",
};

/** Vertical bars, one per level, in level order. One series, one colour. */
export function LevelBars({
  data,
  className = "",
}: {
  data: Array<{ level: string; count: number }>;
  className?: string;
}) {
  const { t, number } = useI18n();
  const max = Math.max(1, ...data.map((d) => d.count));
  const levelName = (level: string) => {
    const key = LEVEL_NAMES[level];
    return key ? t(key) : level;
  };
  const shortLevel = (level: string) => {
    const key = SHORT_LEVEL[level];
    return key ? t(key) : level;
  };
  return (
    <div className={className}>
      <div className="flex h-32 items-end gap-2 border-b border-zinc-200">
        {data.map((d) => (
          <div
            key={d.level}
            className="group relative flex h-full flex-1 flex-col items-center justify-end"
            title={t("dashboard.charts.pair", { label: levelName(d.level), value: d.count })}
          >
            <span className="mb-1 font-mono text-[10px] text-zinc-600">{d.count ? number(d.count) : ""}</span>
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
            {shortLevel(d.level)}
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
  const { t, number } = useI18n();
  if (data.length === 0) return <p className={`text-xs text-zinc-500 ${className}`}>{emptyText}</p>;
  const top = data.slice(0, 5);
  const rest = data.slice(5).reduce((a, d) => a + d.value, 0);
  const rows = rest > 0 ? [...top, { label: t("dashboard.charts.other"), value: rest }] : top;
  const max = Math.max(1, ...rows.map((d) => d.value));
  return (
    <ul className={`space-y-2.5 ${className}`}>
      {rows.map((d) => (
        <li key={d.label} title={t("dashboard.charts.pair", { label: d.label, value: d.value })}>
          <div className="flex items-center justify-between text-xs">
            <span className="truncate text-zinc-700">{d.label}</span>
            <span className="font-mono text-zinc-950">{number(d.value)}</span>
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
