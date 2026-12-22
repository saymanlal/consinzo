"use client";

import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { EyeOff, Lock, ShieldAlert } from "lucide-react";
import { Badge, Button, Card, Input } from "@consinzo/ui";
import { AuditLogTab } from "@/components/admin/audit-log-tab";
import { CompetitionsTab } from "@/components/admin/competitions-tab";
import { ContentTab } from "@/components/admin/content-tab";
import { ExportsTab } from "@/components/admin/exports-tab";
import { MfaGate } from "@/components/admin/mfa-gate";
import { OverviewTab } from "@/components/admin/overview-tab";
import { SecurityTab } from "@/components/admin/security-tab";
import { SubmissionsRunnersTab } from "@/components/admin/submissions-runners-tab";
import { SupportTab } from "@/components/admin/support-tab";
import { UsersTab } from "@/components/admin/users-tab";

interface AdminSessionState {
  user: {
    id: string;
    email: string;
    username: string;
    displayName: string;
    roles: string[];
  };
  permissions: string[];
  mfa: {
    enrolled: boolean;
    verified: boolean;
    lastVerifiedAt: string | null;
  };
  adminSession: {
    active: boolean;
    id?: string;
    expiresAt?: string;
    elevatedUntil?: string | null;
  };
  impersonation: {
    id: string;
    targetUserId: string;
    targetUsername?: string;
    expiresAt: string;
  } | null;
}

type AdminTab =
  | "overview"
  | "users"
  | "content"
  | "submissions"
  | "competitions"
  | "support"
  | "security"
  | "exports"
  | "audit";

export default function AdminDashboardPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<AdminTab>("overview");
  const [showReauth, setShowReauth] = useState(false);
  const [reauthCode, setReauthCode] = useState("");
  const [reauthError, setReauthError] = useState<string | null>(null);

  const { data, isLoading, error } = useQuery<AdminSessionState>({
    queryKey: ["admin-session-state"],
    queryFn: async () => {
      const res = await fetch("/api/v1/admin/session", { cache: "no-store" });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j?.error?.message ?? "Administrative authorization required.");
      }
      return res.json();
    },
  });

  async function handleReauth(e: React.FormEvent) {
    e.preventDefault();
    setReauthError(null);
    const res = await fetch("/api/v1/admin/reauth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: reauthCode.trim() }),
    });
    const json = await res.json();
    if (!res.ok) {
      setReauthError(json?.error?.message ?? "Re-authentication failed.");
      return;
    }
    setReauthCode("");
    setShowReauth(false);
    await queryClient.invalidateQueries({ queryKey: ["admin-session-state"] });
  }

  async function handleLockSession() {
    await fetch("/api/v1/admin/session", { method: "DELETE" });
    await queryClient.invalidateQueries({ queryKey: ["admin-session-state"] });
  }

  async function handleExitImpersonation() {
    if (!data?.impersonation) return;
    await fetch(`/api/v1/admin/users/${data.impersonation.targetUserId}/impersonate`, {
      method: "DELETE",
    });
    await queryClient.invalidateQueries({ queryKey: ["admin-session-state"] });
  }

  if (isLoading) {
    return <div className="p-8 text-xs text-zinc-500">Checking administrative authorization...</div>;
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-12">
        <Card className="space-y-3 border-red-500/30 p-6">
          <div className="flex items-center gap-2 text-red-400">
            <ShieldAlert className="h-5 w-5" />
            <h1 className="text-lg font-semibold text-white">Administrative Access Restricted</h1>
          </div>
          <p className="text-xs text-zinc-400">
            {error instanceof Error
              ? error.message
              : "Sign in with an authorized staff account to access /admin."}
          </p>
        </Card>
      </div>
    );
  }

  if (!data.mfa.enrolled || !data.mfa.verified || !data.adminSession.active) {
    return (
      <MfaGate
        username={data.user.username}
        roles={data.user.roles}
        mfaEnrolled={data.mfa.enrolled}
        mfaVerified={data.mfa.verified}
        onSuccess={() => queryClient.invalidateQueries({ queryKey: ["admin-session-state"] })}
      />
    );
  }

  const perms = data.permissions;
  const tabs: Array<{ id: AdminTab; label: string; visible: boolean }> = [
    { id: "overview", label: "Overview", visible: perms.includes("overview:read") },
    { id: "users", label: "Users", visible: perms.includes("users:read") },
    { id: "content", label: "Content", visible: perms.includes("content:read") },
    {
      id: "submissions",
      label: "Submissions & Runners",
      visible: perms.includes("submissions:read") || perms.includes("runners:read"),
    },
    { id: "support", label: "Support & Flags", visible: perms.includes("inbox:read") },
    { id: "competitions", label: "Competitions & Certs", visible: perms.includes("competitions:read") },
    { id: "security", label: "Security", visible: perms.includes("security:read") },
    { id: "exports", label: "Exports", visible: perms.includes("exports:non_pii") },
    { id: "audit", label: "Audit Log", visible: perms.includes("audit:read") },
  ];

  const isElevated =
    Boolean(data.adminSession.elevatedUntil) &&
    new Date(data.adminSession.elevatedUntil!).getTime() > Date.now();

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      {data.impersonation && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
          <span>
            <strong>READ-ONLY VIEW AS USER:</strong> @{data.impersonation.targetUsername ?? data.impersonation.targetUserId} (expires{" "}
            {new Date(data.impersonation.expiresAt).toLocaleTimeString()})
          </span>
          <Button size="sm" variant="secondary" onClick={handleExitImpersonation}>
            <EyeOff className="mr-1.5 h-3.5 w-3.5" /> Exit View
          </Button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-4">
        <div>
          <h1 className="text-xl font-semibold text-white">CONSINZO Super Admin Console</h1>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-zinc-400">
            <span>@{data.user.username}</span>
            {data.user.roles.map((r) => (
              <Badge key={r} tone="neutral">
                {r}
              </Badge>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={isElevated ? "green" : "neutral"}>
            {isElevated ? "Elevated (10m)" : "Standard Admin Session"}
          </Badge>
          <Button size="sm" variant="secondary" onClick={() => setShowReauth((v) => !v)}>
            Re-authenticate
          </Button>
          <Button size="sm" variant="secondary" onClick={handleLockSession}>
            <Lock className="mr-1.5 h-3.5 w-3.5" /> Lock Session
          </Button>
        </div>
      </div>

      {showReauth && (
        <Card className="p-4">
          <form onSubmit={handleReauth} className="flex flex-wrap items-center gap-3">
            <Input
              value={reauthCode}
              onChange={(e) => setReauthCode(e.target.value)}
              placeholder="Enter 6-digit MFA code to elevate for 10m"
              className="max-w-xs"
              required
            />
            <Button type="submit" size="sm">
              Elevate Session
            </Button>
            {reauthError && <span className="text-xs text-red-400">{reauthError}</span>}
          </form>
        </Card>
      )}

      <div className="flex flex-wrap gap-2">
        {tabs
          .filter((t) => t.visible)
          .map((t) => (
            <Button
              key={t.id}
              size="sm"
              variant={tab === t.id ? "primary" : "secondary"}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </Button>
          ))}
      </div>

      {tab === "overview" && perms.includes("overview:read") && <OverviewTab />}
      {tab === "users" && perms.includes("users:read") && (
        <UsersTab
          permissions={perms}
          onRequireReauth={() => setShowReauth(true)}
          onImpersonationChanged={() =>
            queryClient.invalidateQueries({ queryKey: ["admin-session-state"] })
          }
        />
      )}
      {tab === "content" && perms.includes("content:read") && <ContentTab permissions={perms} />}
      {tab === "submissions" &&
        (perms.includes("submissions:read") || perms.includes("runners:read")) && (
          <SubmissionsRunnersTab permissions={perms} />
        )}
      {tab === "support" && perms.includes("inbox:read") && <SupportTab permissions={perms} />}
      {tab === "competitions" && perms.includes("competitions:read") && (
        <CompetitionsTab permissions={perms} />
      )}
      {tab === "security" && perms.includes("security:read") && (
        <SecurityTab permissions={perms} />
      )}
      {tab === "exports" && perms.includes("exports:non_pii") && (
        <ExportsTab permissions={perms} onRequireReauth={() => setShowReauth(true)} />
      )}
      {tab === "audit" && perms.includes("audit:read") && <AuditLogTab />}
    </div>
  );
}
