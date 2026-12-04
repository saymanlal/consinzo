"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, CheckCircle2, Cpu, Gauge, Lock, ShieldCheck } from "lucide-react";

interface ExecutionSample {
  id: string;
  slug: string;
  tabLabel: string;
  toolchain: string;
  vmTarget: string;
  runtimeMs: string;
  gasMetric: string;
  invariantTitle: string;
  checks: Array<{ name: string; visibility: "Public" | "Hidden"; detail: string }>;
  weights: Array<{ label: string; pct: number; color: string }>;
}

const SAMPLES: ExecutionSample[] = [
  {
    id: "erc20",
    slug: "erc20-token-vault",
    tabLabel: "ERC-20 Vault",
    toolchain: "solc 0.8.28",
    vmTarget: "EVM Isolation",
    runtimeMs: "148 ms",
    gasMetric: "54,210 gas",
    invariantTitle: "Token Supply & Allowance Conservation",
    checks: [
      { name: "mint & burn conservation", visibility: "Public", detail: "totalSupply() == sum(balances)" },
      { name: "transferFrom spender cap", visibility: "Public", detail: "allowance[owner][spender] -= amount" },
      { name: "zero-address & overflow guard", visibility: "Hidden", detail: "revert on address(0) recipient" },
      { name: "maxUint infinite approval", visibility: "Hidden", detail: "unchanged allowance when type(uint256).max" },
    ],
    weights: [
      { label: "Correctness", pct: 40, color: "#22d3ee" },
      { label: "Security Invariants", pct: 30, color: "#8b5cf6" },
      { label: "Gas Efficiency", pct: 20, color: "#34d399" },
      { label: "Code Hygiene", pct: 10, color: "#f59e0b" },
    ],
  },
  {
    id: "security",
    slug: "reentrancy-vault-defense",
    tabLabel: "Reentrancy Audit",
    toolchain: "solc 0.8.28",
    vmTarget: "Adversarial Attacker VM",
    runtimeMs: "194 ms",
    gasMetric: "61,840 gas",
    invariantTitle: "Checks-Effects-Interactions Lock",
    checks: [
      { name: "reproduce recursive drain", visibility: "Public", detail: "ExploitContract.attack() drains vault" },
      { name: "state update before call", visibility: "Hidden", detail: "balances[msg.sender] = 0 pre-call" },
      { name: "reentrancy slot mutex", visibility: "Hidden", detail: "nested withdraw() reverts atomically" },
      { name: "balance conservation", visibility: "Hidden", detail: "vault.balance >= sum(userDeposits)" },
    ],
    weights: [
      { label: "Exploit Proof", pct: 35, color: "#f43f5e" },
      { label: "Security Invariants", pct: 35, color: "#8b5cf6" },
      { label: "Gas Efficiency", pct: 20, color: "#34d399" },
      { label: "Code Hygiene", pct: 10, color: "#f59e0b" },
    ],
  },
  {
    id: "near",
    slug: "near-counter-contract",
    tabLabel: "NEAR Contract",
    toolchain: "TypeScript VM",
    vmTarget: "NEAR Runtime",
    runtimeMs: "112 ms",
    gasMetric: "3.8 TGas",
    invariantTitle: "Deterministic State & Access Control",
    checks: [
      { name: "view & change state roundtrip", visibility: "Public", detail: "get_num() matches increment()" },
      { name: "underflow guard on decrement", visibility: "Public", detail: "floor invariant val >= 0" },
      { name: "predecessor signer check", visibility: "Hidden", detail: "env.predecessorAccountId() enforced" },
      { name: "serialization boundary", visibility: "Hidden", detail: "deterministic JSON state snapshot" },
    ],
    weights: [
      { label: "Correctness", pct: 45, color: "#34d399" },
      { label: "Security Invariants", pct: 25, color: "#8b5cf6" },
      { label: "Execution Budget", pct: 20, color: "#22d3ee" },
      { label: "Code Hygiene", pct: 10, color: "#f59e0b" },
    ],
  },
];

/**
 * Architectural Web3 Verification Matrix for the Hero showcase:
 * replaces cookie-cutter mock terminal boxes with real toolchain stages, hidden invariant checks, and scoring breakdown.
 */
export function HeroExecutionMatrix() {
  const [selectedId, setSelectedId] = useState<string>("erc20");
  const active = SAMPLES.find((s) => s.id === selectedId) ?? SAMPLES[0]!;

  return (
    <div className="overflow-hidden rounded-2xl border border-white/15 bg-[#0c0d13] shadow-[0_24px_80px_-20px_rgba(34,211,238,0.2)]">
      {/* Top Interactive Contract Track Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-white/[0.02] px-4 py-3">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Verification track">
          {SAMPLES.map((sample) => {
            const selected = sample.id === active.id;
            return (
              <button
                key={sample.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setSelectedId(sample.id)}
                className={`cz-focus cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                  selected
                    ? "bg-white text-zinc-950"
                    : "border border-white/10 text-zinc-400 hover:border-white/25 hover:text-white"
                }`}
              >
                {sample.tabLabel}
              </button>
            );
          })}
        </div>

        <span
          data-code-block
          className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-300"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          {active.toolchain}
        </span>
      </div>

      {/* Telemetry Strip: Toolchain, VM, Latency, Gas */}
      <div className="grid grid-cols-3 divide-x divide-white/10 border-b border-white/10 bg-black/25 text-center sm:text-left">
        <div className="px-3.5 py-2.5">
          <div className="flex items-center justify-center gap-1 text-[10px] uppercase tracking-wider text-zinc-500 sm:justify-start">
            <Cpu className="h-3 w-3 text-cyan-300" />
            <span>Runtime</span>
          </div>
          <div data-code-block className="mt-0.5 truncate font-mono text-xs font-semibold text-white">
            {active.vmTarget}
          </div>
        </div>
        <div className="px-3.5 py-2.5">
          <div className="flex items-center justify-center gap-1 text-[10px] uppercase tracking-wider text-zinc-500 sm:justify-start">
            <Gauge className="h-3 w-3 text-violet-300" />
            <span>Gas Ceiling</span>
          </div>
          <div data-code-block className="mt-0.5 truncate font-mono text-xs font-semibold text-white">
            {active.gasMetric}
          </div>
        </div>
        <div className="px-3.5 py-2.5">
          <div className="flex items-center justify-center gap-1 text-[10px] uppercase tracking-wider text-zinc-500 sm:justify-start">
            <ShieldCheck className="h-3 w-3 text-emerald-300" />
            <span>Verification</span>
          </div>
          <div data-code-block className="mt-0.5 truncate font-mono text-xs font-semibold text-emerald-300">
            {active.runtimeMs}
          </div>
        </div>
      </div>

      {/* Verification Assertion Checklist */}
      <div className="p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold text-white">{active.invariantTitle}</p>
          <span className="font-mono text-[10px] text-zinc-500">4 / 4 PASS</span>
        </div>

        <ul className="mt-3 space-y-2">
          {active.checks.map((chk) => (
            <li
              key={chk.name}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.025] px-3 py-2"
            >
              <div className="flex min-w-0 items-center gap-2">
                <CheckCircle2
                  className={`h-3.5 w-3.5 shrink-0 ${
                    chk.visibility === "Hidden" ? "text-violet-300" : "text-emerald-300"
                  }`}
                />
                <span className="truncate text-xs font-medium text-zinc-100">{chk.name}</span>
              </div>
              <div className="flex items-center gap-2">
                <code className="hidden rounded bg-black/50 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400 sm:inline">
                  {chk.detail}
                </code>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] ${
                    chk.visibility === "Hidden"
                      ? "border-violet-400/35 bg-violet-400/10 text-violet-200"
                      : "border-emerald-400/35 bg-emerald-400/10 text-emerald-200"
                  }`}
                >
                  {chk.visibility === "Hidden" && <Lock className="h-2.5 w-2.5" />}
                  {chk.visibility}
                </span>
              </div>
            </li>
          ))}
        </ul>

        {/* Server-Side Weighted Score Distribution Bar */}
        <div className="mt-4 rounded-xl border border-white/10 bg-black/35 p-3">
          <div className="flex items-center justify-between text-[11px] text-zinc-400">
            <span>Server Scoring Breakdown</span>
            <span className="font-mono font-semibold text-white">100 / 100 PTS</span>
          </div>
          <div className="mt-2 flex h-2 overflow-hidden rounded-full bg-white/10">
            {active.weights.map((w) => (
              <div
                key={w.label}
                style={{ width: `${w.pct}%`, backgroundColor: w.color }}
                title={`${w.label}: ${w.pct}%`}
              />
            ))}
          </div>
          <div className="mt-2 flex flex-wrap gap-x-3.5 gap-y-1 text-[10px] text-zinc-400">
            {active.weights.map((w) => (
              <span key={w.label} className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: w.color }} />
                <span>
                  {w.label} ({w.pct}%)
                </span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Action Footer */}
      <div className="flex items-center justify-between gap-3 border-t border-white/10 bg-white/[0.02] px-4 py-3">
        <span data-code-block className="truncate font-mono text-[11px] text-zinc-500">
          {active.slug}
        </span>
        <Link
          href={`/workspace/${active.slug}`}
          className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-cyan-300 hover:text-cyan-200"
        >
          <span>Open Workspace</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
