"use client";

import React from "react";
import { History } from "lucide-react";
import type { OrganizerOverview } from "./api";
import { EmptyState, Panel, PanelHeader } from "./ui";

const ACTION_LABELS: Record<string, string> = {
  "contest.created": "Created the event",
  "contest.updated": "Edited the event",
  "contest.status_changed": "Changed the status",
  "contest.deleted": "Deleted the event",
  "contest.announcement_posted": "Posted an announcement",
  "contest.announcement_edited": "Edited an announcement",
  "contest.announcement_deleted": "Deleted an announcement",
  "contest.prizes_updated": "Updated prizes",
  "contest.prizes_allotted": "Allotted prizes from standings",
  "contest.registration_added": "Added an attendee",
  "contest.registration_updated": "Updated an attendee",
  "contest.registration_removed": "Removed attendees",
  "contest.registrations_bulk_updated": "Updated attendees in bulk",
  "contest.registrations_imported": "Imported attendees",
  "contest.registrations_exported": "Exported the attendee list",
  "contest.integrity_scanned": "Ran an integrity scan",
};

function describe(metadata: Record<string, unknown> | undefined): string {
  if (!metadata) return "";
  const parts: string[] = [];
  if (typeof metadata.from === "string" && typeof metadata.to === "string") {
    parts.push(`${metadata.from} → ${metadata.to}`);
  }
  if (Array.isArray(metadata.fields) && metadata.fields.length > 0) {
    parts.push(metadata.fields.slice(0, 6).join(", "));
  }
  for (const key of ["action", "count", "added", "waitlisted", "duplicates", "title"] as const) {
    const value = metadata[key];
    if (typeof value === "string" || typeof value === "number") parts.push(`${key}: ${value}`);
  }
  return parts.join(" · ");
}

export function ActivityPanel({ logs }: { logs: OrganizerOverview["auditLogs"] }) {
  return (
    <Panel>
      <PanelHeader
        title="Activity"
        icon={<History className="h-4 w-4 text-blue-700" />}
        description="The last 40 changes to your events. Every change made here is recorded."
      />
      {logs.length === 0 ? (
        <EmptyState title="No activity yet">Changes you make to events will be listed here.</EmptyState>
      ) : (
        <ul className="divide-y divide-zinc-200">
          {logs.map((log) => {
            const detail = describe(log.metadata);
            return (
              <li key={log.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-5 py-3">
                <div className="min-w-0">
                  <span className="text-sm text-zinc-900">{ACTION_LABELS[log.action] ?? log.action}</span>{" "}
                  <span className="font-mono text-xs text-zinc-600">{log.targetId}</span>
                  {detail && <p className="mt-0.5 break-words text-xs text-zinc-600">{detail}</p>}
                </div>
                <time dateTime={log.createdAt} className="shrink-0 text-xs tabular-nums text-zinc-500">
                  {new Date(log.createdAt).toLocaleString()}
                </time>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
