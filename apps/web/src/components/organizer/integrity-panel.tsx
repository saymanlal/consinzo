"use client";

import React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Ban, RefreshCw, ShieldCheck } from "lucide-react";
import { Badge, Button, cn } from "@consinzo/ui";
import { humanize } from "@/lib/organizer/event-model";
import { api, errorMessage, standingsKey, type OrganizerEvent } from "./api";
import { useOrganizer } from "./context";
import { EmptyState, Panel, PanelHeader, Stat } from "./ui";

interface IntegrityReport {
  flaggedCount: number;
  pendingCount: number;
  confirmedCount: number;
  disqualifiedCount: number;
  clipboardAlertCount: number;
  clipboardAlerts: Array<{
    username: string;
    challengeSlug: string;
    blockedClipboardAttempts: number;
    blockedBulkInsertAttempts: number;
  }>;
  flags: Array<{
    id: string;
    challengeSlug: string;
    userAUsername: string;
    userBUsername: string;
    similarityPercent: number;
    severity: "high" | "critical";
    status: "pending_review" | "confirmed_plagiarism" | "dismissed_false_positive";
    reason: string;
  }>;
  disqualifications: Array<{ userId: string; username: string; reason: string; disqualifiedAt: string }>;
}

type Decision = {
  flagId: string;
  decision: "confirmed_plagiarism" | "dismissed_false_positive";
  disqualifyTarget: "later_submitter" | "both" | "none";
};

export function IntegrityPanel({ event }: { event: OrganizerEvent }) {
  const { notify } = useOrganizer();
  const queryClient = useQueryClient();
  const url = `/api/v1/contests/${event.slug}/integrity`;
  const key = ["organizer-integrity", event.slug];

  const { data, isLoading, error } = useQuery({
    queryKey: key,
    queryFn: () => api<{ report: IntegrityReport }>(url),
    staleTime: 30_000,
  });

  const scan = useMutation({
    mutationFn: () => api<{ report: IntegrityReport }>(url, { method: "POST", body: { action: "scan" } }),
    onSuccess: (result) => {
      queryClient.setQueryData(key, result);
      notify(
        "success",
        result.report.flaggedCount === 0
          ? "Scan finished. No similar submissions found."
          : `Scan finished. ${result.report.flaggedCount} similar ${result.report.flaggedCount === 1 ? "pair" : "pairs"} found.`
      );
    },
    onError: (err) => notify("error", errorMessage(err)),
  });

  const review = useMutation({
    mutationFn: (input: Decision) => api<{ report: IntegrityReport }>(url, { method: "POST", body: { action: "review", ...input } }),
    onSuccess: (result, input) => {
      queryClient.setQueryData(key, result);
      void queryClient.invalidateQueries({ queryKey: standingsKey(event.slug) });
      notify(
        "success",
        input.decision === "confirmed_plagiarism" ? "Plagiarism confirmed and standings updated." : "Flag dismissed as a false positive."
      );
    },
    onError: (err) => notify("error", errorMessage(err)),
  });

  const report = data?.report;
  if (event.challengeSlugs.length === 0) {
    return (
      <Panel>
        <EmptyState icon={<ShieldCheck className="h-7 w-7" />} title="Nothing to scan">
          This event has no coding challenges, so there are no submissions to compare.
        </EmptyState>
      </Panel>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Flagged pairs" value={report?.flaggedCount ?? "–"} />
        <Stat label="Waiting for review" value={report?.pendingCount ?? "–"} tone={report?.pendingCount ? "warn" : "neutral"} />
        <Stat label="Confirmed" value={report?.confirmedCount ?? "–"} tone={report?.confirmedCount ? "bad" : "neutral"} />
        <Stat label="Disqualified" value={report?.disqualifiedCount ?? "–"} tone={report?.disqualifiedCount ? "bad" : "neutral"} />
      </div>

      <Panel>
        <PanelHeader
          title="Fair-play review"
          icon={<ShieldCheck className="h-4 w-4 text-emerald-600" />}
          description={`Submissions are compared across entrants. Pairs at or above ${event.fairPlay?.similarityThreshold ?? 78}% similarity are flagged.`}
          actions={
            <Button size="sm" variant="outline" disabled={scan.isPending} onClick={() => scan.mutate()}>
              <RefreshCw className={cn("h-3.5 w-3.5", scan.isPending && "animate-spin")} />
              {scan.isPending ? "Scanning" : "Run scan"}
            </Button>
          }
        />

        {isLoading ? (
          <div className="m-5 h-32 animate-pulse rounded-md bg-zinc-50" />
        ) : error ? (
          <p className="m-5 rounded-md border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-zinc-800">
            Could not load the integrity report. {errorMessage(error)}
          </p>
        ) : !report || report.flags.length === 0 ? (
          <EmptyState icon={<ShieldCheck className="h-7 w-7" />} title="No similar submissions flagged">
            Run a scan after submissions come in to compare them again.
          </EmptyState>
        ) : (
          <ul className="divide-y divide-zinc-200">
            {report.flags.map((flag) => {
              const busy = review.isPending && review.variables.flagId === flag.id;
              return (
                <li key={flag.id} className={cn("space-y-2 px-5 py-4", busy && "opacity-60")}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-mono text-sm text-zinc-950">
                      @{flag.userAUsername} ↔ @{flag.userBUsername}
                      <span className="ml-2 text-xs text-zinc-600">{flag.challengeSlug}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone={flag.severity === "critical" ? "red" : "amber"}>
                        {flag.similarityPercent}% similar
                      </Badge>
                      <Badge
                        tone={
                          flag.status === "confirmed_plagiarism" ? "red" : flag.status === "dismissed_false_positive" ? "neutral" : "amber"
                        }
                      >
                        {humanize(flag.status)}
                      </Badge>
                    </div>
                  </div>
                  <p className="text-sm text-zinc-700">{flag.reason}</p>
                  {flag.status === "pending_review" && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      <Button
                        size="sm"
                        variant="danger"
                        disabled={busy}
                        onClick={() => review.mutate({ flagId: flag.id, decision: "confirmed_plagiarism", disqualifyTarget: "later_submitter" })}
                      >
                        <Ban className="h-3.5 w-3.5" />
                        Disqualify later submitter (@{flag.userBUsername})
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busy}
                        onClick={() => review.mutate({ flagId: flag.id, decision: "confirmed_plagiarism", disqualifyTarget: "both" })}
                      >
                        Disqualify both
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busy}
                        onClick={() => review.mutate({ flagId: flag.id, decision: "dismissed_false_positive", disqualifyTarget: "none" })}
                      >
                        Dismiss as false positive
                      </Button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      {report && report.clipboardAlertCount > 0 && (
        <Panel>
          <PanelHeader
            title={`Blocked paste attempts (${report.clipboardAlertCount})`}
            description="Entrants whose editor blocked a paste or a bulk insert during the event."
          />
          <ul className="divide-y divide-zinc-200">
            {report.clipboardAlerts.map((alert, index) => (
              <li key={`${alert.username}-${alert.challengeSlug}-${index}`} className="flex flex-wrap justify-between gap-2 px-5 py-2.5 text-sm">
                <span className="font-mono text-zinc-900">
                  @{alert.username} <span className="text-xs text-zinc-600">{alert.challengeSlug}</span>
                </span>
                <span className="text-xs text-zinc-600">
                  {alert.blockedClipboardAttempts} paste, {alert.blockedBulkInsertAttempts} bulk insert
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {report && report.disqualifications.length > 0 && (
        <Panel>
          <PanelHeader title={`Disqualified (${report.disqualifications.length})`} />
          <ul className="divide-y divide-zinc-200">
            {report.disqualifications.map((d) => (
              <li key={d.userId} className="px-5 py-2.5 text-sm">
                <span className="font-mono text-zinc-900">@{d.username}</span>
                <span className="ml-2 text-zinc-700">{d.reason}</span>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  );
}
