"use client";

import React, { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, FileSpreadsheet } from "lucide-react";
import { Badge, Button, Card, Input } from "@consinzo/ui";

type ExportDataset =
  | "users"
  | "submissions"
  | "competitions"
  | "certificates"
  | "feedback"
  | "audit_logs";

interface ExportJobSummary {
  id: string;
  dataset: ExportDataset;
  format: "csv" | "xlsx" | "json";
  includesPii?: boolean;
  includes_pii?: boolean;
  rowCount?: number;
  row_count?: number;
  status: string;
  reason: string;
  expiresAt?: string;
  expires_at?: string;
  downloadedAt?: string | null;
  downloaded_at?: string | null;
  createdAt?: string;
  created_at?: string;
}

const PII_DATASETS = new Set<ExportDataset>(["users", "feedback"]);

export function ExportsTab({
  permissions,
  onRequireReauth,
}: {
  permissions: string[];
  onRequireReauth: () => void;
}) {
  const queryClient = useQueryClient();
  const canPii = permissions.includes("exports:pii");

  const [dataset, setDataset] = useState<ExportDataset>("submissions");
  const [format, setFormat] = useState<"csv" | "xlsx" | "json">("csv");
  const [selectedCols, setSelectedCols] = useState<string[]>([]);
  const [reason, setReason] = useState("");
  const [latestDownloadUrl, setLatestDownloadUrl] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [creating, setCreating] = useState(false);

  const { data, isLoading } = useQuery<{
    jobs: ExportJobSummary[];
    allowedColumns: Record<ExportDataset, string[]>;
  }>({
    queryKey: ["admin-exports"],
    queryFn: async () => {
      const res = await fetch("/api/v1/admin/exports");
      if (!res.ok) return { jobs: [], allowedColumns: {} as Record<ExportDataset, string[]> };
      return res.json();
    },
  });

  const availableCols = data?.allowedColumns?.[dataset] ?? [];

  useEffect(() => {
    setSelectedCols(availableCols);
  }, [dataset, data?.allowedColumns]);

  async function handleCreateExport(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    setLatestDownloadUrl(null);
    setCreating(true);
    try {
      const res = await fetch("/api/v1/admin/exports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dataset,
          format,
          columns: selectedCols,
          reason: reason.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        if (json?.error?.code === "REAUTH_REQUIRED") {
          onRequireReauth();
        }
        setNotice({
          tone: "error",
          text: json?.error?.message ?? "Export failed.",
        });
        return;
      }
      setLatestDownloadUrl(json.job?.downloadUrl ?? null);
      setNotice({
        tone: "ok",
        text: `Export ready (${json.job?.rowCount ?? 0} rows). Single-use link expires in 15m.`,
      });
      setReason("");
      await queryClient.invalidateQueries({ queryKey: ["admin-exports"] });
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-4">
      <Card className="space-y-4 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
            <FileSpreadsheet className="h-4 w-4 text-emerald-400" /> Data Export (CSV / XLSX / JSON)
          </h3>
          <Badge tone="neutral">Re-auth Required · CSV Formula Neutralized</Badge>
        </div>

        <form onSubmit={handleCreateExport} className="space-y-3">
          <div className="grid gap-3 md:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] text-zinc-400">Dataset</label>
              <select
                value={dataset}
                onChange={(e) => setDataset(e.target.value as ExportDataset)}
                className="w-full rounded border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-white"
              >
                <option value="submissions">Submissions</option>
                <option value="competitions">Competitions</option>
                <option value="certificates">Certificates</option>
                <option value="audit_logs">Audit Logs</option>
                <option value="users" disabled={!canPii}>
                  Users (PII — super_admin only)
                </option>
                <option value="feedback" disabled={!canPii}>
                  Feedback / Inbox (PII — super_admin only)
                </option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-zinc-400">Format</label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as "csv" | "xlsx" | "json")}
                className="w-full rounded border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-white"
              >
                <option value="csv">CSV</option>
                <option value="xlsx">XLSX</option>
                <option value="json">JSON</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-zinc-400">
                Reason (required & logged)
              </label>
              <Input
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Monthly compliance audit"
                required
                minLength={3}
              />
            </div>
          </div>

          {availableCols.length > 0 && (
            <div>
              <div className="mb-1 text-[11px] text-zinc-400">Columns</div>
              <div className="flex flex-wrap gap-2">
                {availableCols.map((col) => {
                  const checked = selectedCols.includes(col);
                  return (
                    <label
                      key={col}
                      className="flex cursor-pointer items-center gap-1 rounded border border-zinc-800 px-2 py-1 text-[11px] text-zinc-300"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setSelectedCols((prev) =>
                            checked ? prev.filter((c) => c !== col) : [...prev, col]
                          )
                        }
                      />
                      {col}
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {PII_DATASETS.has(dataset) && !canPii && (
            <div className="text-xs text-red-400">
              Only super_admin can export personal data (users / feedback).
            </div>
          )}

          <div className="flex justify-end">
            <Button type="submit" size="sm" disabled={creating || selectedCols.length === 0}>
              {creating ? "Generating..." : "Create Export Job"}
            </Button>
          </div>
        </form>

        {notice && (
          <div
            className={`rounded border px-3 py-2 text-xs ${
              notice.tone === "ok"
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
                : "border-red-500/40 bg-red-500/10 text-red-200"
            }`}
          >
            {notice.text}
          </div>
        )}

        {latestDownloadUrl && (
          <div className="flex items-center justify-between rounded border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs">
            <span className="text-emerald-200">
              Single-use download link ready (valid for 15 minutes):
            </span>
            <a
              href={latestDownloadUrl}
              className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 font-medium text-white hover:bg-emerald-500"
            >
              <Download className="h-3.5 w-3.5" /> Download Now
            </a>
          </div>
        )}
      </Card>

      <Card className="overflow-x-auto p-4">
        <h3 className="mb-3 text-sm font-semibold text-white">Your Recent Export Jobs</h3>
        {isLoading ? (
          <div className="text-xs text-zinc-500">Loading export history...</div>
        ) : (data?.jobs ?? []).length === 0 ? (
          <div className="text-xs text-zinc-500">No export jobs created yet.</div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-800 text-zinc-500">
                <th className="py-2">Dataset</th>
                <th className="py-2">Format</th>
                <th className="py-2">Rows</th>
                <th className="py-2">Reason</th>
                <th className="py-2">Status</th>
                <th className="py-2">Expires</th>
              </tr>
            </thead>
            <tbody>
              {data?.jobs.map((j) => {
                const downloaded = Boolean(j.downloadedAt ?? j.downloaded_at);
                const expires = j.expiresAt ?? j.expires_at ?? "";
                return (
                  <tr key={j.id} className="border-b border-zinc-900">
                    <td className="py-2 font-medium text-white">{j.dataset}</td>
                    <td className="py-2 uppercase text-zinc-300">{j.format}</td>
                    <td className="py-2 text-zinc-300">{j.rowCount ?? j.row_count ?? 0}</td>
                    <td className="py-2 text-zinc-400">{j.reason}</td>
                    <td className="py-2">
                      <Badge tone={downloaded ? "neutral" : "green"}>
                        {downloaded ? "Downloaded (Used)" : j.status}
                      </Badge>
                    </td>
                    <td className="py-2 text-zinc-500">
                      {expires ? new Date(expires).toLocaleString() : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
