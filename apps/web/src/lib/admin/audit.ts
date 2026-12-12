import crypto from "node:crypto";
import { getServerEnv } from "@/lib/env";
import { readDb, writeDb } from "@/lib/store";
import { getSupabaseAdminClient } from "@/lib/supabase";

export interface AuditLogInput {
  actorId: string;
  action: string;
  targetType: string;
  targetId: string;
  metadata?: Record<string, unknown>;
  beforeState?: Record<string, unknown> | null;
  afterState?: Record<string, unknown> | null;
  ipAddress?: string;
  userAgent?: string;
  reason?: string;
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorUsername?: string;
  action: string;
  targetType: string;
  targetId: string;
  metadata: Record<string, unknown>;
  beforeState?: Record<string, unknown> | null;
  afterState?: Record<string, unknown> | null;
  ipAddress?: string;
  userAgent?: string;
  reason?: string;
  createdAt: string;
}

export async function recordAdminAudit(input: AuditLogInput): Promise<void> {
  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  if (supabase) {
    const { error } = await supabase.from("admin_audit_logs").insert({
      actor_id: input.actorId,
      action: input.action,
      target_type: input.targetType,
      target_id: input.targetId,
      metadata: input.metadata ?? {},
      before_state: input.beforeState ?? null,
      after_state: input.afterState ?? null,
      ip_address: input.ipAddress ?? null,
      user_agent: input.userAgent ?? null,
      reason: input.reason ?? null,
    });
    if (error) {
      console.error("[consinzo-audit]", error.code, error.message);
    }
    return;
  }

  const db = readDb();
  db.adminAuditLogs.unshift({
    id: crypto.randomUUID(),
    actorId: input.actorId,
    action: input.action,
    targetType: input.targetType,
    targetId: input.targetId,
    metadata: input.metadata ?? {},
    beforeState: input.beforeState ?? undefined,
    afterState: input.afterState ?? undefined,
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
    reason: input.reason,
    createdAt: new Date().toISOString(),
  });
  writeDb(db);
}

export async function listAdminAuditLogs(query: {
  q?: string;
  action?: string;
  targetType?: string;
  actorId?: string;
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
}): Promise<{ items: AuditLogEntry[]; total: number; page: number; pageSize: number }> {
  const page = Math.max(1, query.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, query.pageSize ?? 25));
  const q = query.q?.trim().toLowerCase() ?? "";

  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  if (supabase) {
    let req = supabase
      .from("admin_audit_logs")
      .select("*, actor:profiles!admin_audit_logs_actor_id_fkey(username)", { count: "exact" })
      .order("created_at", { ascending: false });

    if (query.action) req = req.eq("action", query.action);
    if (query.targetType) req = req.eq("target_type", query.targetType);
    if (query.actorId) req = req.eq("actor_id", query.actorId);
    if (query.from) req = req.gte("created_at", query.from);
    if (query.to) req = req.lte("created_at", query.to);
    if (q) {
      req = req.or(
        `action.ilike.%${q}%,target_id.ilike.%${q}%,target_type.ilike.%${q}%,reason.ilike.%${q}%`
      );
    }

    const fromIdx = (page - 1) * pageSize;
    const { data, count, error } = await req.range(fromIdx, fromIdx + pageSize - 1);
    if (error) {
      console.error("[consinzo-audit-list]", error.code, error.message);
      return { items: [], total: 0, page, pageSize };
    }

    const items: AuditLogEntry[] = (data ?? []).map((row) => {
      const actorRel = row.actor as { username?: string } | Array<{ username?: string }> | null;
      const actorUsername = Array.isArray(actorRel) ? actorRel[0]?.username : actorRel?.username;
      return {
        id: String(row.id),
        actorId: String(row.actor_id ?? ""),
        actorUsername: actorUsername ?? undefined,
        action: String(row.action),
        targetType: String(row.target_type),
        targetId: String(row.target_id),
        metadata: (row.metadata as Record<string, unknown>) ?? {},
        beforeState: (row.before_state as Record<string, unknown> | null) ?? null,
        afterState: (row.after_state as Record<string, unknown> | null) ?? null,
        ipAddress: row.ip_address ? String(row.ip_address) : undefined,
        userAgent: row.user_agent ? String(row.user_agent) : undefined,
        reason: row.reason ? String(row.reason) : undefined,
        createdAt: String(row.created_at),
      };
    });
    return { items, total: count ?? items.length, page, pageSize };
  }

  const db = readDb();
  const userById = new Map(db.users.map((u) => [u.id, u.username]));
  const filtered = db.adminAuditLogs.filter((log) => {
    if (query.action && log.action !== query.action) return false;
    if (query.targetType && log.targetType !== query.targetType) return false;
    if (query.actorId && log.actorId !== query.actorId) return false;
    if (query.from && log.createdAt < query.from) return false;
    if (query.to && log.createdAt > query.to) return false;
    if (q) {
      const actorName = (userById.get(log.actorId) ?? "").toLowerCase();
      const hay = [
        log.action,
        log.targetType,
        log.targetId,
        log.reason ?? "",
        actorName,
        JSON.stringify(log.metadata ?? {}),
      ]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const start = (page - 1) * pageSize;
  const items: AuditLogEntry[] = filtered.slice(start, start + pageSize).map((log) => ({
    ...log,
    actorUsername: userById.get(log.actorId),
  }));
  return { items, total: filtered.length, page, pageSize };
}
