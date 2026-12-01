import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Code2, ExternalLink } from "lucide-react";
import {
  LANGUAGE_CLASSIFICATION_LABELS,
  LANGUAGE_REGISTRY,
  getCapabilitiesForLanguage,
} from "@consinzo/ecosystem-registry";
import { Badge, Card } from "@consinzo/ui";
import { listPublishedChallenges } from "@/lib/challenges";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Smart Contract & Protocol Languages",
  description:
    "Explore smart-contract languages, WASM targets, ZK circuit DSLs, and protocol scripting languages mapped to verified blockchain ecosystems.",
  path: "/languages",
});

export default function LanguagesPage() {
  const allChallenges = listPublishedChallenges();

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 lg:px-6 space-y-6">
      <div className="border-b border-zinc-200 pb-6">
        <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-zinc-500">
          <Code2 className="h-4 w-4 text-blue-700" />
          Language Registry
        </div>
        <h1 className="mt-2 text-2xl font-semibold text-zinc-950">
          Smart Contract, ZK & Protocol Languages
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-zinc-600">
          Each language is classified honestly by its execution role — native contract VM language,
          WASM target, ZK circuit DSL, protocol script, or testing/off-chain SDK.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {LANGUAGE_REGISTRY.map((lang) => {
          const classMeta = LANGUAGE_CLASSIFICATION_LABELS[lang.classification];
          const caps = getCapabilitiesForLanguage(lang.id);
          const challengeCount = allChallenges.filter(
            (c) => c.language.toLowerCase() === lang.name.toLowerCase() || c.language.toLowerCase() === lang.id
          ).length;

          return (
            <Card key={lang.id} className="flex flex-col justify-between p-5 space-y-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link
                      href={`/languages/${lang.id}`}
                      className="text-base font-semibold text-zinc-950 hover:text-blue-700"
                    >
                      {lang.name}
                    </Link>
                    <div className="mt-0.5 font-mono text-[11px] text-zinc-500">{lang.paradigm}</div>
                  </div>
                  <Badge tone={lang.classification === "native-contract" ? "blue" : "neutral"}>
                    {classMeta.label}
                  </Badge>
                </div>

                <p className="text-xs leading-relaxed text-zinc-600">{lang.summary}</p>

                {caps.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {caps.map((cap) => (
                      <Link
                        key={cap.id}
                        href={`/ecosystems/${cap.ecosystemId}`}
                        className="rounded border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-[11px] text-zinc-700 hover:border-blue-600 hover:text-blue-700"
                      >
                        {cap.ecosystemId}
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between border-t border-zinc-100 pt-3 text-xs">
                <Link
                  href={`/languages/${lang.id}`}
                  className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline"
                >
                  Language Profile
                  <ArrowRight className="h-3 w-3" />
                </Link>
                <div className="flex items-center gap-3">
                  {challengeCount > 0 && (
                    <span className="font-mono text-[11px] text-zinc-500">
                      {challengeCount} challenges
                    </span>
                  )}
                  <a
                    href={lang.officialDocsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-zinc-500 hover:text-zinc-900"
                  >
                    Docs
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
