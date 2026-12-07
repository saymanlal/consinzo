"use client";

import { useEffect } from "react";

const SELECTOR = ".cz-card, .cz-surface";
/** Panels that hold a form stay flat, and so do ones too large to tilt comfortably. */
const TILTABLE_SURFACE = ".cz-surface:has(a):not(:has(input, textarea, select))";
const MAX_TILT_WIDTH = 620;
const MAX_TILT_HEIGHT = 560;
const MAX_TILT_DEG = 9;

/**
 * Feeds the pointer position to whichever tile is under it, as CSS variables: `--mx` / `--my`
 * place the spotlight and lit edge, `--rx` / `--ry` tilt the tile in 3D toward the pointer.
 * One delegated listener for the whole app, throttled to a frame, so no tile needs its own
 * handler and moving the mouse never re-renders React.
 */
export function CardFx() {
  useEffect(() => {
    if (!window.matchMedia?.("(hover: hover) and (pointer: fine)").matches) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let x = 0;
    let y = 0;
    let target: Element | null = null;
    let tilted: HTMLElement | null = null;

    const release = () => {
      if (!tilted) return;
      tilted.style.setProperty("--rx", "0deg");
      tilted.style.setProperty("--ry", "0deg");
      tilted = null;
    };

    const paint = () => {
      frame = 0;
      const card = target?.closest<HTMLElement>(SELECTOR) ?? null;
      if (card !== tilted) release();
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${Math.round(x - r.left)}px`);
      card.style.setProperty("--my", `${Math.round(y - r.top)}px`);

      if (reduceMotion || r.width > MAX_TILT_WIDTH || r.height > MAX_TILT_HEIGHT) return;
      const canTilt = card.classList.contains("cz-card")
        ? card.classList.contains("cz-card-hover")
        : card.matches(TILTABLE_SURFACE);
      if (!canTilt) return;

      // -1 … 1 from the centre of the tile; the edge nearest the pointer dips away.
      const px = ((x - r.left) / r.width) * 2 - 1;
      const py = ((y - r.top) / r.height) * 2 - 1;
      card.classList.add("cz-fx");
      card.style.setProperty("--ry", `${(px * MAX_TILT_DEG).toFixed(2)}deg`);
      card.style.setProperty("--rx", `${(-py * MAX_TILT_DEG).toFixed(2)}deg`);
      tilted = card;
    };
    const onMove = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      target = e.target instanceof Element ? e.target : null;
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const onLeave = () => {
      target = null;
      release();
    };

    document.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      document.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(frame);
    };
  }, []);

  return null;
}
