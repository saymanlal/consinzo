"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "@/i18n/link";
import { useI18n } from "@/i18n/client";
import type { MessageKey } from "@/i18n/types";
import { getDifficultyMeta, normalizeDifficulty } from "@/lib/difficulty";
import { GUEST_LIMITS, isGuestTier } from "@/lib/guest-limits";
import { Markdown } from "@/components/markdown";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronRight,
  Copy,
  FileCode2,
  FolderOpen,
  History,
  KeyRound,
  Lightbulb,
  Lock,
  Play,
  RotateCcw,
  Send,
  ShieldCheck,
  Terminal,
  XCircle,
  UserRound,
} from "lucide-react";
import type { PublicChallengeView } from "@consinzo/challenge-spec";
import {
  ConsinzoMonacoEditor,
  type ClipboardBlockReason,
  type EditorDiagnostic,
} from "@consinzo/editor";
import { Badge, Button } from "@consinzo/ui";
import { LanguageVariantSwitcherDark } from "@/components/language-variant-switcher";
import { useTheme } from "@/components/theme-provider";

interface ExecutionApiResponse {
  status: string;
  runnerName: string;
  compilerVersion: string;
  compiled: boolean;
  diagnostics: EditorDiagnostic[];
  publicTests: Array<{
    name: string;
    contract: string;
    passed: boolean;
    gasUsed?: number;
    durationMs: number;
    reason?: string;
  }>;
  hiddenTestsSummary?: {
    evaluated: boolean;
    total: number;
    passed: number;
    failed: number;
    notice?: string;
  };
  totalDurationMs: number;
  averageGasUsed?: number;
  sanitizedLogs: string[];
  score?: number;
  maxPoints?: number;
  passed?: boolean;
  scoringBreakdown?: {
    totalScore: number;
    maxPoints: number;
    components: {
      functionalCorrectness: number;
      securityInvariants: number;
      efficiency: number;
      codeQuality: number;
    };
  };
}

const LEFT_TABS: ReadonlyArray<readonly ["spec" | "hints" | "solution" | "history", MessageKey]> = [
  ["spec", "workspace.tabs.problem"],
  ["hints", "workspace.tabs.hints"],
  ["solution", "workspace.tabs.solution"],
  ["history", "workspace.tabs.history"],
];

export function IdeWorkspace({ challenge }: { challenge: PublicChallengeView }) {
  const { manifest, readmeMarkdown, starterFiles } = challenge;
  const storageKey = `consinzo:ws:${manifest.slug}:v1`;
  const queryClient = useQueryClient();
  const { resolvedTheme } = useTheme();
  const { t, tx, rich, number, date } = useI18n();
  const statusLabel = (status: string) =>
    tx(`workspace.status.${status}`, undefined, status.toUpperCase());

  const [files, setFiles] = useState<Array<{ path: string; content: string; readOnly: boolean }>>(
    starterFiles
  );
  const [activePath, setActivePath] = useState<string>(
    manifest.starter.entry_file || starterFiles[0]?.path || ""
  );
  const [leftTab, setLeftTab] = useState<"spec" | "hints" | "solution" | "history">("spec");
  const [revealedHints, setRevealedHints] = useState<number[]>([]);
  const [saveState, setSaveState] = useState<"saved" | "saving" | "error">("saved");
  const [running, setRunning] = useState<"idle" | "public" | "submit">("idle");
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [result, setResult] = useState<ExecutionApiResponse | null>(null);
  const [unlockedSolution, setUnlockedSolution] = useState<{
    files: Array<{ path: string; content: string }>;
    explanationMarkdown: string;
  } | null>(null);
  const [solutionError, setSolutionError] = useState<string | null>(null);
  const [submissions, setSubmissions] = useState<
    Array<{ id: string; status: string; score: number; maxPoints: number; passed: boolean; createdAt: string }>
  >([]);
  const [cliCopied, setCliCopied] = useState(false);
  const [guestRuns, setGuestRuns] = useState<{ remaining: number; limit: number } | null>(null);
  const [clipboardNotice, setClipboardNotice] = useState<string | null>(null);
  const blockedClipboardCountRef = useRef(0);
  const blockedBulkInsertCountRef = useRef(0);

  const { data: meData, isLoading: meLoading } = useQuery<{ user: { id: string } | null }>({
    queryKey: ["auth-me"],
    queryFn: async () => {
      const res = await fetch("/api/v1/auth/me");
      return res.ok ? res.json() : { user: null };
    },
  });

  const { data: proctorData } = useQuery<{
    proctored: boolean;
    blockCopyPaste: boolean;
    lockSolutions: boolean;
    contestSlug: string | null;
    contestTitle: string | null;
  }>({
    queryKey: ["workspace-proctor", manifest.slug, meData?.user?.id],
    queryFn: async () => {
      const res = await fetch(`/api/v1/workspace/${manifest.slug}/proctor`);
      return res.ok
        ? res.json()
        : {
            proctored: false,
            blockCopyPaste: false,
            lockSolutions: false,
            contestSlug: null,
            contestTitle: null,
          };
    },
    enabled: Boolean(meData?.user),
  });
  const proctoringActive = Boolean(proctorData?.proctored && proctorData?.blockCopyPaste);

  const handleClipboardBlocked = useCallback(
    (reason: ClipboardBlockReason) => {
      if (!proctoringActive) return;
      if (reason === "bulk_insert") {
        blockedBulkInsertCountRef.current += 1;
      } else {
        blockedClipboardCountRef.current += 1;
      }
      setClipboardNotice(
        reason === "bulk_insert"
          ? t("workspace.proctor.bulkPasteRejected", { contest: String(proctorData?.contestTitle) })
          : t("workspace.proctor.clipboardDisabled", { contest: String(proctorData?.contestTitle) })
      );
    },
    [proctoringActive, proctorData?.contestTitle, t]
  );
  const isGuest = !meLoading && !meData?.user;
  const guestLocked = isGuest && !isGuestTier(normalizeDifficulty(manifest.difficulty));
  const authHref = `/auth?mode=register&next=${encodeURIComponent(`/workspace/${manifest.slug}`)}`;

  // Restore autosaved files on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved) as Record<string, string>;
        setFiles((prev) =>
          prev.map((f) => (!f.readOnly && parsed[f.path] !== undefined ? { ...f, content: parsed[f.path]! } : f))
        );
      }
    } catch {
      // ignore storage errors
    }
  }, [storageKey]);

  const activeFile = useMemo(
    () => files.find((f) => f.path === activePath) ?? files[0],
    [files, activePath]
  );

  function updateActiveContent(nextContent: string) {
    if (!activeFile || activeFile.readOnly) return;
    setSaveState("saving");
    setFiles((prev) => {
      const next = prev.map((f) => (f.path === activeFile.path ? { ...f, content: nextContent } : f));
      try {
        const editableMap: Record<string, string> = {};
        for (const item of next) {
          if (!item.readOnly) editableMap[item.path] = item.content;
        }
        localStorage.setItem(storageKey, JSON.stringify(editableMap));
        setSaveState("saved");
      } catch {
        setSaveState("error");
      }
      return next;
    });
  }

  function resetStarter() {
    setFiles(starterFiles);
    setResult(null);
    setErrorBanner(null);
    try {
      localStorage.removeItem(storageKey);
      setSaveState("saved");
    } catch {
      // ignore
    }
  }

  async function runPublicTests() {
    setRunning("public");
    setErrorBanner(null);
    try {
      const res = await fetch("/api/v1/execution/compile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          challengeSlug: manifest.slug,
          mode: "local-cli",
          files: files.map((f) => ({ path: f.path, content: f.content })),
          integrityTelemetry: {
            blockedClipboardAttempts: blockedClipboardCountRef.current,
            blockedBulkInsertAttempts: blockedBulkInsertCountRef.current,
          },
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorBanner(json?.error?.message ?? t("workspace.error.compilationFailed"));
        if (json?.error?.code === "GUEST_LIMIT_REACHED") {
          setGuestRuns({ remaining: 0, limit: json.error.details?.limit ?? GUEST_LIMITS.RUNS_PER_HOUR });
        }
        return;
      }
      if (json?.access?.guest) {
        setGuestRuns({ remaining: json.access.remaining, limit: json.access.limit });
      }
      setResult(json as ExecutionApiResponse);
    } catch {
      setErrorBanner(t("workspace.error.runnerNetwork"));
    } finally {
      setRunning("idle");
    }
  }

  async function submitSolution() {
    setRunning("submit");
    setErrorBanner(null);
    try {
      const res = await fetch("/api/v1/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          challengeSlug: manifest.slug,
          mode: "local-cli",
          files: files.map((f) => ({ path: f.path, content: f.content })),
          integrityTelemetry: {
            blockedClipboardAttempts: blockedClipboardCountRef.current,
            blockedBulkInsertAttempts: blockedBulkInsertCountRef.current,
          },
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        if (res.status === 401) {
          setErrorBanner(t("workspace.error.signInRequired"));
        } else {
          setErrorBanner(json?.error?.message ?? t("workspace.error.submissionFailed"));
        }
        return;
      }

      const sub = json.submission;
      setResult({
        status: sub.status,
        runnerName: sub.runnerName,
        compilerVersion: sub.compilerVersion,
        compiled: sub.compiled,
        diagnostics: sub.diagnostics ?? [],
        publicTests: sub.publicTests,
        hiddenTestsSummary: sub.hiddenSummary,
        totalDurationMs: sub.durationMs,
        averageGasUsed: sub.averageGasUsed,
        sanitizedLogs: sub.sanitizedLogs,
        score: sub.score,
        maxPoints: sub.maxPoints,
        passed: sub.passed,
        scoringBreakdown: sub.scoringBreakdown,
      });

      await queryClient.invalidateQueries({ queryKey: ["auth-me"] });
      void loadHistory();
    } catch {
      setErrorBanner(t("workspace.error.submitNetwork"));
    } finally {
      setRunning("idle");
    }
  }

  async function loadHistory() {
    try {
      const res = await fetch(`/api/v1/submissions?challengeSlug=${manifest.slug}`);
      if (res.ok) {
        const json = await res.json();
        setSubmissions(json.submissions ?? []);
      }
    } catch {
      // ignore
    }
  }

  async function loadSolution() {
    setSolutionError(null);
    try {
      const res = await fetch(`/api/v1/challenges/${manifest.slug}/solution`);
      const json = await res.json();
      if (!res.ok) {
        setSolutionError(json?.error?.message ?? t("workspace.error.solutionLocked"));
        return;
      }
      setUnlockedSolution(json);
    } catch {
      setSolutionError(t("workspace.error.solutionCheckFailed"));
    }
  }

  return (
    <div className="flex min-h-[calc(100vh-3.5rem)] flex-col bg-[#0C0E12] text-zinc-100">
      {/* Top Workspace Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 bg-[#12151C] px-4 py-2">
        <div className="flex items-center gap-3">
          <Link
            href="/challenges"
            className="inline-flex items-center gap-1 rounded border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-xs text-zinc-300 hover:bg-zinc-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            SolveDeck
          </Link>
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-white">{manifest.title}</span>
            <Badge tone="blue" className="border-blue-900 bg-blue-950/60 text-blue-300">
              {manifest.ecosystem}
            </Badge>
            <span className="font-mono text-xs text-zinc-400">
              {manifest.toolchain.compiler} {manifest.toolchain.version}
            </span>
          </div>
          <LanguageVariantSwitcherDark
            currentSlug={manifest.slug}
            variants={manifest.language_variants ?? []}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className="hidden lg:inline-flex items-center rounded border border-zinc-800 bg-zinc-900/70 px-2 py-1 font-mono text-[10px] text-zinc-400"
            title={t("workspace.toolbar.shortcutTitle")}
          >
            {t("workspace.toolbar.shortcutRun")}
          </span>
          <span className="font-mono text-[11px] text-zinc-400">
            {saveState === "saving"
              ? t("workspace.toolbar.saving")
              : saveState === "error"
                ? t("workspace.toolbar.autosaveFailed")
                : t("workspace.toolbar.autosaved")}
          </span>
          <span
            title={t("workspace.toolbar.runnerTitle")}
            className="hidden md:inline-flex items-center gap-1 rounded border border-zinc-700 bg-zinc-900 px-2 py-1 font-mono text-[11px] text-zinc-400"
          >
            {t("workspace.toolbar.runner", {
              name:
                manifest.ecosystem === "near"
                  ? "NEAR TypeScript VM (near-sdk-js)"
                  : ["solana", "aptos", "stellar", "sui", "cosmos", "starknet", "cardano", "algorand", "tezos"].includes(
                        manifest.ecosystem
                      )
                    ? t("workspace.toolbar.runnerContractSim", { ecosystem: manifest.ecosystem })
                    : "solc + EthereumJS EVM",
            })}
          </span>
          <Button
            size="sm"
            variant="secondary"
            onClick={resetStarter}
            className="border-zinc-700 bg-zinc-800 text-zinc-200 hover:bg-zinc-700"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {t("workspace.toolbar.reset")}
          </Button>
          <Button
            size="sm"
            variant="secondary"
            disabled={running !== "idle" || guestLocked}
            onClick={runPublicTests}
            className="border-zinc-600 bg-zinc-800 text-white hover:bg-zinc-700"
          >
            <Play className="h-3.5 w-3.5 text-emerald-400" />
            {running === "public" ? t("workspace.toolbar.running") : t("workspace.toolbar.runPublicTests")}
          </Button>
          {isGuest ? (
            <Link
              href={authHref}
              className="inline-flex h-8 items-center gap-2 rounded-md border border-blue-600 bg-blue-700 px-3 text-xs font-medium text-white hover:bg-blue-600"
            >
              <Send className="h-3.5 w-3.5" />
              {t("workspace.toolbar.signInToSubmit")}
            </Link>
          ) : (
            <Button
              size="sm"
              disabled={running !== "idle"}
              onClick={submitSolution}
              className="bg-blue-700 border-blue-600 text-white hover:bg-blue-600"
            >
              <Send className="h-3.5 w-3.5" />
              {running === "submit" ? t("workspace.toolbar.evaluating") : t("workspace.toolbar.submitEvaluate")}
            </Button>
          )}
        </div>
      </div>

      {proctoringActive && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-900/60 bg-amber-950/40 px-4 py-2 text-xs text-amber-100">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-amber-400" />
            <span>
              {rich(
                "workspace.proctor.banner",
                { strong: (c) => <strong>{c}</strong> },
                { contest: proctorData?.contestTitle ?? "" }
              )}
            </span>
          </div>
          {clipboardNotice && (
            <span className="rounded border border-amber-700/60 bg-amber-900/60 px-2.5 py-0.5 font-mono text-[11px] text-amber-200">
              {clipboardNotice}
            </span>
          )}
        </div>
      )}

      {isGuest && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cyan-900/60 bg-cyan-950/40 px-4 py-2 text-xs text-cyan-100">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-700/60 px-2 py-0.5 font-mono text-[11px] uppercase tracking-wider">
              <UserRound className="h-3 w-3" />
              {t("workspace.guest.badge")}
            </span>
            {guestLocked ? (
              <span>
                {t("workspace.guest.locked", {
                  difficulty: tx(
                    `common.difficulty.${getDifficultyMeta(manifest.difficulty).id}`,
                    undefined,
                    getDifficultyMeta(manifest.difficulty).label
                  ),
                })}
              </span>
            ) : (
              <span>
                {guestRuns
                  ? t("workspace.guest.runsLeft", {
                      remaining: guestRuns.remaining,
                      limit: guestRuns.limit,
                    })
                  : t("workspace.guest.runsPerHour", { limit: GUEST_LIMITS.RUNS_PER_HOUR })}
              </span>
            )}
          </div>
          <Link href={authHref} className="font-semibold text-white underline underline-offset-2">
            {t("workspace.guest.createAccount")}
          </Link>
        </div>
      )}

      {errorBanner && (
        <div className="flex items-center justify-between border-b border-red-900/60 bg-red-950/60 px-4 py-2 text-xs text-red-200">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-red-400" />
            <span>{errorBanner}</span>
          </div>
          {(errorBanner === t("workspace.error.signInRequired") || /sign in/i.test(errorBanner)) && (
            <Link href={authHref} className="shrink-0 font-semibold underline">
              {t("workspace.error.signInLink")}
            </Link>
          )}
        </div>
      )}

      {/* 3-Column IDE Grid */}
      <div className="grid flex-1 grid-cols-1 lg:grid-cols-12">
        {/* LEFT PANEL: Specification, Files, Hints, Solution */}
        <aside className="lg:col-span-3 flex flex-col border-b lg:border-b-0 lg:border-r border-zinc-800 bg-[#12151C]">
          <div className="flex border-b border-zinc-800 text-xs">
            {LEFT_TABS.map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setLeftTab(key);
                  if (key === "solution") void loadSolution();
                  if (key === "history") void loadHistory();
                }}
                className={`flex-1 py-2.5 font-medium cursor-pointer border-b-2 ${
                  leftTab === key
                    ? "border-blue-500 text-white"
                    : "border-transparent text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {t(label)}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-4 text-xs leading-relaxed text-zinc-300 space-y-4">
            {leftTab === "spec" && (
              <>
                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                    {t("workspace.spec.projectFiles")}
                  </h2>
                  <div className="space-y-1">
                    {files.map((f) => (
                      <button
                        key={f.path}
                        type="button"
                        onClick={() => setActivePath(f.path)}
                        className={`flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left font-mono text-xs cursor-pointer ${
                          activeFile?.path === f.path
                            ? "bg-zinc-800 text-white"
                            : "text-zinc-400 hover:bg-zinc-800/50 hover:text-zinc-200"
                        }`}
                      >
                        <span className="flex items-center gap-2 truncate">
                          <FileCode2 className="h-3.5 w-3.5 shrink-0 text-blue-400" />
                          {f.path}
                        </span>
                        {f.readOnly && <Lock className="h-3 w-3 shrink-0 text-zinc-500" />}
                      </button>
                    ))}
                  </div>
                </div>

                <div
                  className={`border-t border-zinc-800 pt-4 ${proctoringActive ? "select-none" : ""}`}
                  onCopyCapture={(e) => {
                    if (!proctoringActive) return;
                    e.preventDefault();
                    handleClipboardBlocked("copy");
                  }}
                  onCutCapture={(e) => {
                    if (!proctoringActive) return;
                    e.preventDefault();
                    handleClipboardBlocked("cut");
                  }}
                  onContextMenuCapture={(e) => {
                    if (!proctoringActive) return;
                    e.preventDefault();
                    handleClipboardBlocked("contextmenu");
                  }}
                >
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                    {t("workspace.spec.yourTask")}
                  </h2>
                  <Markdown source={readmeMarkdown} skipTitle className="cz-md-dark cz-md-compact" />
                </div>

                {!proctoringActive ? (
                  <div className="border-t border-zinc-800 pt-4">
                    <div className="flex items-center justify-between mb-2">
                      <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                        {t("workspace.spec.cliCommand")}
                      </h2>
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard?.writeText(
                            `pnpm cli -- test content/challenges/${manifest.slug}`
                          );
                          setCliCopied(true);
                          setTimeout(() => setCliCopied(false), 1800);
                        }}
                        className="inline-flex items-center gap-1 rounded border border-zinc-700 bg-zinc-900 px-2 py-0.5 font-mono text-[10px] text-zinc-300 hover:bg-zinc-800 cursor-pointer"
                      >
                        {cliCopied ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-400" />
                            {t("common.action.copied")}
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            {t("common.action.copy")}
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="rounded border border-zinc-800 bg-zinc-950 p-2.5 font-mono text-[11px] text-zinc-300 overflow-x-auto">
                      pnpm cli -- test content/challenges/{manifest.slug}
                    </pre>
                  </div>
                ) : (
                  <div className="border-t border-zinc-800 pt-4">
                    <div className="rounded border border-amber-900/50 bg-amber-950/30 p-2.5 text-[11px] text-amber-200">
                      {t("workspace.proctor.cliDisabled")}
                    </div>
                  </div>
                )}
              </>
            )}

            {leftTab === "hints" && (
              <div className="space-y-3">
                <p className="text-zinc-400">
                  {t("workspace.hints.intro")}
                </p>
                {manifest.hints.length === 0 ? (
                  <p className="text-zinc-500">{t("workspace.hints.empty")}</p>
                ) : (
                  manifest.hints.map((h) => {
                    const shown = revealedHints.includes(h.order);
                    return (
                      <div key={h.order} className="rounded border border-zinc-800 bg-zinc-900/60 p-3">
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-1.5 font-medium text-zinc-100">
                            <Lightbulb className="h-3.5 w-3.5 text-amber-400" />
                            {t("workspace.hints.itemTitle", { order: h.order, title: h.title })}
                          </span>
                          {!shown && (
                            <button
                              type="button"
                              onClick={() => setRevealedHints((p) => [...p, h.order])}
                              className="text-blue-400 hover:underline cursor-pointer"
                            >
                              {t("workspace.hints.reveal")}
                            </button>
                          )}
                        </div>
                        {shown && <p className="mt-2 text-zinc-300">{h.content}</p>}
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {leftTab === "solution" && (
              <div className="space-y-3">
                {solutionError && (
                  <div className="rounded border border-zinc-800 bg-zinc-900 p-4 text-zinc-300">
                    <div className="flex items-center gap-2 font-medium text-white">
                      <KeyRound className="h-4 w-4 text-amber-400" />
                      {t("workspace.solution.protectedTitle")}
                    </div>
                    <p className="mt-1.5 text-zinc-400">{solutionError}</p>
                  </div>
                )}
                {unlockedSolution && (
                  <div className="space-y-3">
                    <div className="rounded border border-emerald-900 bg-emerald-950/40 p-3 text-emerald-300">
                      {t("workspace.solution.unlocked")}
                    </div>
                    <p className="text-zinc-300 whitespace-pre-wrap">
                      {unlockedSolution.explanationMarkdown}
                    </p>
                    {unlockedSolution.files.map((sf) => (
                      <div key={sf.path}>
                        <div className="font-mono text-xs text-zinc-400 mb-1">{sf.path}</div>
                        <pre className="overflow-x-auto rounded border border-zinc-800 bg-zinc-950 p-3 font-mono text-[11px] text-zinc-200">
                          {sf.content}
                        </pre>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {leftTab === "history" && (
              <div className="space-y-2">
                {submissions.length === 0 ? (
                  <div className="flex items-center gap-2 text-zinc-500">
                    <History className="h-4 w-4" />
                    {t("workspace.history.empty")}
                  </div>
                ) : (
                  submissions.map((s) => (
                    <div
                      key={s.id}
                      className="rounded border border-zinc-800 bg-zinc-900/60 p-2.5 flex items-center justify-between"
                    >
                      <div>
                        <div className="font-medium text-zinc-100">
                          {s.passed ? t("workspace.status.passed") : statusLabel(s.status)}
                        </div>
                        <div className="font-mono text-[11px] text-zinc-500">
                          {date(s.createdAt, { dateStyle: "short", timeStyle: "medium" })}
                        </div>
                      </div>
                      <div className="font-mono text-xs text-zinc-200">
                        {s.score}/{s.maxPoints}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </aside>

        {/* CENTER PANEL: Monaco Editor */}
        <section className="lg:col-span-6 flex flex-col border-b lg:border-b-0 lg:border-r border-zinc-800 min-h-[460px]">
          <div className="flex items-center gap-1 overflow-x-auto border-b border-zinc-800 bg-[#12151C] px-2 pt-1.5">
            {files.map((f) => (
              <button
                key={f.path}
                type="button"
                onClick={() => setActivePath(f.path)}
                className={`inline-flex items-center gap-1.5 rounded-t border-t border-x px-3 py-1.5 font-mono text-xs cursor-pointer ${
                  activeFile?.path === f.path
                    ? "border-zinc-700 bg-[#0C0E12] text-white"
                    : "border-transparent bg-transparent text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <FolderOpen className="h-3 w-3 text-zinc-500" />
                {f.path}
                {f.readOnly && (
                  <span className="text-[10px] text-zinc-500">{t("workspace.editor.readOnlyTag")}</span>
                )}
              </button>
            ))}
          </div>

          <div className="flex-1 min-h-[380px]">
            {activeFile && (
              <ConsinzoMonacoEditor
                filePath={activeFile.path}
                value={activeFile.content}
                readOnly={activeFile.readOnly}
                theme={resolvedTheme === "dark" ? "vs-dark" : "vs"}
                diagnostics={result?.diagnostics ?? []}
                antiCheatMode={proctoringActive}
                onClipboardBlocked={handleClipboardBlocked}
                onChange={updateActiveContent}
                onSave={runPublicTests}
              />
            )}
          </div>

          {/* BOTTOM TERMINAL / LOGS PANEL */}
          <div className="h-48 border-t border-zinc-800 bg-[#090B0E] flex flex-col">
            <div className="flex items-center justify-between border-b border-zinc-800 px-3 py-1.5 text-[11px] font-mono text-zinc-400">
              <span className="flex items-center gap-1.5">
                <Terminal className="h-3.5 w-3.5 text-zinc-400" />
                {manifest.ecosystem === "near"
                  ? t("workspace.logs.titleNear")
                  : t("workspace.logs.titleEvm")}
              </span>
              {result && (
                <span>
                  {result.averageGasUsed
                    ? t("workspace.logs.summaryWithGas", {
                        compiler: result.compilerVersion.split("+")[0] ?? "",
                        duration: result.totalDurationMs,
                        gas: number(result.averageGasUsed),
                      })
                    : t("workspace.logs.summary", {
                        compiler: result.compilerVersion.split("+")[0] ?? "",
                        duration: result.totalDurationMs,
                      })}
                </span>
              )}
            </div>
            <div className="flex-1 overflow-y-auto p-3 font-mono text-xs space-y-1">
              {!result ? (
                <div className="text-zinc-500">
                  {manifest.ecosystem === "near"
                    ? t("workspace.logs.readyNear")
                    : t("workspace.logs.readyEvm")}
                </div>
              ) : (
                result.sanitizedLogs.map((line, i) => (
                  <div
                    key={i}
                    className={
                      line.includes("[FAIL]") || line.includes("[error]")
                        ? "text-red-400"
                        : line.includes("[PASS]")
                          ? "text-emerald-400"
                          : "text-zinc-300"
                    }
                  >
                    {line}
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        {/* RIGHT PANEL: Public Tests & Evaluation Summary */}
        <aside
          className={`lg:col-span-3 flex flex-col bg-[#12151C] p-4 space-y-4 overflow-y-auto ${proctoringActive ? "select-none" : ""}`}
          onCopyCapture={(e) => {
            if (!proctoringActive) return;
            e.preventDefault();
            handleClipboardBlocked("copy");
          }}
          onContextMenuCapture={(e) => {
            if (!proctoringActive) return;
            e.preventDefault();
            handleClipboardBlocked("contextmenu");
          }}
        >
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              {t("workspace.evaluation.title")}
            </h2>
            {!result ? (
              <div className="mt-2 rounded border border-zinc-800 bg-zinc-900/50 p-3 text-xs text-zinc-400">
                {t("workspace.evaluation.empty")}
              </div>
            ) : (
              <div className="mt-2 rounded border border-zinc-800 bg-zinc-900/70 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-zinc-300">{t("workspace.evaluation.outcome")}</span>
                  <Badge
                    tone={result.status === "passed" ? "green" : "red"}
                    className={
                      result.status === "passed"
                        ? "border-emerald-800 bg-emerald-950 text-emerald-300"
                        : "border-red-800 bg-red-950 text-red-300"
                    }
                  >
                    {statusLabel(result.status)}
                  </Badge>
                </div>
                {typeof result.score === "number" && (
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-zinc-400">{t("workspace.evaluation.verifiedScore")}</span>
                    <span className="font-mono font-semibold text-white">
                      {result.score} / {result.maxPoints}
                    </span>
                  </div>
                )}
                {result.scoringBreakdown?.components && (
                  <div className="grid grid-cols-2 gap-1.5 border-t border-zinc-800 pt-2 font-mono text-[10px]">
                    <div className="flex justify-between rounded bg-zinc-950/60 px-2 py-1 text-zinc-300">
                      <span className="text-zinc-500">{t("workspace.evaluation.breakdown.functional")}</span>
                      <span>{result.scoringBreakdown.components.functionalCorrectness}</span>
                    </div>
                    <div className="flex justify-between rounded bg-zinc-950/60 px-2 py-1 text-zinc-300">
                      <span className="text-zinc-500">{t("workspace.evaluation.breakdown.security")}</span>
                      <span>{result.scoringBreakdown.components.securityInvariants}</span>
                    </div>
                    <div className="flex justify-between rounded bg-zinc-950/60 px-2 py-1 text-zinc-300">
                      <span className="text-zinc-500">{t("workspace.evaluation.breakdown.efficiency")}</span>
                      <span>{result.scoringBreakdown.components.efficiency}</span>
                    </div>
                    <div className="flex justify-between rounded bg-zinc-950/60 px-2 py-1 text-zinc-300">
                      <span className="text-zinc-500">{t("workspace.evaluation.breakdown.quality")}</span>
                      <span>{result.scoringBreakdown.components.codeQuality}</span>
                    </div>
                  </div>
                )}
                {result.hiddenTestsSummary && (
                  <div className="border-t border-zinc-800 pt-2 text-[11px] text-zinc-400">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1">
                        <Lock className="h-3 w-3" />
                        {t("workspace.evaluation.hiddenSuite")}
                      </span>
                      <span className="font-mono text-zinc-200">
                        {result.hiddenTestsSummary.evaluated
                          ? t("workspace.evaluation.hiddenPassed", {
                              passed: result.hiddenTestsSummary.passed,
                              total: result.hiddenTestsSummary.total,
                            })
                          : t("workspace.evaluation.hiddenNotEvaluated")}
                      </span>
                    </div>
                    {result.hiddenTestsSummary.notice && (
                      <p className="mt-1 text-zinc-500">{result.hiddenTestsSummary.notice}</p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              {t("workspace.tests.title")}
            </h2>
            <div className="mt-2 space-y-2">
              {!result ? (
                <div className="text-xs text-zinc-500">
                  {t("workspace.tests.empty")}
                </div>
              ) : result.publicTests.length === 0 ? (
                <div className="text-xs text-red-400">
                  {t("workspace.tests.compilationFailed")}
                </div>
              ) : (
                result.publicTests.map((test) => (
                  <div
                    key={`${test.contract}.${test.name}`}
                    className="rounded border border-zinc-800 bg-zinc-900/50 p-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 font-mono text-zinc-200 truncate">
                        {test.passed ? (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5 shrink-0 text-red-400" />
                        )}
                        {test.name}()
                      </span>
                      {typeof test.gasUsed === "number" && (
                        <span className="font-mono text-[11px] text-zinc-400 shrink-0">
                          {t("workspace.tests.gasUsed", { gas: number(test.gasUsed) })}
                        </span>
                      )}
                    </div>
                    {test.reason && (
                      <div className="mt-1.5 font-mono text-[11px] text-red-300 break-words">
                        <ChevronRight className="inline h-3 w-3" /> {test.reason}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
