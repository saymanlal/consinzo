"use client";

import React, { useEffect, useRef } from "react";
import { BrandMark } from "@/components/brand-logo";

export interface HeroSceneLogo {
  id: string;
  name: string;
  src: string;
}

/** Three orbits at different sizes, tilts and speeds; logos are dealt across them in turn. */
const ORBITS = [
  { d: 0.62, yaw: "0deg", tilt: "74deg", dur: "22s", reverse: false },
  { d: 0.82, yaw: "58deg", tilt: "68deg", dur: "30s", reverse: true },
  { d: 1, yaw: "-52deg", tilt: "72deg", dur: "38s", reverse: false },
];

/**
 * The hero's centrepiece: a cube that turns to show the four verbs (`faces`, already translated), inside three tilted
 * orbits of ecosystem logos. Pure CSS 3D; the pointer only leans the whole scene a little.
 * Decorative, so it is hidden from assistive technology.
 */
export function HeroScene({ logos, faces }: { logos: HeroSceneLogo[]; faces: string[] }) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!window.matchMedia?.("(hover: hover) and (pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    let px = 0;
    let py = 0;
    const paint = () => {
      frame = 0;
      el.style.setProperty("--sx", `${(px * 16).toFixed(2)}deg`);
      el.style.setProperty("--sy", `${(-py * 10).toFixed(2)}deg`);
    };
    const onMove = (e: PointerEvent) => {
      px = (e.clientX / window.innerWidth) * 2 - 1;
      py = (e.clientY / window.innerHeight) * 2 - 1;
      if (!frame) frame = requestAnimationFrame(paint);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
    };
  }, []);

  const perOrbit = ORBITS.map((_, o) => logos.filter((_, i) => i % ORBITS.length === o));

  return (
    <div ref={ref} className="cz-scene" aria-hidden>
      <div className="cz-scene-glow" />
      <div className="cz-scene-world">
        {ORBITS.map((orbit, o) => (
          <div
            key={o}
            className="cz-orbit-plane"
            style={
              { "--d": orbit.d, "--yaw": orbit.yaw, "--tilt": orbit.tilt } as React.CSSProperties
            }
          >
            <div
              className="cz-orbit-ring"
              style={
                {
                  "--dur": orbit.dur,
                  animationDirection: orbit.reverse ? "reverse" : "normal",
                } as React.CSSProperties
              }
            >
              {perOrbit[o]!.map((logo, i) => (
                <span
                  key={logo.id}
                  className="cz-orbit-sat"
                  style={
                    { "--pos": `${(360 / perOrbit[o]!.length) * i + o * 40}deg` } as React.CSSProperties
                  }
                >
                  <img src={logo.src} alt="" width={48} height={48} loading="eager" />
                </span>
              ))}
            </div>
          </div>
        ))}

        <div className="cz-cube-wrap">
          <div className="cz-cube">
            {faces.map((word, i) => (
              <span key={i} className="cz-cube-face">
                {word}
              </span>
            ))}
            <span className="cz-cube-face">
              <BrandMark className="text-white" />
            </span>
            <span className="cz-cube-face">
              <BrandMark className="text-white" />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
