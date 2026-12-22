"use client";

import React, { useState } from "react";
import Link from "@/i18n/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bookmark,
  CheckCircle2,
  Code2,
  KeyRound,
  Lightbulb,
  Lock,
  ArrowRight,
} from "lucide-react";
import { Badge, Button, Card } from "@consinzo/ui";
import { useI18n } from "@/i18n/client";

interface HintItem {
  order: number;
  title: string;
  content: string;
}

export function ChallengeDetailActions({
  slug,
  maxPoints,
  hints,
}: {
  slug: string;
  maxPoints: number;
  /** Kept for callers; the unlock rule is now explained by the server response. */
  unlockPolicy?: string;
  hints: HintItem[];
}) {
  const queryClient = useQueryClient();
  const { t, rich } = useI18n();
  const [bookmarkMsg, setBookmarkMsg] = useState<string | null>(null);
  const [revealedHints, setRevealedHints] = useState<number[]>([]);
  const [solutionState, setSolutionState] = useState<{
    open: boolean;
    loading: boolean;
    error?: string;
    credits?: { earned: number; spent: number; available: number };
    data?: { files: Array<{ path: string; content: string }>; explanationMarkdown: string };
  }>({ open: false, loading: false });

  const { data: meData } = useQuery<{
    user: { id: string } | null;
    bookmarks?: string[];
    unlocks?: Array<{
      challengeSlug: string;
      passed: boolean;
      attempts: number;
      bestScore: number;
      solutionUnlocked: boolean;
    }>;
  }>({
    queryKey: ["auth-me"],
    queryFn: async () => (await fetch("/api/v1/auth/me")).json(),
  });

  const isBookmarked = Boolean(meData?.bookmarks?.includes(slug));
  const progress = meData?.unlocks?.find((u) => u.challengeSlug === slug);

  async function handleToggleBookmark() {
    setBookmarkMsg(null);
    const res = await fetch("/api/v1/bookmarks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ challengeSlug: slug }),
    });
    if (res.status === 401) {
      setBookmarkMsg(t("challenges.detail.bookmark.signInRequired"));
      return;
    }
    if (res.ok) {
      await queryClient.invalidateQueries({ queryKey: ["auth-me"] });
    }
  }

  async function handleViewSolution() {
    if (solutionState.open) {
      setSolutionState((s) => ({ ...s, open: false }));
      return;
    }
    setSolutionState({ open: true, loading: true });
    try {
      const res = await fetch(`/api/v1/challenges/${slug}/solution`);
      const json = await res.json();
      if (!res.ok) {
        setSolutionState({
          open: true,
          loading: false,
          error:
            res.status === 401
              ? t("challenges.detail.solution.signInRequired")
              : (json?.error?.message ?? t("challenges.detail.solution.locked")),
          credits: json?.credits,
        });
        return;
      }
      setSolutionState({ open: true, loading: false, data: json });
    } catch {
      setSolutionState({
        open: true,
        loading: false,
        error: t("challenges.detail.solution.statusNetworkError"),
      });
    }
  }

  async function handleSpendCredit() {
    setSolutionState((s) => ({ ...s, loading: true }));
    try {
      const res = await fetch(`/api/v1/challenges/${slug}/solution`, { method: "POST" });
      const json = await res.json();
      if (!res.ok) {
        setSolutionState({
          open: true,
          loading: false,
          error: json?.error?.message ?? t("challenges.detail.solution.creditFailed"),
        });
        return;
      }
      const solution = await fetch(`/api/v1/challenges/${slug}/solution`);
      const data = await solution.json();
      setSolutionState(
        solution.ok
          ? { open: true, loading: false, data }
          : {
              open: true,
              loading: false,
              error: data?.error?.message ?? t("challenges.detail.solution.unavailable"),
            }
      );
      await queryClient.invalidateQueries({ queryKey: ["auth-me"] });
    } catch {
      setSolutionState({
        open: true,
        loading: false,
        error: t("challenges.detail.solution.networkError"),
      });
    }
  }

  return (
    <div className="space-y-4">
      <Card className="p-5 space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-zinc-500">{t("challenges.progress.title")}</span>
          {progress ? (
            <Badge tone={progress.passed ? "green" : "amber"}>
              {progress.passed ? (
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="h-3 w-3" />
                  {t("challenges.detail.progress.passed", {
                    score: progress.bestScore,
                    max: maxPoints,
                  })}
                </span>
              ) : (
                t("challenges.detail.progress.attempts", {
                  count: progress.attempts,
                  score: progress.bestScore,
                  max: maxPoints,
                })
              )}
            </Badge>
          ) : (
            <Badge tone="neutral">{t("challenges.status.notStarted")}</Badge>
          )}
        </div>

        <Link
          href={`/workspace/${slug}`}
          className="flex w-full items-center justify-center gap-2 rounded-md bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800"
        >
          <Code2 className="h-4 w-4" />
          {t("challenges.detail.actions.startCoding")}
          <ArrowRight className="h-4 w-4" />
        </Link>

        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" size="sm" onClick={handleToggleBookmark}>
            <Bookmark className={`h-3.5 w-3.5 ${isBookmarked ? "fill-zinc-900" : ""}`} />
            {isBookmarked ? t("challenges.detail.actions.bookmarked") : t("challenges.detail.actions.bookmark")}
          </Button>
          <Button variant="outline" size="sm" onClick={handleViewSolution}>
            <KeyRound className="h-3.5 w-3.5" />
            {t("challenges.detail.actions.solution")}
          </Button>
        </div>

        {bookmarkMsg && (
          <p className="text-[11px] text-amber-800">
            {bookmarkMsg}{" "}
            <Link href="/auth" className="underline font-medium">
              {t("challenges.detail.bookmark.signInLink")}
            </Link>
          </p>
        )}

        {solutionState.open && (
          <div className="rounded border border-zinc-200 bg-zinc-50 p-3 text-xs space-y-2">
            {solutionState.loading && <p className="text-zinc-500">{t("challenges.detail.solution.checking")}</p>}
            {solutionState.error && (
              <div className="space-y-2.5 text-zinc-700">
                <div className="flex items-start gap-2">
                  <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-500" />
                  <p className="font-medium text-zinc-900">{solutionState.error}</p>
                </div>
                {solutionState.credits && (
                  <>
                    <p className="leading-relaxed text-zinc-600">
                      {rich(
                        "challenges.detail.solution.credits",
                        {
                          strong: (children) => (
                            <strong className="text-zinc-900">{children}</strong>
                          ),
                        },
                        { count: solutionState.credits.available }
                      )}
                    </p>
                    {solutionState.credits.available > 0 ? (
                      <Button size="sm" onClick={handleSpendCredit} disabled={solutionState.loading}>
                        <KeyRound className="h-3.5 w-3.5" />
                        {t("challenges.detail.solution.useCredit")}
                      </Button>
                    ) : (
                      <Link href="/challenges?difficulty=beginner" className="cz-mini cz-mini-ghost">
                        {t("challenges.detail.solution.earnCredit")}
                      </Link>
                    )}
                  </>
                )}
              </div>
            )}
            {solutionState.data && (
              <div className="space-y-2">
                <p className="font-medium text-emerald-800">{t("challenges.detail.solution.unlocked")}</p>
                <p className="text-zinc-700">{solutionState.data.explanationMarkdown}</p>
                {solutionState.data.files.map((f) => (
                  <pre
                    key={f.path}
                    className="overflow-x-auto rounded bg-zinc-950 p-2.5 font-mono text-[11px] text-zinc-200"
                  >
                    {f.content}
                  </pre>
                ))}
              </div>
            )}
          </div>
        )}
      </Card>

      {hints.length > 0 && (
        <Card className="p-5 space-y-3 text-xs">
          <h3 className="font-semibold text-zinc-950 flex items-center gap-1.5">
            <Lightbulb className="h-3.5 w-3.5 text-amber-600" />
            {t("challenges.detail.hints.title", { count: hints.length })}
          </h3>
          <div className="space-y-2">
            {hints.map((h) => {
              const shown = revealedHints.includes(h.order);
              return (
                <div key={h.order} className="rounded border border-zinc-200 p-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-zinc-800">
                      {h.order}. {h.title}
                    </span>
                    {!shown && (
                      <button
                        type="button"
                        onClick={() => setRevealedHints((p) => [...p, h.order])}
                        className="text-blue-700 hover:underline cursor-pointer"
                      >
                        {t("challenges.detail.hints.reveal")}
                      </button>
                    )}
                  </div>
                  {shown && <p className="mt-1.5 text-zinc-600">{h.content}</p>}
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}
