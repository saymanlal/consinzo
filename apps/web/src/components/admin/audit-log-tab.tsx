"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { Badge, Button, Card, Input } from "@consinzo/ui";

interface AuditEntry {
  id: string;
  actorId: string;
  actorUsername?: string;
  action: string;
  targetType: string;
  targetId: string;
  reason?: string;
  ipAddress?: string;
  userAgent?: string;
  beforeState?: Record<string, unknown> | null;
  afterState?: Record<string, unknown> | null;
  createdAt: string;
}

export function AuditLogTab() {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery<{
    items: AuditEntry[];
    total: number;
    page: number;
    pageSize: number;
  }>({
    queryKey: ["admin-audit-logs", q, page],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), pageSize: "25" });
      if (q.trim()) params.set("q", q.trim());
      const res = await fetch(`/api/v1/admin/audit-logs?${params.toString()}`);
      if (!res.ok) return { items: [], total: 0, page: 1, pageSize: 25 };
      return res.json();
    },
  });

  const items = data?.items ?? [];
  const totalPages = Math.max(1, Math.ceil((data?.total ?? 0) / 25));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative max-w-sm flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-zinc-500" />
          <Input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Search action, target, actor, reason..."
            className="pl-8"
          />
        </div>
        <Badge tone="neutral">Append-Only (Immutable)</Badge>
      </div>

      <Card className="overflow-x-auto p-4">
        {isLoading ? (
          <div className="text-xs text-zinc-500">Loading audit logs...</div>
        ) : items.length === 0 ? (
          <div className="text-xs text-zinc-500">No audit log entries found.</div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-800 text-zinc-500">
                <th className="py-2">Timestamp</th>
                <th className="py-2">Actor</th>
                <th className="py-2">Action</th>
                <th className="py-2">Target</th>
                <th className="py-2">Reason / Diff</th>
                <th className="py-2">IP</th>
              </tr>
            </thead>
            <tbody>
              {items.map((log) => (
                <tr key={log.id} className="border-b border-zinc-900 align-top">
                  <td className="py-2 font-mono text-[11px] text-zinc-400">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td className="py-2 text-zinc-200">
                    {log.actorUsername ? `@${log.actorUsername}` : log.actorId.slice(0, 8)}
                  </td>
                  <td className="py-2">
                    <Badge tone="neutral">{log.action}</Badge>
                  </td>
                  <td className="py-2 font-mono text-[11px] text-zinc-300">
                    {log.targetType}:{log.targetId.slice(0, 12)}
                  </td>
                  <td className="py-2 max-w-xs text-[11px] text-zinc-400">
                    {log.reason && <div className="text-zinc-200">{log.reason}</div>}
                    {(log.beforeState || log.afterState) && (
                      <div className="truncate font-mono text-[10px] text-zinc-500">
                        {log.beforeState ? `before=${JSON.stringify(log.beforeState)} ` : ""}
                        {log.afterState ? `after=${JSON.stringify(log.afterState)}` : ""}
                      </div>
                    )}
                  </td>
                  <td className="py-2 font-mono text-[11px] text-zinc-500">
                    {log.ipAddress ?? "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <div className="mt-3 flex items-center justify-between text-xs text-zinc-500">
          <span>
            Page {page} of {totalPages} ({data?.total ?? 0} entries)
          </span>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="secondary"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Prev
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
