"use client";

import React, { useEffect, useRef, useState } from "react";

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true
  );
}

/** Fades and lifts its children into place the first time they scroll into view. */
export function Reveal({
  children,
  delay = 0,
  className = "",
  as: Tag = "div",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  as?: "div" | "section" | "li" | "article";
}) {
  const ref = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return React.createElement(
    Tag,
    {
      ref,
      className: `cz-reveal ${visible ? "is-visible" : ""} ${className}`,
      style: { "--cz-delay": `${delay}ms` } as React.CSSProperties,
    },
    children
  );
}

/** Counts up to `value` once visible. Renders the final value on the server and without motion. */
export function CountUp({
  value,
  suffix = "",
  duration = 1400,
}: {
  value: number;
  suffix?: string;
  duration?: number;
}) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion() || typeof IntersectionObserver === "undefined") return;
    // Timer-driven (not requestAnimationFrame) so a throttled or background tab still ends
    // on the true value instead of freezing part-way.
    let timer: ReturnType<typeof setInterval> | undefined;
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      const steps = Math.max(1, Math.round(duration / 32));
      let step = 0;
      setDisplay(0);
      timer = setInterval(() => {
        step += 1;
        const t = Math.min(1, step / steps);
        setDisplay(Math.round(value * (1 - Math.pow(1 - t, 3))));
        if (t >= 1) clearInterval(timer);
      }, 32);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      clearInterval(timer);
      setDisplay(value);
    };
  }, [value, duration]);

  return (
    <span ref={ref} className="tabular-nums">
      {display.toLocaleString("en-US")}
      {suffix}
    </span>
  );
}

export interface TerminalLine {
  text: string;
  tone?: "cmd" | "ok" | "fail" | "muted" | "accent";
}
