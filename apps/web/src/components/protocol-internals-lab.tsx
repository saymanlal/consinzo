"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, GitBranch, ShieldAlert, XCircle } from "lucide-react";
import { Badge, Card } from "@consinzo/ui";

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function ProtocolInternalsLab() {
  // 1. PoS Consensus & Finality Simulator
  const [totalStake, setTotalStake] = useState(1000);
  const [attestingPct, setAttestingPct] = useState(70);
  const [offlinePct, setOfflinePct] = useState(10);

  const attestingStake = Math.round((totalStake * attestingPct) / 100);
  const supermajorityThreshold = Math.ceil((totalStake * 2) / 3);
  const finalized = attestingPct >= 67;
  const equivocatingPct = Math.max(0, 100 - attestingPct - offlinePct);
  const slashableEquivocation = equivocatingPct >= 34;

  // 2. Merkle Inclusion Proof Simulator (4 leaves)
  const [leaves, setLeaves] = useState([
    "alice:100",
    "bob:250",
    "carol:75",
    "dave:500",
  ]);
  const [verifyIndex, setVerifyIndex] = useState(0);
  const [tamperClaim, setTamperClaim] = useState("");
  const [merkleState, setMerkleState] = useState<{
    root: string;
    leafHashes: string[];
    proofValid: boolean;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function compute() {
      const leafHashes = await Promise.all(leaves.map((l) => sha256Hex(`leaf:${l}`)));
      const n01 = await sha256Hex(`node:${leafHashes[0]}:${leafHashes[1]}`);
      const n23 = await sha256Hex(`node:${leafHashes[2]}:${leafHashes[3]}`);
      const root = await sha256Hex(`node:${n01}:${n23}`);

      const claimedText = tamperClaim.trim() ? tamperClaim.trim() : leaves[verifyIndex] ?? "";
      const claimedLeaf = await sha256Hex(`leaf:${claimedText}`);
      const sibling = leafHashes[verifyIndex ^ 1]!;
      const branch =
        verifyIndex < 2
          ? verifyIndex % 2 === 0
            ? await sha256Hex(`node:${claimedLeaf}:${sibling}`)
            : await sha256Hex(`node:${sibling}:${claimedLeaf}`)
          : verifyIndex % 2 === 0
            ? await sha256Hex(`node:${claimedLeaf}:${sibling}`)
            : await sha256Hex(`node:${sibling}:${claimedLeaf}`);
      const computedRoot =
        verifyIndex < 2
          ? await sha256Hex(`node:${branch}:${n23}`)
          : await sha256Hex(`node:${n01}:${branch}`);

      if (!cancelled) {
        setMerkleState({
          root,
          leafHashes,
          proofValid: computedRoot === root,
        });
      }
    }
    void compute();
    return () => {
      cancelled = true;
    };
  }, [leaves, verifyIndex, tamperClaim]);

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* PoS Consensus & Finality */}
      <Card className="p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-blue-700" />
            <h3 className="text-sm font-semibold text-zinc-950">
              When is a block final?
            </h3>
          </div>
          <Badge tone={finalized ? "green" : "amber"}>
            {finalized ? "Final: cannot be undone" : "Not final: could still be undone"}
          </Badge>
        </div>

        <p className="text-xs text-zinc-600">
          This models how Ethereum agrees on its history. Validators (the computers that secure
          the chain) vote with their staked ETH, and a checkpoint becomes permanent only when at
          least two thirds of the stake votes for it. Try lowering the voting stake below 67% and
          watch it stop finalizing.
        </p>

        <div className="space-y-3 text-xs">
          <div>
            <div className="flex justify-between font-medium text-zinc-700">
              <span>Total Active Stake</span>
              <span className="font-mono">{totalStake} ETH</span>
            </div>
            <input
              type="range"
              min={300}
              max={3000}
              step={100}
              value={totalStake}
              onChange={(e) => setTotalStake(Number(e.target.value))}
              className="mt-1 w-full accent-blue-700"
            />
          </div>

          <div>
            <div className="flex justify-between font-medium text-zinc-700">
              <span>Attesting Stake (%)</span>
              <span className="font-mono">{attestingPct}% ({attestingStake} ETH)</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={attestingPct}
              onChange={(e) => {
                const next = Number(e.target.value);
                setAttestingPct(next);
                if (next + offlinePct > 100) setOfflinePct(100 - next);
              }}
              className="mt-1 w-full accent-emerald-700"
            />
          </div>

          <div>
            <div className="flex justify-between font-medium text-zinc-700">
              <span>Offline Validators (%)</span>
              <span className="font-mono">{offlinePct}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100 - attestingPct}
              value={offlinePct}
              onChange={(e) => setOfflinePct(Number(e.target.value))}
              className="mt-1 w-full accent-zinc-600"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 rounded border border-zinc-200 bg-zinc-50 p-3 text-xs">
          <div>
            <div className="text-[10px] font-mono uppercase text-zinc-500">2/3 Quorum</div>
            <div className="font-mono font-semibold text-zinc-900">{supermajorityThreshold} ETH</div>
          </div>
          <div>
            <div className="text-[10px] font-mono uppercase text-zinc-500">Fork / Equivocating</div>
            <div className="font-mono font-semibold text-zinc-900">{equivocatingPct}%</div>
          </div>
          <div>
            <div className="text-[10px] font-mono uppercase text-zinc-500">Safety Status</div>
            <div className="font-semibold text-zinc-900">
              {slashableEquivocation ? "Slashing Triggered" : "Safe"}
            </div>
          </div>
        </div>
      </Card>

      {/* Merkle Tree & Inclusion Proof */}
      <Card className="p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <GitBranch className="h-4 w-4 text-blue-700" />
            <h3 className="text-sm font-semibold text-zinc-950">
              Prove an item is in a list
            </h3>
          </div>
          {merkleState && (
            <Badge tone={merkleState.proofValid ? "green" : "red"}>
              {merkleState.proofValid ? (
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="h-3 w-3" /> Proof Valid
                </span>
              ) : (
                <span className="inline-flex items-center gap-1">
                  <XCircle className="h-3 w-3" /> Root Mismatch
                </span>
              )}
            </Badge>
          )}
        </div>

        <p className="text-xs text-zinc-600">
          This models a Merkle tree: a way to squeeze a whole list into one short fingerprint
          (the root) and still prove one item belongs to it. Try editing an item and see the root
          change, or enter a false claim and see the proof fail.
        </p>

        <div className="grid grid-cols-2 gap-2 text-xs">
          {leaves.map((leaf, idx) => (
            <div key={idx} className="space-y-1">
              <label className="font-mono text-[10px] text-zinc-500">Leaf #{idx}</label>
              <input
                type="text"
                value={leaf}
                onChange={(e) => {
                  const next = [...leaves];
                  next[idx] = e.target.value;
                  setLeaves(next);
                }}
                className="h-8 w-full rounded border border-zinc-200 bg-zinc-50 px-2.5 font-mono text-xs text-zinc-900"
              />
            </div>
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 text-xs">
          <div>
            <label className="block font-medium text-zinc-700 mb-1">Verify Leaf Index</label>
            <select
              value={verifyIndex}
              onChange={(e) => setVerifyIndex(Number(e.target.value))}
              className="h-8 w-full rounded border border-zinc-200 bg-zinc-50 px-2.5 text-xs"
            >
              {leaves.map((l, idx) => (
                <option key={idx} value={idx}>
                  Leaf #{idx} ({l})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-medium text-zinc-700 mb-1">
              Test Tampered Claim (optional)
            </label>
            <input
              type="text"
              value={tamperClaim}
              onChange={(e) => setTamperClaim(e.target.value)}
              placeholder={leaves[verifyIndex]}
              className="h-8 w-full rounded border border-zinc-200 bg-zinc-50 px-2.5 font-mono text-xs text-zinc-900"
            />
          </div>
        </div>

        {merkleState && (
          <div className="rounded border border-zinc-200 bg-zinc-50 p-3 font-mono text-[11px] text-zinc-700 break-all">
            <span className="font-semibold text-zinc-950">Merkle Root:</span> {merkleState.root}
          </div>
        )}
      </Card>
    </div>
  );
}
