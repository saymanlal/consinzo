"use client";

import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, Search, UserPlus } from "lucide-react";
import { Badge, Button, Card, Input } from "@consinzo/ui";

interface UserRow {
  id: string;
  email: string;
  username: string;
  displayName: string;
  roles: string[];
  status: string;
  authProvider: string;
  walletAddress: string | null;
  totalPoints: number;
  challengesCompleted: number;
  lastLoginAt: string | null;
  createdAt: string;
}

interface UsersTabProps {
  permissions: string[];
  onRequireReauth: () => void;
  onImpersonationChanged: () => void;
}

export function UsersTab({
  permissions,
  onRequireReauth,
  onImpersonationChanged,
}: UsersTabProps) {
  const queryClient = useQueryClient();
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [sortBy, setSortBy] = useState<"createdAt" | "totalPoints" | "username">("createdAt");
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [detailUserId, setDetailUserId] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  // Invite form
  const [showInvite, setShowInvite] = useState(false);
  const [invEmail, setInvEmail] = useState("");
  const [invUsername, setInvUsername] = useState("");
  const [invDisplay, setInvDisplay] = useState("");
  const [invRole, setInvRole] = useState("user");

  // Detail action inputs
  const [pointsDelta, setPointsDelta] = useState("50");
  const [actionReason, setActionReason] = useState("");
  const [roleTarget, setRoleTarget] = useState("moderator");

  const { data, isLoading } = useQuery<{
    items: UserRow[];
    total: number;
    page: number;
    pageSize: number;
  }>({
    queryKey: ["admin-users", q, statusFilter, roleFilter, sortBy, page],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: "20",
        sortBy,
        sortDir: sortBy === "username" ? "asc" : "desc",
      });
      if (q.trim()) params.set("q", q.trim());
      if (statusFilter) params.set("status", statusFilter);
      if (roleFilter) params.set("role", roleFilter);
      const res = await fetch(`/api/v1/admin/users?${params.toString()}`);
      if (!res.ok) return { items: [], total: 0, page: 1, pageSize: 20 };
      return res.json();
    },
  });

  const { data: detail } = useQuery({
    queryKey: ["admin-user-detail", detailUserId],
    enabled: Boolean(detailUserId),
    queryFn: async () => {
      const res = await fetch(`/api/v1/admin/users/${detailUserId}`);
      if (!res.ok) return null;
      return res.json();
    },
  });

  async function runUserAction(
    userId: string,
    payload: Record<string, unknown>,
    confirmText?: string
  ) {
    if (confirmText && !window.confirm(confirmText)) return;
    setActionMsg(null);
    const res = await fetch(`/api/v1/admin/users/${userId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) {
      if (json?.error?.code === "REAUTH_REQUIRED") {
        onRequireReauth();
      }
      setActionMsg(json?.error?.message ?? "Action failed.");
      return;
    }
    setActionMsg("Action completed.");
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin-users"] }),
      queryClient.invalidateQueries({ queryKey: ["admin-user-detail", userId] }),
    ]);
  }

  async function handleRoleChange(username: string, grant: boolean) {
    setActionMsg(null);
    const res = await fetch("/api/v1/admin/roles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username,
        role: roleTarget,
        grant,
        reason: actionReason.trim() || undefined,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      if (json?.error?.code === "REAUTH_REQUIRED") onRequireReauth();
      setActionMsg(json?.error?.message ?? "Role change failed.");
      return;
    }
    setActionMsg(`Role ${roleTarget} ${grant ? "granted" : "revoked"}.`);
    await queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    await queryClient.invalidateQueries({ queryKey: ["admin-user-detail", detailUserId] });
  }

  async function handleImpersonate(userId: string) {
    const reason = actionReason.trim() || window.prompt("Reason for read-only View As User:");
    if (!reason || reason.trim().length < 3) return;
    const res = await fetch(`/api/v1/admin/users/${userId}/impersonate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason }),
    });
    const json = await res.json();
    if (!res.ok) {
      if (json?.error?.code === "REAUTH_REQUIRED") onRequireReauth();
      setActionMsg(json?.error?.message ?? "Could not start View As User.");
      return;
    }
    setActionMsg(`Viewing as @${json.impersonation.targetUsername} (read-only, 15m).`);
    onImpersonationChanged();
  }

  async function handleBulk(action: "suspend" | "restore" | "force_logout") {
    if (selectedIds.length === 0) return;
    if (!window.confirm(`Apply ${action} to ${selectedIds.length} user(s)?`)) return;
    const res = await fetch("/api/v1/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userIds: selectedIds, action, reason: actionReason || undefined }),
    });
    if (res.ok) {
      setSelectedIds([]);
      setActionMsg(`Bulk ${action} completed.`);
      await queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    }
  }

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/v1/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: invEmail,
        username: invUsername,
        displayName: invDisplay,
        role: invRole,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      if (json?.error?.code === "REAUTH_REQUIRED") onRequireReauth();
      setActionMsg(json?.error?.message ?? "Invite failed.");
      return;
    }
    setShowInvite(false);
    setInvEmail("");
    setInvUsername("");
    setInvDisplay("");
    setActionMsg(`Invited @${json.user.username}.`);
    await queryClient.invalidateQueries({ queryKey: ["admin-users"] });
  }

  const items = data?.items ?? [];
  const totalPages = Math.max(1, Math.ceil((data?.total ?? 0) / 20));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-zinc-500" />
            <Input
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Search user, email, wallet..."
              className="pl-8"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-xs text-zinc-200"
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="banned">Banned</option>
            <option value="deleted">Deleted</option>
          </select>
          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-xs text-zinc-200"
          >
            <option value="">All roles</option>
            <option value="super_admin">super_admin</option>
            <option value="admin">admin</option>
            <option value="content_manager">content_manager</option>
            <option value="moderator">moderator</option>
            <option value="support">support</option>
            <option value="organizer">organizer</option>
            <option value="developer">developer</option>
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-xs text-zinc-200"
          >
            <option value="createdAt">Newest</option>
            <option value="totalPoints">Points</option>
            <option value="username">Username</option>
          </select>
        </div>

        {permissions.includes("users:invite") && (
          <Button size="sm" onClick={() => setShowInvite((v) => !v)}>
            <UserPlus className="mr-1.5 h-3.5 w-3.5" /> Invite User
          </Button>
        )}
      </div>

      {actionMsg && (
        <div className="rounded border border-zinc-800 bg-zinc-900/70 px-3 py-2 text-xs text-emerald-300">
          {actionMsg}
        </div>
      )}

      {showInvite && (
        <Card className="p-4">
          <form onSubmit={handleInvite} className="grid gap-3 sm:grid-cols-5">
            <Input
              value={invEmail}
              onChange={(e) => setInvEmail(e.target.value)}
              placeholder="Email"
              type="email"
              required
            />
            <Input
              value={invUsername}
              onChange={(e) => setInvUsername(e.target.value)}
              placeholder="Username"
              required
            />
            <Input
              value={invDisplay}
              onChange={(e) => setInvDisplay(e.target.value)}
              placeholder="Display Name"
              required
            />
            <select
              value={invRole}
              onChange={(e) => setInvRole(e.target.value)}
              className="rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-xs text-zinc-200"
            >
              <option value="user">user</option>
              <option value="support">support</option>
              <option value="moderator">moderator</option>
              <option value="content_manager">content_manager</option>
              <option value="organizer">organizer</option>
              <option value="admin">admin</option>
            </select>
            <Button type="submit" size="sm">
              Create Invite
            </Button>
          </form>
        </Card>
      )}

      {selectedIds.length > 0 && permissions.includes("users:moderate") && (
        <div className="flex flex-wrap items-center gap-2 rounded border border-zinc-800 bg-zinc-900/60 px-3 py-2 text-xs">
          <span className="text-zinc-300">{selectedIds.length} selected</span>
          <Button size="sm" variant="secondary" onClick={() => handleBulk("suspend")}>
            Bulk Suspend
          </Button>
          <Button size="sm" variant="secondary" onClick={() => handleBulk("restore")}>
            Bulk Restore
          </Button>
          <Button size="sm" variant="secondary" onClick={() => handleBulk("force_logout")}>
            Bulk Force Logout
          </Button>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="overflow-x-auto p-4 lg:col-span-2">
          {isLoading ? (
            <div className="text-xs text-zinc-500">Loading users...</div>
          ) : items.length === 0 ? (
            <div className="text-xs text-zinc-500">No matching users found.</div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-800 text-zinc-500">
                  <th className="py-2 pr-2">
                    <input
                      type="checkbox"
                      checked={selectedIds.length === items.length && items.length > 0}
                      onChange={(e) =>
                        setSelectedIds(e.target.checked ? items.map((u) => u.id) : [])
                      }
                    />
                  </th>
                  <th className="py-2">User</th>
                  <th className="py-2">Roles</th>
                  <th className="py-2">Status</th>
                  <th className="py-2">Points</th>
                  <th className="py-2 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody>
                {items.map((u) => (
                  <tr key={u.id} className="border-b border-zinc-900 hover:bg-zinc-900/40">
                    <td className="py-2 pr-2">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(u.id)}
                        onChange={(e) =>
                          setSelectedIds((prev) =>
                            e.target.checked ? [...prev, u.id] : prev.filter((x) => x !== u.id)
                          )
                        }
                      />
                    </td>
                    <td className="py-2">
                      <div className="font-medium text-white">@{u.username}</div>
                      <div className="text-[11px] text-zinc-500">{u.email || u.authProvider}</div>
                    </td>
                    <td className="py-2">
                      <div className="flex flex-wrap gap-1">
                        {u.roles.map((r) => (
                          <Badge key={r} tone="neutral">
                            {r}
                          </Badge>
                        ))}
                      </div>
                    </td>
                    <td className="py-2">
                      <Badge tone={u.status === "active" ? "green" : "amber"}>
                        {u.status}
                      </Badge>
                    </td>
                    <td className="py-2 font-mono">{u.totalPoints}</td>
                    <td className="py-2 text-right">
                      <Button size="sm" variant="secondary" onClick={() => setDetailUserId(u.id)}>
                        Details
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <div className="mt-3 flex items-center justify-between text-xs text-zinc-500">
            <span>
              Page {page} of {totalPages} ({data?.total ?? 0} users)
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

        <Card className="space-y-4 p-4">
          {!detail?.user ? (
            <div className="text-xs text-zinc-500">
              Select a user to inspect profile, wallet, submissions, sessions, and moderation actions.
            </div>
          ) : (
            <div className="space-y-3 text-xs">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-white">@{detail.user.username}</h3>
                  <div className="text-zinc-400">{detail.user.displayName}</div>
                  <div className="text-zinc-500">{detail.user.email || "No email"}</div>
                </div>
                <Badge tone={detail.user.status === "active" ? "green" : "amber"}>
                  {detail.user.status}
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-2 rounded border border-zinc-800 bg-zinc-950/60 p-2.5 text-[11px]">
                <div>Auth: {detail.user.authProvider}</div>
                <div>Points: {detail.user.totalPoints}</div>
                <div>Solved: {detail.user.challengesCompleted}</div>
                <div>Certs: {detail.certificates?.length ?? 0}</div>
                <div className="col-span-2 truncate">
                  Wallet: {detail.user.walletAddress ?? "None"}
                </div>
              </div>

              <Input
                value={actionReason}
                onChange={(e) => setActionReason(e.target.value)}
                placeholder="Reason (required for points, ban, impersonation)"
              />

              {permissions.includes("users:points") && (
                <div className="flex gap-2">
                  <Input
                    value={pointsDelta}
                    onChange={(e) => setPointsDelta(e.target.value)}
                    className="w-24"
                    type="number"
                  />
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      runUserAction(detail.user.id, {
                        action: "adjust_points",
                        delta: Number(pointsDelta),
                        reason: actionReason,
                      })
                    }
                  >
                    Adjust Points
                  </Button>
                </div>
              )}

              {permissions.includes("users:roles") && (
                <div className="flex flex-wrap gap-1.5">
                  <select
                    value={roleTarget}
                    onChange={(e) => setRoleTarget(e.target.value)}
                    className="rounded border border-zinc-800 bg-zinc-950 px-2 py-1 text-xs text-zinc-200"
                  >
                    <option value="organizer">organizer</option>
                    <option value="support">support</option>
                    <option value="moderator">moderator</option>
                    <option value="content_manager">content_manager</option>
                    <option value="admin">admin</option>
                    <option value="super_admin">super_admin</option>
                  </select>
                  <Button size="sm" onClick={() => handleRoleChange(detail.user.username, true)}>
                    Grant
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => handleRoleChange(detail.user.username, false)}
                  >
                    Revoke
                  </Button>
                </div>
              )}

              <div className="flex flex-wrap gap-1.5 pt-1">
                {permissions.includes("users:support") && (
                  <>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        runUserAction(detail.user.id, { action: "force_logout", reason: actionReason })
                      }
                    >
                      Force Logout
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        runUserAction(detail.user.id, { action: "password_reset", reason: actionReason })
                      }
                    >
                      Send Reset
                    </Button>
                  </>
                )}
                {permissions.includes("users:moderate") && (
                  <>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        runUserAction(
                          detail.user.id,
                          { action: "suspend", reason: actionReason || "Suspended by admin" },
                          "Suspend this user?"
                        )
                      }
                    >
                      Suspend
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        runUserAction(
                          detail.user.id,
                          { action: "ban", reason: actionReason || "Banned by admin" },
                          "Ban this user? (Requires recent re-auth)"
                        )
                      }
                    >
                      Ban
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => runUserAction(detail.user.id, { action: "restore" })}
                    >
                      Restore
                    </Button>
                  </>
                )}
                {permissions.includes("users:impersonate") && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => handleImpersonate(detail.user.id)}
                  >
                    <Eye className="mr-1 h-3.5 w-3.5" /> View As User
                  </Button>
                )}
                {permissions.includes("users:delete") && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      runUserAction(
                        detail.user.id,
                        { action: "delete_anonymise", reason: actionReason || "Admin deletion" },
                        "PERMANENT: Delete & anonymise this account?"
                      )
                    }
                  >
                    Delete / Anonymise
                  </Button>
                )}
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
