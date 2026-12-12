"use client";

import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Flag, Mail, Megaphone } from "lucide-react";
import { Badge, Button, Card, Input } from "@consinzo/ui";
import { AdminInbox } from "@/components/admin-inbox";

interface SupportConsoleData {
  announcements: Array<{
    id: string;
    title: string;
    body: string;
    level: string;
    active: boolean;
    createdAt?: string;
    created_at?: string;
  }>;
  emailCampaigns: Array<{
    id: string;
    subject: string;
    status: string;
    recipientCount?: number;
    recipient_count?: number;
    createdAt?: string;
    created_at?: string;
  }>;
  featureFlags: Array<{
    key: string;
    enabled: boolean;
    description?: string;
    rolloutPct?: number;
    rollout_pct?: number;
  }>;
  maintenanceMode: {
    enabled?: boolean;
    message?: string;
  };
}

export function SupportTab({ permissions }: { permissions: string[] }) {
  const queryClient = useQueryClient();
  const [subTab, setSubTab] = useState<"inbox" | "announcements" | "campaigns" | "flags">("inbox");
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  const canManageAnnouncements = permissions.includes("announcements:manage");
  const canManageFlags = permissions.includes("flags:manage");

  const { data } = useQuery<SupportConsoleData>({
    queryKey: ["admin-support-console"],
    queryFn: async () => {
      const res = await fetch("/api/v1/admin/support");
      if (!res.ok) {
        return {
          announcements: [],
          emailCampaigns: [],
          featureFlags: [],
          maintenanceMode: { enabled: false, message: "" },
        };
      }
      return res.json();
    },
  });

  // Announcements state
  const [annTitle, setAnnTitle] = useState("");
  const [annBody, setAnnBody] = useState("");
  const [annLevel, setAnnLevel] = useState<"info" | "warning" | "maintenance">("info");

  // Email campaign state
  const [campSubject, setCampSubject] = useState("");
  const [campBody, setCampBody] = useState("");

  // Feature flag state
  const [flagKey, setFlagKey] = useState("");
  const [flagDesc, setFlagDesc] = useState("");
  const [flagEnabled, setFlagEnabled] = useState(true);
  const [maintMsg, setMaintMsg] = useState("");

  async function postSupportAction(payload: Record<string, unknown>, okMessage: string) {
    setNotice(null);
    const res = await fetch("/api/v1/admin/support", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) {
      setNotice({ tone: "error", text: json?.error?.message ?? "Action failed." });
      return false;
    }
    setNotice({ tone: "ok", text: okMessage });
    await queryClient.invalidateQueries({ queryKey: ["admin-support-console"] });
    return true;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant={subTab === "inbox" ? "primary" : "secondary"}
          onClick={() => setSubTab("inbox")}
        >
          Inbox & Triage
        </Button>
        <Button
          size="sm"
          variant={subTab === "announcements" ? "primary" : "secondary"}
          onClick={() => setSubTab("announcements")}
        >
          <Megaphone className="mr-1.5 h-3.5 w-3.5" /> Announcements
        </Button>
        <Button
          size="sm"
          variant={subTab === "campaigns" ? "primary" : "secondary"}
          onClick={() => setSubTab("campaigns")}
        >
          <Mail className="mr-1.5 h-3.5 w-3.5" /> Email Campaigns
        </Button>
        <Button
          size="sm"
          variant={subTab === "flags" ? "primary" : "secondary"}
          onClick={() => setSubTab("flags")}
        >
          <Flag className="mr-1.5 h-3.5 w-3.5" /> Feature Flags & Maintenance
        </Button>
      </div>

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

      {subTab === "inbox" && <AdminInbox />}

      {subTab === "announcements" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="space-y-3 p-4">
            <h3 className="text-sm font-semibold text-white">Create Announcement</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const ok = await postSupportAction(
                  {
                    type: "announcement",
                    title: annTitle,
                    body: annBody,
                    level: annLevel,
                    active: true,
                  },
                  "Announcement published."
                );
                if (ok) {
                  setAnnTitle("");
                  setAnnBody("");
                }
              }}
              className="space-y-3"
            >
              <Input
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
                placeholder="Announcement title"
                required
                disabled={!canManageAnnouncements}
              />
              <select
                value={annLevel}
                onChange={(e) => setAnnLevel(e.target.value as "info" | "warning" | "maintenance")}
                className="w-full rounded border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-white"
                disabled={!canManageAnnouncements}
              >
                <option value="info">Info</option>
                <option value="warning">Warning</option>
                <option value="maintenance">Maintenance</option>
              </select>
              <textarea
                value={annBody}
                onChange={(e) => setAnnBody(e.target.value)}
                rows={3}
                placeholder="Announcement message..."
                className="w-full rounded border border-zinc-800 bg-zinc-950 p-2 text-xs text-white"
                required
                disabled={!canManageAnnouncements}
              />
              {canManageAnnouncements && (
                <Button type="submit" size="sm">
                  Publish Announcement
                </Button>
              )}
            </form>
          </Card>

          <Card className="space-y-2 p-4">
            <h3 className="text-sm font-semibold text-white">Recent Announcements</h3>
            {(data?.announcements ?? []).length === 0 ? (
              <div className="text-xs text-zinc-500">No announcements yet.</div>
            ) : (
              data?.announcements.map((a) => (
                <div key={a.id} className="rounded border border-zinc-800 p-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-white">{a.title}</span>
                    <Badge tone={a.level === "warning" ? "amber" : "neutral"}>{a.level}</Badge>
                  </div>
                  <p className="mt-1 text-zinc-400">{a.body}</p>
                </div>
              ))
            )}
          </Card>
        </div>
      )}

      {subTab === "campaigns" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="space-y-3 p-4">
            <h3 className="text-sm font-semibold text-white">
              Send Email Campaign (Opt-Out Respected)
            </h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!window.confirm("Send email campaign to opted-in users?")) return;
                const ok = await postSupportAction(
                  { type: "campaign", subject: campSubject, body: campBody },
                  "Email campaign queued/sent to opted-in users."
                );
                if (ok) {
                  setCampSubject("");
                  setCampBody("");
                }
              }}
              className="space-y-3"
            >
              <Input
                value={campSubject}
                onChange={(e) => setCampSubject(e.target.value)}
                placeholder="Subject line"
                required
                disabled={!canManageAnnouncements}
              />
              <textarea
                value={campBody}
                onChange={(e) => setCampBody(e.target.value)}
                rows={4}
                placeholder="Email body (only sent to users with email_notifications = true)..."
                className="w-full rounded border border-zinc-800 bg-zinc-950 p-2 text-xs text-white"
                required
                disabled={!canManageAnnouncements}
              />
              {canManageAnnouncements && (
                <Button type="submit" size="sm">
                  Send to Opted-In Users
                </Button>
              )}
            </form>
          </Card>

          <Card className="space-y-2 p-4">
            <h3 className="text-sm font-semibold text-white">Campaign History</h3>
            {(data?.emailCampaigns ?? []).length === 0 ? (
              <div className="text-xs text-zinc-500">No campaigns sent yet.</div>
            ) : (
              data?.emailCampaigns.map((c) => (
                <div key={c.id} className="rounded border border-zinc-800 p-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-white">{c.subject}</span>
                    <Badge tone="green">{c.status}</Badge>
                  </div>
                  <div className="mt-1 text-zinc-400">
                    Recipients: {c.recipientCount ?? c.recipient_count ?? 0}
                  </div>
                </div>
              ))
            )}
          </Card>
        </div>
      )}

      {subTab === "flags" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="space-y-3 p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
              <AlertTriangle className="h-4 w-4 text-amber-400" /> Maintenance Mode
            </h3>
            <div className="text-xs text-zinc-400">
              Current status:{" "}
              <Badge tone={data?.maintenanceMode?.enabled ? "red" : "green"}>
                {data?.maintenanceMode?.enabled ? "MAINTENANCE ENABLED" : "Operational"}
              </Badge>
            </div>
            <Input
              value={maintMsg}
              onChange={(e) => setMaintMsg(e.target.value)}
              placeholder={data?.maintenanceMode?.message || "Maintenance banner message..."}
              disabled={!canManageFlags}
            />
            {canManageFlags && (
              <div className="flex gap-2">
                <Button
                  size="sm"
                  onClick={() => {
                    if (!window.confirm("Enable platform maintenance mode?")) return;
                    postSupportAction(
                      {
                        type: "maintenance_mode",
                        enabled: true,
                        message: maintMsg || "Scheduled maintenance in progress.",
                      },
                      "Maintenance mode enabled."
                    );
                  }}
                >
                  Enable Maintenance
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    postSupportAction(
                      { type: "maintenance_mode", enabled: false, message: "" },
                      "Maintenance mode disabled."
                    )
                  }
                >
                  Disable Maintenance
                </Button>
              </div>
            )}
          </Card>

          <Card className="space-y-3 p-4">
            <h3 className="text-sm font-semibold text-white">Feature Flags</h3>
            {canManageFlags && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const ok = await postSupportAction(
                    {
                      type: "feature_flag",
                      key: flagKey,
                      enabled: flagEnabled,
                      description: flagDesc,
                    },
                    `Feature flag ${flagKey} saved.`
                  );
                  if (ok) {
                    setFlagKey("");
                    setFlagDesc("");
                  }
                }}
                className="grid gap-2 sm:grid-cols-3"
              >
                <Input
                  value={flagKey}
                  onChange={(e) => setFlagKey(e.target.value)}
                  placeholder="flag.key"
                  required
                />
                <Input
                  value={flagDesc}
                  onChange={(e) => setFlagDesc(e.target.value)}
                  placeholder="Description"
                />
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-1 text-xs text-zinc-300">
                    <input
                      type="checkbox"
                      checked={flagEnabled}
                      onChange={(e) => setFlagEnabled(e.target.checked)}
                    />
                    Enabled
                  </label>
                  <Button type="submit" size="sm">
                    Save
                  </Button>
                </div>
              </form>
            )}
            <div className="space-y-1.5">
              {(data?.featureFlags ?? []).length === 0 ? (
                <div className="text-xs text-zinc-500">No feature flags configured.</div>
              ) : (
                data?.featureFlags.map((f) => (
                  <div
                    key={f.key}
                    className="flex items-center justify-between rounded border border-zinc-800 px-3 py-1.5 text-xs"
                  >
                    <div>
                      <span className="font-mono text-white">{f.key}</span>
                      {f.description && (
                        <span className="ml-2 text-zinc-500">{f.description}</span>
                      )}
                    </div>
                    <Badge tone={f.enabled ? "green" : "neutral"}>
                      {f.enabled ? "ON" : "OFF"}
                    </Badge>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
