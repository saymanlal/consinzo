"use client";

import { useEffect } from "react";

const SELECTOR = ".cz-card, .cz-surface";

/**
 * Feeds the pointer position to whichever card is under it, as CSS variables the card's
 * spotlight and border glow read. One delegated listener for the whole app, throttled to a
 * frame, so no card needs its own handler and moving the mouse never re-renders React.
 */
export function CardFx() {
  useEffect(() => {
    if (!window.matchMedia?.("(hover: hover) and (pointer: fine)").matches) return;
    let frame = 0;
    let x = 0;
    let y = 0;
    let target: Element | null = null;

    const paint = () => {
      frame = 0;
      const card = target?.closest<HTMLElement>(SELECTOR);
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${Math.round(x - r.left)}px`);
      card.style.setProperty("--my", `${Math.round(y - r.top)}px`);
    };
    const onMove = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      target = e.target instanceof Element ? e.target : null;
      if (!frame) frame = requestAnimationFrame(paint);
    };

    document.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      document.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
    };
  }, []);

  return null;
}
