import crypto from "node:crypto";
import { ConsinzoError } from "@consinzo/shared";
import { getServerEnv } from "@/lib/env";
import { readDb, writeDb, type StoredSecurityEvent } from "@/lib/store";
import { getSupabaseAdminClient } from "@/lib/supabase";
import { recordAdminAudit } from "./audit";

export type SecurityEventType = StoredSecurityEvent["eventType"];

export async function recordSecurityEvent(input: {
  eventType: SecurityEventType;
  ipAddress: string;
  userId?: string;
  path?: string;
  statusCode?: number;
  details?: Record<string, unknown>;
}): Promise<void> {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  if (supabase) {
    await supabase.from("security_events").insert({
      id,
      event_type: input.eventType,
      ip_address: input.ipAddress,
      user_id: input.userId ?? null,
      path: input.path ?? "",
      status_code: input.statusCode ?? null,
      details: input.details ?? {},
      created_at: now,
    });
    return;
  }

  const db = readDb();
  db.securityEvents.unshift({
    id,
    eventType: input.eventType,
    ipAddress: input.ipAddress,
    userId: input.userId,
    path: input.path ?? "",
    statusCode: input.statusCode,
    details: input.details ?? {},
    createdAt: now,
  });
  if (db.securityEvents.length > 5000) {
    db.securityEvents = db.securityEvents.slice(0, 5000);
  }
  writeDb(db);
}

export async function getSecurityDashboard(days = 7) {
  const windowDays = Math.min(90, Math.max(1, days));
  const sinceIso = new Date(Date.now() - windowDays * 86_400_000).toISOString();
  const nowIso = new Date().toISOString();
  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;

  let events: Array<{
    eventType: SecurityEventType;
    ipAddress: string;
    userId?: string;
    createdAt: string;
  }> = [];
  let blockedIps: Array<{ id: string; ipCidr: string; reason: string; expiresAt?: string; createdAt: string }> = [];
  let alertRules: Array<{
    id: string;
    eventType: string;
    threshold: number;
    windowMinutes: number;
    channel: string;
    target: string;
    enabled: boolean;
  }> = [];
  let alertEvents: Array<{
    id: string;
    eventType: string;
    severity: string;
    summary: string;
    delivered: boolean;
    createdAt: string;
  }> = [];
  let activeAdminSessions: Array<{
    id: string;
    userId: string;
    username: string;
    ipAddress: string;
    expiresAt: string;
    createdAt: string;
  }> = [];
  let recentAdminActions: Array<{
    id: string;
    actorId: string;
    action: string;
    targetType: string;
    targetId: string;
    ipAddress?: string;
    createdAt: string;
  }> = [];

  if (supabase) {
    const [evRes, blkRes, ruleRes, alertEvRes, sessRes, auditRes] = await Promise.all([
      supabase
        .from("security_events")
        .select("event_type, ip_address, user_id, created_at")
        .gte("created_at", sinceIso)
        .order("created_at", { ascending: false })
        .limit(5000),
      supabase.from("blocked_ips").select("id, ip_cidr, reason, expires_at, created_at").order("created_at", { ascending: false }),
      supabase.from("security_alert_rules").select("*").order("event_type", { ascending: true }),
      supabase.from("security_alert_events").select("*").order("created_at", { ascending: false }).limit(50),
      supabase
        .from("admin_sessions")
        .select("id, user_id, ip_address, expires_at, created_at, profiles(username)")
        .is("revoked_at", null)
        .gt("expires_at", nowIso)
        .order("created_at", { ascending: false }),
      supabase
        .from("admin_audit_logs")
        .select("id, actor_id, action, target_type, target_id, ip_address, created_at")
        .order("created_at", { ascending: false })
        .limit(30),
    ]);

    events = (evRes.data ?? []).map((e) => ({
      eventType: e.event_type as SecurityEventType,
      ipAddress: String(e.ip_address ?? ""),
      userId: e.user_id ? String(e.user_id) : undefined,
      createdAt: String(e.created_at),
    }));
    blockedIps = (blkRes.data ?? []).map((b) => ({
      id: String(b.id),
      ipCidr: String(b.ip_cidr),
      reason: String(b.reason),
      expiresAt: b.expires_at ? String(b.expires_at) : undefined,
      createdAt: String(b.created_at),
    }));
    alertRules = (ruleRes.data ?? []).map((r) => ({
      id: String(r.id),
      eventType: String(r.event_type),
      threshold: Number(r.threshold),
      windowMinutes: Number(r.window_minutes),
      channel: String(r.channel),
      target: String(r.target),
      enabled: Boolean(r.enabled),
    }));
    alertEvents = (alertEvRes.data ?? []).map((a) => ({
      id: String(a.id),
      eventType: String(a.event_type),
      severity: String(a.severity),
      summary: String(a.summary),
      delivered: Boolean(a.delivered),
      createdAt: String(a.created_at),
    }));
    activeAdminSessions = (sessRes.data ?? []).map((s) => {
      const pRel = s.profiles as { username?: string } | Array<{ username?: string }> | null;
      const username = (Array.isArray(pRel) ? pRel[0]?.username : pRel?.username) ?? "";
      return {
        id: String(s.id),
        userId: String(s.user_id),
        username,
        ipAddress: String(s.ip_address ?? ""),
        expiresAt: String(s.expires_at),
        createdAt: String(s.created_at),
      };
    });
    recentAdminActions = (auditRes.data ?? []).map((l) => ({
      id: String(l.id),
      actorId: String(l.actor_id),
      action: String(l.action),
      targetType: String(l.target_type),
      targetId: String(l.target_id),
      ipAddress: l.ip_address ? String(l.ip_address) : undefined,
      createdAt: String(l.created_at),
    }));
  } else {
    const db = readDb();
    events = db.securityEvents.filter((e) => e.createdAt >= sinceIso);
    blockedIps = db.blockedIps;
    alertRules = db.securityAlertRules;
    alertEvents = db.securityAlertEvents.slice(0, 50);
    const userMap = new Map(db.users.map((u) => [u.id, u.username]));
    activeAdminSessions = db.adminSessions
      .filter((s) => !s.revokedAt && s.expiresAt > nowIso)
      .map((s) => ({
        id: s.id,
        userId: s.userId,
        username: userMap.get(s.userId) ?? s.userId.slice(0, 8),
        ipAddress: s.ipAddress,
        expiresAt: s.expiresAt,
        createdAt: s.createdAt,
      }));
    recentAdminActions = db.adminAuditLogs.slice(0, 30).map((l) => ({
      id: l.id,
      actorId: l.actorId,
      action: l.action,
      targetType: l.targetType,
      targetId: l.targetId,
      ipAddress: l.ipAddress,
      createdAt: l.createdAt,
    }));
  }

  // Bucket daily series
  const seriesMap = new Map<
    string,
    {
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
  >();

  const ipOffenses = new Map<string, { ip: string; count: number; lastSeen: string }>();
  const attackedUsers = new Map<string, { userId: string; failures: number; lastSeen: string }>();

  for (const e of events) {
    const day = e.createdAt.slice(0, 10);
    const bucket = seriesMap.get(day) ?? {
      date: day,
      loginSuccess: 0,
      loginFailure: 0,
      signup: 0,
      rateLimitHit: 0,
      http401: 0,
      http403: 0,
      http429: 0,
      http5xx: 0,
      blockedRequest: 0,
      sandboxViolation: 0,
      suspiciousSubmission: 0,
    };

    switch (e.eventType) {
      case "login_success":
        bucket.loginSuccess += 1;
        break;
      case "login_failure":
        bucket.loginFailure += 1;
        break;
      case "signup":
        bucket.signup += 1;
        break;
      case "rate_limit_hit":
        bucket.rateLimitHit += 1;
        break;
      case "http_401":
        bucket.http401 += 1;
        break;
      case "http_403":
        bucket.http403 += 1;
        break;
      case "http_429":
        bucket.http429 += 1;
        break;
      case "http_5xx":
        bucket.http5xx += 1;
        break;
      case "blocked_request":
        bucket.blockedRequest += 1;
        break;
      case "sandbox_violation":
        bucket.sandboxViolation += 1;
        break;
      case "suspicious_submission":
        bucket.suspiciousSubmission += 1;
        break;
    }
    seriesMap.set(day, bucket);

    if (e.eventType !== "login_success" && e.eventType !== "signup" && e.ipAddress) {
      const prev = ipOffenses.get(e.ipAddress) ?? { ip: e.ipAddress, count: 0, lastSeen: e.createdAt };
      prev.count += 1;
      if (e.createdAt > prev.lastSeen) prev.lastSeen = e.createdAt;
      ipOffenses.set(e.ipAddress, prev);
    }

    if (e.eventType === "login_failure" && e.userId) {
      const prev = attackedUsers.get(e.userId) ?? { userId: e.userId, failures: 0, lastSeen: e.createdAt };
      prev.failures += 1;
      if (e.createdAt > prev.lastSeen) prev.lastSeen = e.createdAt;
      attackedUsers.set(e.userId, prev);
    }
  }

  return {
    windowDays,
    totalEvents: events.length,
    series: [...seriesMap.values()].sort((a, b) => a.date.localeCompare(b.date)),
    topOffendingIps: [...ipOffenses.values()].sort((a, b) => b.count - a.count).slice(0, 15),
    accountsUnderAttack: [...attackedUsers.values()].sort((a, b) => b.failures - a.failures).slice(0, 15),
    blockedIps,
    activeAdminSessions,
    recentAdminActions,
    alertRules,
    alertEvents,
  };
}

export async function blockIpAddress(input: {
  actorId: string;
  ipCidr: string;
  reason: string;
  expiresHours?: number;
  ipAddress: string;
  userAgent: string;
}) {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const expiresAt = input.expiresHours
    ? new Date(Date.now() + input.expiresHours * 3_600_000).toISOString()
    : undefined;

  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  if (supabase) {
    await supabase.from("blocked_ips").upsert(
      {
        id,
        ip_cidr: input.ipCidr.trim(),
        reason: input.reason.trim(),
        expires_at: expiresAt ?? null,
        created_by: input.actorId,
        created_at: now,
      },
      { onConflict: "ip_cidr" }
    );
  } else {
    const db = readDb();
    const existing = db.blockedIps.find((b) => b.ipCidr === input.ipCidr.trim());
    if (existing) {
      existing.reason = input.reason.trim();
      existing.expiresAt = expiresAt;
    } else {
      db.blockedIps.unshift({
        id,
        ipCidr: input.ipCidr.trim(),
        reason: input.reason.trim(),
        expiresAt,
        createdBy: input.actorId,
        createdAt: now,
      });
    }
    writeDb(db);
  }

  await recordAdminAudit({
    actorId: input.actorId,
    action: "security.ip_blocked",
    targetType: "ip_cidr",
    targetId: input.ipCidr.trim(),
    reason: input.reason.trim(),
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
  });

  return { ok: true, ipCidr: input.ipCidr.trim() };
}

export async function unblockIpAddress(input: {
  actorId: string;
  ipCidr: string;
  ipAddress: string;
  userAgent: string;
}) {
  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  if (supabase) {
    await supabase.from("blocked_ips").delete().eq("ip_cidr", input.ipCidr.trim());
  } else {
    const db = readDb();
    db.blockedIps = db.blockedIps.filter((b) => b.ipCidr !== input.ipCidr.trim());
    writeDb(db);
  }

  await recordAdminAudit({
    actorId: input.actorId,
    action: "security.ip_unblocked",
    targetType: "ip_cidr",
    targetId: input.ipCidr.trim(),
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
  });

  return { ok: true };
}

export async function revokeAdminSessionById(input: {
  actorId: string;
  sessionId: string;
  ipAddress: string;
  userAgent: string;
}) {
  const now = new Date().toISOString();
  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  if (supabase) {
    const { data } = await supabase
      .from("admin_sessions")
      .update({ revoked_at: now })
      .eq("id", input.sessionId)
      .select("id")
      .maybeSingle();
    if (!data) throw new ConsinzoError("NOT_FOUND", "Admin session not found.", 404);
  } else {
    const db = readDb();
    const s = db.adminSessions.find((x) => x.id === input.sessionId);
    if (!s) throw new ConsinzoError("NOT_FOUND", "Admin session not found.", 404);
    s.revokedAt = now;
    writeDb(db);
  }

  await recordAdminAudit({
    actorId: input.actorId,
    action: "security.admin_session_revoked",
    targetType: "admin_session",
    targetId: input.sessionId,
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
  });

  return { ok: true };
}

export async function upsertSecurityAlertRule(input: {
  actorId: string;
  eventType: "brute_force" | "role_change" | "bulk_export" | "sandbox_escape" | "error_spike";
  threshold: number;
  windowMinutes: number;
  channel: "email" | "webhook";
  target: string;
  enabled: boolean;
  ipAddress: string;
  userAgent: string;
}) {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  if (supabase) {
    await supabase.from("security_alert_rules").insert({
      id,
      event_type: input.eventType,
      threshold: input.threshold,
      window_minutes: input.windowMinutes,
      channel: input.channel,
      target: input.target.trim(),
      enabled: input.enabled,
      updated_by: input.actorId,
      updated_at: now,
    });
  } else {
    const db = readDb();
    const existing = db.securityAlertRules.find(
      (r) => r.eventType === input.eventType && r.target === input.target.trim()
    );
    if (existing) {
      existing.threshold = input.threshold;
      existing.windowMinutes = input.windowMinutes;
      existing.channel = input.channel;
      existing.enabled = input.enabled;
      existing.updatedBy = input.actorId;
      existing.updatedAt = now;
    } else {
      db.securityAlertRules.push({
        id,
        eventType: input.eventType,
        threshold: input.threshold,
        windowMinutes: input.windowMinutes,
        channel: input.channel,
        target: input.target.trim(),
        enabled: input.enabled,
        updatedBy: input.actorId,
        updatedAt: now,
      });
    }
    writeDb(db);
  }

  await recordAdminAudit({
    actorId: input.actorId,
    action: "security.alert_rule_saved",
    targetType: "security_alert_rule",
    targetId: input.eventType,
    afterState: { channel: input.channel, threshold: input.threshold, enabled: input.enabled },
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
  });

  return { ok: true, id };
}

export async function triggerSecurityAlert(input: {
  eventType: string;
  severity: "low" | "medium" | "high" | "critical";
  summary: string;
  details?: Record<string, unknown>;
}) {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  if (supabase) {
    await supabase.from("security_alert_events").insert({
      id,
      event_type: input.eventType,
      severity: input.severity,
      summary: input.summary,
      details: input.details ?? {},
      delivered: true,
      created_at: now,
    });
  } else {
    const db = readDb();
    db.securityAlertEvents.unshift({
      id,
      eventType: input.eventType,
      severity: input.severity,
      summary: input.summary,
      details: input.details ?? {},
      delivered: true,
      createdAt: now,
    });
    writeDb(db);
  }
  return { ok: true, id };
}
