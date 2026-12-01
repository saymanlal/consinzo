import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Cpu, ExternalLink, Shield, Terminal } from "lucide-react";
import {
  CAPABILITY_STATUS_META,
  DISCOVERY_ECOSYSTEM_REGISTRY,
  ECOSYSTEM_ARCHITECTURE_PROFILES,
  ECOSYSTEM_REGISTRY,
  SUPPORT_LEVEL_LABELS,
  getCapabilitiesForEcosystem,
  getDiscoveryEcosystemById,
  getEcosystemById,
} from "@consinzo/ecosystem-registry";
import { Badge, Card } from "@consinzo/ui";
import { listPublishedChallenges } from "@/lib/challenges";
import { pageMetadata } from "@/lib/site";

export async function generateStaticParams() {
  return [
    ...ECOSYSTEM_REGISTRY.map((e) => ({ id: e.id })),
    ...DISCOVERY_ECOSYSTEM_REGISTRY.map((e) => ({ id: e.id })),
  ];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const core = getEcosystemById(id);
  const disc = getDiscoveryEcosystemById(id);
  const name = core?.name ?? disc?.name ?? "Ecosystem";
  return pageMetadata({
    title: `${name} Architecture & Toolchains`,
    description:
      core?.architectureNotes ??
      disc?.summary ??
      "Blockchain ecosystem architecture profile and verified runtime capabilities.",
    path: `/ecosystems/${id}`,
  });
}

export default async function EcosystemDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const core = getEcosystemById(id);
  const disc = getDiscoveryEcosystemById(id);

  if (!core && !disc) notFound();

  const capabilities = getCapabilitiesForEcosystem(id);
  const profile = ECOSYSTEM_ARCHITECTURE_PROFILES[id];
  const challenges = listPublishedChallenges().filter((c) => c.ecosystem === id);

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 lg:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-5">
        <div>
          <Link
            href="/ecosystems"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Ecosystem Hub
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <Cpu className="h-5 w-5 text-blue-700" />
            <h1 className="text-2xl font-semibold text-zinc-950">
              {core?.name ?? disc?.name}
            </h1>
            {core ? (
              <Badge tone={core.supportLevel >= 3 ? "green" : "neutral"}>
                Level {core.supportLevel}: {SUPPORT_LEVEL_LABELS[core.supportLevel].name}
              </Badge>
            ) : (
              <Badge tone={CAPABILITY_STATUS_META[disc!.supportStatus].tone}>
                {CAPABILITY_STATUS_META[disc!.supportStatus].label}
              </Badge>
            )}
          </div>
          <p className="mt-2 max-w-3xl text-sm text-zinc-600">
            {core?.architectureNotes ?? disc?.summary}
          </p>
        </div>
        <a
          href={core?.officialDocsUrl ?? disc?.officialDocsUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded border border-zinc-200 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-900 hover:bg-zinc-50"
        >
          Official Docs
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      {profile && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Card className="p-4 space-y-1.5">
            <div className="text-xs font-mono uppercase tracking-wider text-zinc-500">Virtual Machine</div>
            <p className="text-xs leading-relaxed text-zinc-800">{profile.vm}</p>
          </Card>
          <Card className="p-4 space-y-1.5">
            <div className="text-xs font-mono uppercase tracking-wider text-zinc-500">Account Model</div>
            <p className="text-xs leading-relaxed text-zinc-800">{profile.accountModel}</p>
          </Card>
          <Card className="p-4 space-y-1.5">
            <div className="text-xs font-mono uppercase tracking-wider text-zinc-500">Storage Model</div>
            <p className="text-xs leading-relaxed text-zinc-800">{profile.storageModel}</p>
          </Card>
          <Card className="p-4 space-y-1.5">
            <div className="text-xs font-mono uppercase tracking-wider text-zinc-500">Transaction Model</div>
            <p className="text-xs leading-relaxed text-zinc-800">{profile.transactionModel}</p>
          </Card>
          <Card className="p-4 space-y-1.5">
            <div className="text-xs font-mono uppercase tracking-wider text-zinc-500">Contract Lifecycle</div>
            <p className="text-xs leading-relaxed text-zinc-800">{profile.contractLifecycle}</p>
          </Card>
          <Card className="p-4 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-zinc-500">
              <Shield className="h-3.5 w-3.5 text-blue-700" />
              Security Model
            </div>
            <p className="text-xs leading-relaxed text-zinc-800">{profile.securityModel}</p>
          </Card>
        </div>
      )}

      <Card className="p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Terminal className="h-4 w-4 text-blue-700" />
          <h2 className="text-sm font-semibold text-zinc-950">
            Language & Framework Capability Matrix ({capabilities.length})
          </h2>
        </div>
        {capabilities.length === 0 ? (
          <p className="text-xs text-zinc-500">
            No verified compiler matrix entries published yet for this network.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-200 text-zinc-500">
                  <th className="py-2 pr-4 font-medium">Language</th>
                  <th className="py-2 pr-4 font-medium">Framework</th>
                  <th className="py-2 pr-4 font-medium">Compiler</th>
                  <th className="py-2 pr-4 font-medium">Testing</th>
                  <th className="py-2 font-medium">Support Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 text-zinc-700">
                {capabilities.map((cap) => {
                  const meta = CAPABILITY_STATUS_META[cap.supportStatus];
                  return (
                    <tr key={cap.id}>
                      <td className="py-2.5 pr-4 font-mono font-medium">
                        <Link href={`/languages/${cap.languageId}`} className="text-blue-700 hover:underline">
                          {cap.languageId}
                        </Link>
                      </td>
                      <td className="py-2.5 pr-4">{cap.framework}</td>
                      <td className="py-2.5 pr-4 font-mono">
                        {cap.compiler} ({cap.compilerVersion})
                      </td>
                      <td className="py-2.5 pr-4">{cap.testingFramework}</td>
                      <td className="py-2.5">
                        <Badge tone={meta.tone}>{meta.label}</Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {challenges.length > 0 && (
        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-zinc-950">
              Available SolveDeck Challenges ({challenges.length})
            </h2>
            <Link
              href={`/challenges?ecosystem=${id}`}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
            >
              Browse all in SolveDeck
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {challenges.slice(0, 9).map((c) => (
              <Link
                key={c.slug}
                href={`/challenges/${c.slug}`}
                className="rounded border border-zinc-200 bg-zinc-50 p-3 hover:border-blue-600"
              >
                <div className="text-xs font-semibold text-zinc-950">{c.title}</div>
                <div className="mt-1 font-mono text-[11px] text-zinc-500">
                  {c.language} · {c.difficulty}
                </div>
              </Link>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
