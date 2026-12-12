"use client";

import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, Lock, ShieldAlert, ShieldBan, UserX } from "lucide-react";
import { Badge, Button, Card, Input } from "@consinzo/ui";

interface SecuritySeriesPoint {
  date: string;
  loginSuccess: number;
  loginFailure: number;
  signup: number;
  rateLimitHit: number;
  http401: number;
  http403: number;
  http429: number;
  http5xx: number;
  blockedRequest: number;
  sandboxViolation: number;
  suspiciousSubmission: number;
}

interface SecurityDashboardResponse {
  windowDays: number;
  totalEvents: number;
  series: SecuritySeriesPoint[];
  topOffendingIps: Array<{ ip: string; count: number; lastSeen: string }>;
  accountsUnderAttack: Array<{ userId: string; failures: number; lastSeen: string }>;
  blockedIps: Array<{ id: string; ipCidr: string; reason: string; expiresAt?: string }>;
  activeAdminSessions: Array<{
    id: string;
    userId: string;
    username: string;
    ipAddress: string;
    expiresAt: string;
  }>;
  recentAdminActions: Array<{
    id: string;
    actorId: string;
    action: string;
    targetType: string;
    targetId: string;
    createdAt: string;
  }>;
  alertRules: Array<{
    id: string;
    eventType: string;
    threshold: number;
    windowMinutes: number;
    channel: string;
    target: string;
    enabled: boolean;
  }>;
  alertEvents: Array<{
    id: string;
    eventType: string;
    severity: string;
    summary: string;
    delivered: boolean;
    createdAt: string;
  }>;
}

export function SecurityTab({ permissions }: { permissions: string[] }) {
  const queryClient = useQueryClient();
  const [days, setDays] = useState(7);
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [blockIpInput, setBlockIpInput] = useState("");
  const [blockReason, setBlockReason] = useState("");

  const [ruleEventType, setRuleEventType] = useState<
    "brute_force" | "role_change" | "bulk_export" | "sandbox_escape" | "error_spike"
  >("brute_force");
  const [ruleThreshold, setRuleThreshold] = useState("10");
  const [ruleWindow, setRuleWindow] = useState("15");
  const [ruleChannel, setRuleChannel] = useState<"email" | "webhook">("webhook");
  const [ruleTarget, setRuleTarget] = useState("");

  const canAct = permissions.includes("security:act");

  const { data, isLoading } = useQuery<SecurityDashboardResponse>({
    queryKey: ["admin-security-dashboard", days],
    queryFn: async () => {
      const res = await fetch(`/api/v1/admin/security?days=${days}`);
      if (!res.ok) throw new Error("Failed to load security dashboard");
      return res.json();
    },
  });

  async function postSecurityAction(payload: Record<string, unknown>, okText: string) {
    setNotice(null);
    const res = await fetch("/api/v1/admin/security", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) {
      setNotice({ tone: "error", text: json?.error?.message ?? "Security action failed." });
      return;
    }
    setNotice({ tone: "ok", text: okText });
    await queryClient.invalidateQueries({ queryKey: ["admin-security-dashboard"] });
  }

  const series = data?.series ?? [];
  const totals = series.reduce(
    (acc, p) => ({
      loginSuccess: acc.loginSuccess + p.loginSuccess,
      loginFailure: acc.loginFailure + p.loginFailure,
      signup: acc.signup + p.signup,
      rateLimitHit: acc.rateLimitHit + p.rateLimitHit,
      errors: acc.errors + p.http401 + p.http403 + p.http429 + p.http5xx,
      blocked: acc.blocked + p.blockedRequest,
      sandbox: acc.sandbox + p.sandboxViolation,
      suspicious: acc.suspicious + p.suspiciousSubmission,
    }),
    {
      loginSuccess: 0,
      loginFailure: 0,
      signup: 0,
      rateLimitHit: 0,
      errors: 0,
      blocked: 0,
      sandbox: 0,
      suspicious: 0,
    }
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
          <ShieldAlert className="h-4 w-4 text-red-400" /> Security Telemetry & Incident Response
        </h2>
        <div className="flex gap-2">
          {[1, 7, 30].map((d) => (
            <Button
              key={d}
              size="sm"
              variant={days === d ? "primary" : "secondary"}
              onClick={() => setDays(d)}
            >
              {d}d
            </Button>
          ))}
        </div>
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

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-3">
          <div className="text-[11px] text-zinc-400">Logins (Success / Failure)</div>
          <div className="mt-1 text-lg font-semibold text-white">
            {data?.totalEvents ? `${totals.loginSuccess} / ${totals.loginFailure}` : "No data yet"}
          </div>
        </Card>
        <Card className="p-3">
          <div className="text-[11px] text-zinc-400">Signups / Rate-Limit Hits</div>
          <div className="mt-1 text-lg font-semibold text-white">
            {data?.totalEvents ? `${totals.signup} / ${totals.rateLimitHit}` : "No data yet"}
          </div>
        </Card>
        <Card className="p-3">
          <div className="text-[11px] text-zinc-400">401/403/429/5xx & Blocked</div>
          <div className="mt-1 text-lg font-semibold text-white">
            {data?.totalEvents ? `${totals.errors} / ${totals.blocked}` : "No data yet"}
          </div>
        </Card>
        <Card className="p-3">
          <div className="text-[11px] text-zinc-400">Sandbox Violations / Suspicious</div>
          <div className="mt-1 text-lg font-semibold text-white">
            {data?.totalEvents ? `${totals.sandbox} / ${totals.suspicious}` : "No data yet"}
          </div>
        </Card>
      </div>

      <Card className="space-y-3 p-4">
        <h3 className="text-sm font-semibold text-white">Security Event Timeline</h3>
        {isLoading ? (
          <div className="text-xs text-zinc-500">Loading security timeline...</div>
        ) : series.length === 0 ? (
          <div className="text-xs text-zinc-500">No data yet</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-800 text-zinc-500">
                  <th className="py-1.5">Date</th>
                  <th className="py-1.5">Login OK</th>
                  <th className="py-1.5">Login Fail</th>
                  <th className="py-1.5">Signups</th>
                  <th className="py-1.5">Rate Hits</th>
                  <th className="py-1.5">401/403/429/5xx</th>
                  <th className="py-1.5">Blocked</th>
                  <th className="py-1.5">Sandbox</th>
                  <th className="py-1.5">Suspicious</th>
                </tr>
              </thead>
              <tbody>
                {series.map((p) => (
                  <tr key={p.date} className="border-b border-zinc-900">
                    <td className="py-1.5 font-mono text-zinc-300">{p.date}</td>
                    <td className="py-1.5 text-emerald-300">{p.loginSuccess}</td>
                    <td className="py-1.5 text-red-300">{p.loginFailure}</td>
                    <td className="py-1.5 text-zinc-300">{p.signup}</td>
                    <td className="py-1.5 text-amber-300">{p.rateLimitHit}</td>
                    <td className="py-1.5 text-zinc-300">
                      {p.http401}/{p.http403}/{p.http429}/{p.http5xx}
                    </td>
                    <td className="py-1.5 text-red-300">{p.blockedRequest}</td>
                    <td className="py-1.5 text-red-400">{p.sandboxViolation}</td>
                    <td className="py-1.5 text-amber-300">{p.suspiciousSubmission}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-3 p-4">
          <h3 className="text-sm font-semibold text-white">Top Offending IPs & Blocklist</h3>
          {canAct && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!window.confirm(`Block IP ${blockIpInput}?`)) return;
                await postSecurityAction(
                  { action: "block_ip", ipCidr: blockIpInput, reason: blockReason },
                  `Blocked ${blockIpInput}.`
                );
                setBlockIpInput("");
                setBlockReason("");
              }}
              className="flex flex-wrap gap-2"
            >
              <Input
                value={blockIpInput}
                onChange={(e) => setBlockIpInput(e.target.value)}
                placeholder="IP or CIDR (e.g. 192.0.2.1)"
                className="flex-1"
                required
              />
              <Input
                value={blockReason}
                onChange={(e) => setBlockReason(e.target.value)}
                placeholder="Reason"
                className="flex-1"
                required
              />
              <Button type="submit" size="sm">
                <ShieldBan className="mr-1 h-3.5 w-3.5" /> Block IP
              </Button>
            </form>
          )}
          {(data?.topOffendingIps ?? []).length === 0 ? (
            <div className="text-xs text-zinc-500">No offending IPs recorded yet.</div>
          ) : (
            <div className="space-y-1.5 text-xs">
              {data?.topOffendingIps.map((ip) => (
                <div
                  key={ip.ip}
                  className="flex items-center justify-between rounded border border-zinc-800 px-2.5 py-1.5"
                >
                  <span className="font-mono text-white">
                    {ip.ip} ({ip.count} events)
                  </span>
                  {canAct && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        postSecurityAction(
                          { action: "block_ip", ipCidr: ip.ip, reason: "Top offending IP" },
                          `Blocked ${ip.ip}.`
                        )
                      }
                    >
                      Block
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
          {(data?.blockedIps ?? []).length > 0 && (
            <div className="pt-2 space-y-1 text-xs">
              <div className="font-medium text-zinc-400">Blocked IPs</div>
              {data?.blockedIps.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between rounded border border-red-900/40 bg-red-950/20 px-2.5 py-1.5"
                >
                  <span>
                    <strong className="font-mono text-red-200">{b.ipCidr}</strong> — {b.reason}
                  </span>
                  {canAct && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        postSecurityAction(
                          { action: "unblock_ip", ipCidr: b.ipCidr },
                          `Unblocked ${b.ipCidr}.`
                        )
                      }
                    >
                      Unblock
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="space-y-3 p-4">
          <h3 className="text-sm font-semibold text-white">
            Accounts Under Attack & Active Admin Sessions
          </h3>
          {(data?.accountsUnderAttack ?? []).length === 0 ? (
            <div className="text-xs text-zinc-500">No accounts under attack.</div>
          ) : (
            <div className="space-y-1.5 text-xs">
              {data?.accountsUnderAttack.map((a) => (
                <div
                  key={a.userId}
                  className="flex items-center justify-between rounded border border-zinc-800 px-2.5 py-1.5"
                >
                  <span className="text-zinc-200">
                    {a.userId.slice(0, 10)} ({a.failures} failures)
                  </span>
                  {canAct && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        postSecurityAction(
                          {
                            action: "lock_account",
                            userId: a.userId,
                            reason: "Brute force protection lock",
                          },
                          `Locked account ${a.userId.slice(0, 8)}.`
                        )
                      }
                    >
                      <UserX className="mr-1 h-3 w-3" /> Lock Account
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="pt-2 space-y-1.5 text-xs">
            <div className="font-medium text-zinc-400">Active Admin Sessions</div>
            {(data?.activeAdminSessions ?? []).length === 0 ? (
              <div className="text-zinc-500">No active admin sessions.</div>
            ) : (
              data?.activeAdminSessions.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded border border-zinc-800 px-2.5 py-1.5"
                >
                  <span className="text-zinc-300">
                    @{s.username} · {s.ipAddress}
                  </span>
                  {canAct && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        postSecurityAction(
                          { action: "revoke_session", sessionId: s.id },
                          "Admin session revoked."
                        )
                      }
                    >
                      <Lock className="mr-1 h-3 w-3" /> Revoke
                    </Button>
                  )}
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      <Card className="space-y-3 p-4">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
          <Bell className="h-4 w-4 text-amber-400" /> Security Alert Rules & Deliveries
        </h3>
        {canAct && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await postSecurityAction(
                {
                  action: "upsert_alert_rule",
                  eventType: ruleEventType,
                  threshold: Number(ruleThreshold) || 10,
                  windowMinutes: Number(ruleWindow) || 15,
                  channel: ruleChannel,
                  target: ruleTarget,
                  enabled: true,
                },
                `Alert rule for ${ruleEventType} saved.`
              );
              setRuleTarget("");
            }}
            className="grid gap-2 sm:grid-cols-5"
          >
            <select
              value={ruleEventType}
              onChange={(e) => setRuleEventType(e.target.value as typeof ruleEventType)}
              className="rounded border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-xs text-white"
            >
              <option value="brute_force">Brute Force</option>
              <option value="role_change">Role Change</option>
              <option value="bulk_export">Bulk Export</option>
              <option value="sandbox_escape">Sandbox Escape</option>
              <option value="error_spike">Error Spike</option>
            </select>
            <Input
              type="number"
              value={ruleThreshold}
              onChange={(e) => setRuleThreshold(e.target.value)}
              placeholder="Threshold"
            />
            <select
              value={ruleChannel}
              onChange={(e) => setRuleChannel(e.target.value as "email" | "webhook")}
              className="rounded border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-xs text-white"
            >
              <option value="webhook">Webhook</option>
              <option value="email">Email</option>
            </select>
            <Input
              value={ruleTarget}
              onChange={(e) => setRuleTarget(e.target.value)}
              placeholder="Webhook URL or email"
              required
            />
            <Button type="submit" size="sm">
              Save Rule
            </Button>
          </form>
        )}
        <div className="grid gap-3 md:grid-cols-2 text-xs">
          <div className="space-y-1.5">
            <div className="font-medium text-zinc-400">Configured Rules</div>
            {(data?.alertRules ?? []).length === 0 ? (
              <div className="text-zinc-500">No alert rules configured.</div>
            ) : (
              data?.alertRules.map((r) => (
                <div key={r.id} className="flex items-center justify-between rounded border border-zinc-800 px-2.5 py-1.5">
                  <span className="text-zinc-200">
                    {r.eventType} (&ge;{r.threshold}/{r.windowMinutes}m) &rarr; {r.channel}: {r.target}
                  </span>
                  <Badge tone={r.enabled ? "green" : "neutral"}>{r.enabled ? "ON" : "OFF"}</Badge>
                </div>
              ))
            )}
          </div>
          <div className="space-y-1.5">
            <div className="font-medium text-zinc-400">Recent Alert Deliveries</div>
            {(data?.alertEvents ?? []).length === 0 ? (
              <div className="text-zinc-500">No alerts fired yet.</div>
            ) : (
              data?.alertEvents.slice(0, 8).map((ev) => (
                <div key={ev.id} className="rounded border border-zinc-800 px-2.5 py-1.5">
                  <div className="flex items-center justify-between">
                    <Badge tone="amber">{ev.eventType}</Badge>
                    <span className="text-zinc-500">{new Date(ev.createdAt).toLocaleString()}</span>
                  </div>
                  <div className="mt-1 text-zinc-300">{ev.summary}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
