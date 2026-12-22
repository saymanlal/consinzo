"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "@/i18n/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { DifficultyBadge } from "@/components/difficulty-badge";

export interface DeckChallenge {
  slug: string;
  title: string;
  description: string;
  ecosystem: string;
  language: string;
  difficulty: string;
  points: number;
  /** Translated "{points} pts · {language}" line. */
  metaLabel: string;
  /** Translated accessible name of this challenge's dot button. */
  showLabel: string;
}

/** Translated interface strings, supplied by the server page. */
export interface DeckLabels {
  carousel: string;
  start: string;
  previous: string;
  next: string;
}

const AUTO_ADVANCE_MS = 4500;

/**
 * A 3D deck: the selected challenge faces the visitor and the others fan out behind it on
 * both sides. Click a side card, use the arrows or the arrow keys to bring one forward.
 * It turns on its own until the visitor touches it.
 */
export function ChallengeDeck({
  challenges,
  labels,
}: {
  challenges: DeckChallenge[];
  labels: DeckLabels;
}) {
  const count = challenges.length;
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(true);
  const [paused, setPaused] = useState(false);

  const go = useCallback(
    (index: number) => {
      setAuto(false);
      setActive(((index % count) + count) % count);
    },
    [count]
  );

  useEffect(() => {
    if (!auto || paused || count < 2) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setActive((a) => (a + 1) % count), AUTO_ADVANCE_MS);
    return () => clearInterval(timer);
  }, [auto, paused, count]);

  if (count === 0) return null;

  return (
    <div
      role="group"
      aria-roledescription="carousel"
      aria-label={labels.carousel}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") go(active - 1);
        if (e.key === "ArrowRight") go(active + 1);
      }}
    >
      <div className="cz-deck">
        {challenges.map((c, i) => {
          // Shortest way round the ring, so the deck wraps instead of running out.
          let offset = i - active;
          if (offset > count / 2) offset -= count;
          if (offset < -count / 2) offset += count;
          const abs = Math.abs(offset);
          const isActive = offset === 0;
          return (
            <div
              key={c.slug}
              className={`cz-deck-item ${isActive ? "is-active" : ""} ${abs > 2 ? "is-hidden" : ""}`}
              style={{ "--o": offset, "--abs": abs, zIndex: 10 - abs } as React.CSSProperties}
              onClick={isActive ? undefined : () => go(i)}
              aria-hidden={!isActive}
            >
              <article className="cz-deck-face" inert={!isActive}>
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-[11px] text-zinc-300">
                      {c.ecosystem}
                    </span>
                    <DifficultyBadge difficulty={c.difficulty} surface="dark" />
                  </div>
                  <h3 className="mt-5 text-lg font-semibold leading-snug text-white">{c.title}</h3>
                  <p className="mt-2 line-clamp-4 text-sm leading-relaxed text-zinc-400">
                    {c.description}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-4">
                  <span className="font-mono text-xs text-zinc-400">{c.metaLabel}</span>
                  <Link href={`/workspace/${c.slug}`} className="cz-btn cz-btn-primary !px-3.5 !py-2 text-xs">
                    {labels.start}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex items-center justify-center gap-4">
        <button
          type="button"
          className="cz-deck-nav cz-focus"
          aria-label={labels.previous}
          onClick={() => go(active - 1)}
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div className="flex items-center gap-1.5">
          {challenges.map((c, i) => (
            <button
              key={c.slug}
              type="button"
              aria-label={c.showLabel}
              aria-current={i === active}
              className={`cz-deck-dot cz-focus ${i === active ? "is-active" : ""}`}
              onClick={() => go(i)}
            />
          ))}
        </div>
        <button
          type="button"
          className="cz-deck-nav cz-focus"
          aria-label={labels.next}
          onClick={() => go(active + 1)}
        >
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
