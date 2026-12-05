"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  FileCode2,
  FlaskConical,
  GitBranch,
  ShieldCheck,
  TerminalSquare,
} from "lucide-react";
import type { TerminalLine } from "@/components/marketing/motion";

/**
 * The hero's workspace preview: an editor pane over a live test run, with a pipeline rail
 * and two floating read-outs that follow the run. It replays the same scripted session the
 * plain terminal used, so every word on screen comes from `lines`. Purely illustrative.
 */

/** Unchanged between the starter and the reference solution, so nothing is given away. */
const SOURCE: Array<{ n: number; code: string }> = [
  { n: 4, code: "contract ConsinzoToken {" },
  { n: 5, code: "    string public name;" },
  { n: 6, code: "    string public symbol;" },
  { n: 7, code: "    uint8 public constant decimals = 18;" },
  { n: 8, code: "    uint256 public totalSupply;" },
  { n: 9, code: "    address public owner;" },
  { n: 10, code: "" },
  { n: 11, code: "    mapping(address => uint256) public balanceOf;" },
];

const TOKEN =
  /(\/\/.*$)|("[^"]*")|\b(contract|function|public|external|constant|mapping|event|indexed|returns|memory|emit|require)\b|\b(string|uint8|uint256|address|bool)\b|\b(\d+)\b|\b([A-Z][A-Za-z0-9]*)\b/g;

function highlight(code: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  let last = 0;
  for (const m of code.matchAll(TOKEN)) {
    const at = m.index ?? 0;
    if (at > last) out.push(code.slice(last, at));
    const cls = m[1]
      ? "text-zinc-600"
      : m[2]
        ? "text-amber-200"
        : m[3]
          ? "text-violet-300"
          : m[4]
            ? "text-cyan-300"
            : m[5]
              ? "text-amber-200"
              : "text-emerald-200";
    out.push(
      <span key={at} className={cls}>
        {m[0]}
      </span>
    );
    last = at + m[0].length;
  }
  if (last < code.length) out.push(code.slice(last));
  return out;
}

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true
  );
}

const PASS = "[PASS] ";
const SCORE_PARTS = ["correctness", "invariants", "efficiency", "quality"];
const STAGES = [
  { label: "Compile", icon: FileCode2 },
  { label: "Public tests", icon: FlaskConical },
  { label: "Hidden suite", icon: GitBranch },
  { label: "Verified", icon: ShieldCheck },
];

function Row({ line, fresh }: { line: TerminalLine; fresh: boolean }) {
  const enter = fresh ? "cz-console-row" : "";
  if (line.tone === "cmd") {
    return (
      <div className={`${enter} text-white`}>
        <span className="cz-console-prompt">❯ </span>
        {line.text}
      </div>
    );
  }
  if (line.text.startsWith(PASS)) {
    return (
      <div className={`${enter} flex items-center gap-2.5`}>
        <span className="cz-console-pass">PASS</span>
        <span className="min-w-0 flex-1 truncate text-zinc-200">
          {line.text.slice(PASS.length)}
        </span>
        <Check aria-hidden className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
      </div>
    );
  }
  if (line.tone === "ok") {
    return <div className={`${enter} cz-console-verified`}>{line.text}</div>;
  }
  if (line.tone === "accent") {
    return <div className={`${enter} text-cyan-300`}>{line.text}</div>;
  }
  return (
    <div className={`${enter} ${line.tone === "fail" ? "text-rose-400" : "text-zinc-500"}`}>
      {line.text}
    </div>
  );
}

export function HeroConsole({ lines, title }: { lines: TerminalLine[]; title: string }) {
  const [count, setCount] = useState(lines.length);
  const [typed, setTyped] = useState("");
  const [animated, setAnimated] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const logRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    setAnimated(true);
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const wait = (ms: number) =>
      new Promise<void>((resolve) => {
        timer = setTimeout(resolve, ms);
      });

    (async () => {
      while (!cancelled) {
        setCount(0);
        setTyped("");
        await wait(500);
        for (let i = 0; i < lines.length && !cancelled; i++) {
          const line = lines[i]!;
          if (line.tone === "cmd") {
            for (let c = 1; c <= line.text.length && !cancelled; c++) {
              setTyped(line.text.slice(0, c));
              await wait(30);
            }
            await wait(340);
            setTyped("");
          } else {
            await wait(line.text.startsWith(PASS) ? 300 : 460);
          }
          setCount(i + 1);
        }
        await wait(5200);
      }
    })();

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [lines]);

  // Keep the newest output in view when the log is taller than its pane.
  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [count, typed]);

  // Pointer tilt, written straight to CSS variables so moving the mouse never re-renders.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el || prefersReducedMotion() || !window.matchMedia?.("(pointer: fine)").matches) return;
    let frame = 0;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        el.style.setProperty("--cz-ry", `${(x * 7).toFixed(2)}deg`);
        el.style.setProperty("--cz-rx", `${(-y * 6).toFixed(2)}deg`);
        el.style.setProperty("--cz-gx", `${((x + 0.5) * 100).toFixed(1)}%`);
        el.style.setProperty("--cz-gy", `${((y + 0.5) * 100).toFixed(1)}%`);
      });
    };
    const onLeave = () => {
      cancelAnimationFrame(frame);
      el.style.setProperty("--cz-ry", "0deg");
      el.style.setProperty("--cz-rx", "0deg");
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  const run = useMemo(() => {
    const shown = lines.slice(0, count);
    const total = lines.filter((l) => l.text.startsWith(PASS)).length;
    const passed = shown.filter((l) => l.text.startsWith(PASS)).length;
    const cmds = shown.filter((l) => l.tone === "cmd").length;
    const firstPass = lines.findIndex((l) => l.text.startsWith(PASS));
    const done = count >= lines.length;
    // 0 compile, 1 public tests, 2 hidden suite, 3 verified, 4 everything finished
    const stage = done ? 4 : cmds >= 2 ? 2 : firstPass >= 0 && count >= firstPass ? 1 : 0;
    const scored = cmds >= 2 && count >= lines.length - 1;
    return { total, passed, stage, scored, done };
  }, [lines, count]);

  const typingLine = count < lines.length && lines[count]?.tone === "cmd";
  const ring = 2 * Math.PI * 15;
  const ratio = run.total ? run.passed / run.total : 0;

  return (
    <div ref={wrapRef} className="cz-console-wrap">
      <div className="cz-console text-left">
        {/* window bar */}
        <div className="flex items-center gap-3 border-b border-white/10 bg-white/[0.03] px-4 py-2.5">
          <span className="flex shrink-0 gap-1.5" aria-hidden>
            <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-300/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
          </span>
          <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-zinc-500">
            {title}
          </span>
          <span className="hidden shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-black/30 px-2 py-0.5 font-mono text-[10px] text-zinc-300 sm:inline-flex">
            <span
              className={`h-1.5 w-1.5 rounded-full ${run.done ? "bg-emerald-400" : "cz-console-live"}`}
            />
            solc 0.8.28
          </span>
        </div>

        {/* editor */}
        <div className="relative hidden border-b border-white/10 sm:block" aria-hidden>
          <div className="flex items-center gap-1 border-b border-white/[0.06] px-2 pt-1.5 font-mono text-[11px]">
            <span className="cz-console-tab is-active">
              <FileCode2 className="h-3 w-3 text-cyan-300" />
              ConsinzoToken.sol
            </span>
            <span className="cz-console-tab">
              <FlaskConical className="h-3 w-3" />
              ConsinzoToken.t.sol
            </span>
          </div>
          <div className="cz-console-code relative overflow-hidden py-2.5 font-mono text-[11.5px] leading-[1.65]">
            <span className="cz-console-scan" />
            {SOURCE.map((l) => (
              <div key={l.n} className="flex whitespace-pre">
                <span className="w-10 shrink-0 select-none pr-3 text-right text-zinc-700">
                  {l.n}
                </span>
                <span className="text-zinc-300">{highlight(l.code)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* test run */}
        <div className="flex items-center gap-2 px-4 pt-3 font-mono text-[10px] uppercase tracking-[0.16em] text-zinc-500">
          <TerminalSquare aria-hidden className="h-3.5 w-3.5 text-cyan-300" />
          Terminal
          <span className="ml-auto inline-flex items-center gap-1.5 normal-case tracking-normal text-zinc-400">
            <svg viewBox="0 0 36 36" className="h-4 w-4 -rotate-90">
              <circle
                cx="18"
                cy="18"
                r="15"
                fill="none"
                stroke="rgba(255,255,255,0.1)"
                strokeWidth="4"
              />
              <circle
                cx="18"
                cy="18"
                r="15"
                fill="none"
                stroke="url(#czRing)"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={ring}
                strokeDashoffset={ring * (1 - ratio)}
                style={{ transition: "stroke-dashoffset 0.5s cubic-bezier(0.2, 0.8, 0.2, 1)" }}
              />
              <defs>
                <linearGradient id="czRing" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#22d3ee" />
                  <stop offset="1" stopColor="#34d399" />
                </linearGradient>
              </defs>
            </svg>
            {run.passed}/{run.total} passing
          </span>
        </div>
        <div
          ref={logRef}
          role="img"
          aria-label={`Example test run: ${lines.map((l) => l.text).join(". ")}`}
          className="cz-console-log h-[21rem] space-y-[3px] overflow-hidden px-4 pb-4 pt-2 sm:h-[18.75rem] font-mono text-[12px] leading-relaxed sm:text-[12.5px]"
        >
          {lines.slice(0, count).map((l, i) => (
            <Row key={i} line={l} fresh={animated} />
          ))}
          {count < lines.length ? (
            <div className="text-white">
              {typingLine ? <span className="cz-console-prompt">❯ </span> : null}
              {typed}
              <span className="cz-caret" />
            </div>
          ) : (
            <div className="text-white">
              <span className="cz-console-prompt">❯ </span>
              <span className="cz-caret" />
            </div>
          )}
        </div>

        {/* pipeline rail */}
        <ol className="grid grid-cols-4 border-t border-white/10 bg-black/25" aria-hidden>
          {STAGES.map((s, i) => {
            const state = run.stage > i ? "is-done" : run.stage === i ? "is-active" : "";
            return (
              <li key={s.label} className={`cz-console-stage ${state}`}>
                <span className="cz-console-stage-dot">
                  {run.stage > i ? (
                    <Check className="h-2.5 w-2.5" />
                  ) : (
                    <s.icon className="h-2.5 w-2.5" />
                  )}
                </span>
                <span className="truncate">{s.label}</span>
              </li>
            );
          })}
        </ol>
      </div>

      {/* floating read-outs */}
      <div className="cz-console-float hidden w-44 flex-col lg:flex" aria-hidden>
        <span className="flex w-full items-center justify-between text-[10px] uppercase tracking-[0.14em] text-zinc-400">
          Score
          <ShieldCheck
            className={`h-3.5 w-3.5 ${run.done ? "text-emerald-400" : "text-zinc-600"}`}
          />
        </span>
        <span className="mt-2 grid w-full gap-1.5">
          {SCORE_PARTS.map((part, i) => (
            <span
              key={part}
              className="flex items-center gap-2 font-mono text-[10px] text-zinc-400"
            >
              <span className="w-[4.6rem] shrink-0">{part}</span>
              <span className="h-1 flex-1 overflow-hidden rounded-full bg-white/10">
                <span
                  className="cz-console-bar block h-full rounded-full"
                  style={{
                    transform: `scaleX(${run.scored ? 1 : 0})`,
                    transitionDelay: run.scored ? `${i * 130}ms` : "0ms",
                  }}
                />
              </span>
            </span>
          ))}
        </span>
      </div>
    </div>
  );
}
