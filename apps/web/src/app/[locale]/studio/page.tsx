import type { Metadata } from "next";
import Link from "@/i18n/link";
import { ArrowRight, Code2, Cpu, FlaskConical, FolderGit2, Shield, Terminal } from "lucide-react";
import { Container, DarkBand, PageHero, SectionHeading } from "@/components/marketing/blocks";
import { listPublishedChallenges } from "@/lib/challenges";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Studio",
  description:
    "CONSINZO Studio: multi-file blockchain engineering workspaces, compiler diagnostics, and deterministic test suites.",
  path: "/studio",
});

const TEMPLATES = [
  {
    slug: "erc20-token-vault",
    title: "ERC-20 Token & Vault Starter",
    ecosystem: "Ethereum / EVM",
    language: "Solidity 0.8.28",
    description: "Multi-file Solidity contract + Foundry-style test suite running on EthereumJS EVM.",
  },
  {
    slug: "constant-product-amm",
    title: "Constant-Product AMM Workspace",
    ecosystem: "Ethereum / EVM",
    language: "Solidity 0.8.28",
    description: "Swap, liquidity, and invariant test suite for DeFi protocol engineering.",
  },
  {
    slug: "near-counter-contract",
    title: "NEAR TypeScript Contract Workspace",
    ecosystem: "NEAR",
    language: "TypeScript 5.9",
    description: "near-sdk-js contract workspace with deterministic Node VM test execution.",
  },
];

export default function StudioPage() {
  const available = new Set(listPublishedChallenges().map((c) => c.slug));

  return (
    <DarkBand>
      <PageHero
        eyebrow="CONSINZO Studio"
        title={
          <>
            Multi-file engineering{" "}
            <span className="cz-gradient-text">workspaces</span>
          </>
        }
        lead="Build, compile, and test multi-file smart contracts on CONSINZO's shared execution engine. Launch a starter workspace below or explore the full SolveDeck."
      />

      <Container className="pb-16">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="cz-card p-6">
            <Terminal className="h-5 w-5 text-cyan-400" />
            <h2 className="mt-3 text-base font-semibold text-white">Real Compilation &amp; Tests</h2>
            <p className="mt-1.5 text-sm text-zinc-400">
              Every workspace compiles with official `solc` 0.8.28 or TypeScript 5.9 and reports
              exact line-level diagnostics.
            </p>
          </div>
          <div className="cz-card p-6">
            <Shield className="h-5 w-5 text-cyan-400" />
            <h2 className="mt-3 text-base font-semibold text-white">Shared Core Infrastructure</h2>
            <p className="mt-1.5 text-sm text-zinc-400">
              Uses the same adapter registry and isolated test runner that powers SolveDeck and
              Competitions.
            </p>
          </div>
          <div className="cz-card p-6">
            <FolderGit2 className="h-5 w-5 text-cyan-400" />
            <h2 className="mt-3 text-base font-semibold text-white">Roadmap: GitHub &amp; Mode C</h2>
            <p className="mt-1.5 text-sm text-zinc-400">
              Repository linking and isolated remote container workers for native Rust/Move/Cairo
              builds are planned after demand validation.
            </p>
          </div>
        </div>
      </Container>

      <Container className="pb-24">
        <SectionHeading eyebrow="Starter Workspaces" title="Launch a verified template" />
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {TEMPLATES.filter((t) => available.has(t.slug)).map((tpl) => (
            <div key={tpl.slug} className="cz-card flex flex-col justify-between p-6">
              <div>
                <div className="flex items-center gap-2 font-mono text-xs text-cyan-300">
                  <Cpu className="h-3.5 w-3.5" />
                  <span>{tpl.ecosystem}</span>
                  <span>·</span>
                  <span>{tpl.language}</span>
                </div>
                <h3 className="mt-3 text-base font-semibold text-white">{tpl.title}</h3>
                <p className="mt-2 text-sm text-zinc-400">{tpl.description}</p>
              </div>
              <Link href={`/workspace/${tpl.slug}`} className="cz-btn cz-btn-primary mt-5 justify-center">
                <Code2 className="h-4 w-4" />
                Open in Workspace
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/challenges" className="cz-btn cz-btn-ghost">
            <FlaskConical className="h-4 w-4" />
            Browse all {available.size} workspaces
          </Link>
        </div>
      </Container>
    </DarkBand>
  );
}
