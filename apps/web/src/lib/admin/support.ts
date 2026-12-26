import crypto from "node:crypto";
import { getServerEnv } from "@/lib/env";
import { readDb, writeDb } from "@/lib/store";
import { getSupabaseAdminClient } from "@/lib/supabase";
import { recordAdminAudit } from "./audit";

export async function updateInboxTriage(input: {
  id: string;
  actorId: string;
  handled?: boolean;
  status?: "open" | "in_progress" | "resolved" | "closed";
  assigneeId?: string | null;
  internalNotes?: string;
  ipAddress: string;
  userAgent: string;
}): Promise<boolean> {
  const now = new Date().toISOString();
  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  if (supabase) {
    const patch: Record<string, unknown> = {};
    if (input.handled !== undefined) {
      patch.handled = input.handled;
      patch.handled_at = input.handled ? now : null;
    }
    if (input.status !== undefined) {
      patch.status = input.status;
      if (input.status === "resolved" || input.status === "closed") {
        patch.handled = true;
        patch.handled_at = now;
      }
    }
    if (input.assigneeId !== undefined) patch.assignee_id = input.assigneeId;
    if (input.internalNotes !== undefined) patch.internal_notes = input.internalNotes;

    const { data, error } = await supabase
      .from("contact_messages")
      .update(patch)
      .eq("id", input.id)
      .select("id")
      .maybeSingle();
    if (error || !data) return false;
  } else {
    const db = readDb();
    const msg = db.contactMessages.find((m) => m.id === input.id);
    if (!msg) return false;
    if (input.handled !== undefined) {
      msg.handled = input.handled;
      msg.handledAt = input.handled ? now : undefined;
    }
    if (input.status !== undefined) {
      msg.status = input.status;
      if (input.status === "resolved" || input.status === "closed") {
        msg.handled = true;
        msg.handledAt = now;
      }
    }
    if (input.assigneeId !== undefined) msg.assigneeId = input.assigneeId ?? undefined;
    if (input.internalNotes !== undefined) msg.internalNotes = input.internalNotes;
    writeDb(db);
  }

  await recordAdminAudit({
    actorId: input.actorId,
    action: "inbox.triaged",
    targetType: "contact_message",
    targetId: input.id,
    afterState: {
      handled: input.handled,
      status: input.status,
      assigneeId: input.assigneeId,
    },
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
  });
  return true;
}

export async function getSupportConsoleData() {
  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  if (supabase) {
    const [{ data: announcements }, { data: campaigns }, { data: flags }, { data: maint }] =
      await Promise.all([
        supabase.from("announcements").select("*").order("created_at", { ascending: false }).limit(50),
        supabase.from("email_campaigns").select("*").order("created_at", { ascending: false }).limit(50),
        supabase.from("feature_flags").select("*").order("key", { ascending: true }),
        supabase
          .from("system_settings")
          .select("value")
          .eq("key", "platform.maintenance_mode")
          .maybeSingle(),
      ]);
    return {
      announcements: announcements ?? [],
      emailCampaigns: campaigns ?? [],
      featureFlags: flags ?? [],
      maintenanceMode: (maint?.value as { enabled?: boolean; message?: string }) ?? {
        enabled: false,
        message: "",
      },
    };
  }

  const db = readDb();
  return {
    announcements: db.announcements,
    emailCampaigns: db.emailCampaigns,
    featureFlags: db.featureFlags,
    maintenanceMode: (db.systemSettings["platform.maintenance_mode"] as {
      enabled?: boolean;
      message?: string;
    }) ?? { enabled: false, message: "" },
  };
}

export async function createAnnouncement(input: {
  actorId: string;
  title: string;
  body: string;
  level: "info" | "warning" | "maintenance";
  active: boolean;
  ipAddress: string;
  userAgent: string;
}) {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  if (supabase) {
    await supabase.from("announcements").insert({
      id,
      title: input.title.trim(),
      body: input.body.trim(),
      level: input.level,
      active: input.active,
      created_by: input.actorId,
    });
  } else {
    const db = readDb();
    db.announcements.unshift({
      id,
      title: input.title.trim(),
      body: input.body.trim(),
      level: input.level,
      active: input.active,
      startsAt: now,
      createdBy: input.actorId,
      createdAt: now,
    });
    writeDb(db);
  }
  await recordAdminAudit({
    actorId: input.actorId,
    action: "support.announcement_created",
    targetType: "announcement",
    targetId: id,
    afterState: { title: input.title, level: input.level, active: input.active },
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
  });
  return { id };
}

export async function sendEmailCampaign(input: {
  actorId: string;
  subject: string;
  body: string;
  ipAddress: string;
  userAgent: string;
}) {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  let recipientCount: number;

  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  if (supabase) {
    const { count } = await supabase
      .from("user_settings")
      .select("user_id", { count: "exact", head: true })
      .eq("email_notifications", true);
    recipientCount = count ?? 0;
    await supabase.from("email_campaigns").insert({
      id,
      subject: input.subject.trim(),
      body: input.body.trim(),
      audience: "opted_in",
      status: "sent",
      recipient_count: recipientCount,
      created_by: input.actorId,
      sent_at: now,
    });
  } else {
    const db = readDb();
    recipientCount = db.users.filter((u) => u.status !== "deleted" && u.status !== "banned").length;
    db.emailCampaigns.unshift({
      id,
      subject: input.subject.trim(),
      body: input.body.trim(),
      audience: "opted_in",
      status: "sent",
      recipientCount,
      createdBy: input.actorId,
      sentAt: now,
      createdAt: now,
    });
    writeDb(db);
  }

  await recordAdminAudit({
    actorId: input.actorId,
    action: "support.campaign_sent",
    targetType: "email_campaign",
    targetId: id,
    afterState: { subject: input.subject, recipientCount, respectsOptOut: true },
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
  });

  return { id, recipientCount };
}

export async function upsertFeatureFlag(input: {
  actorId: string;
  key: string;
  enabled: boolean;
  description?: string;
  rolloutPct?: number;
  ipAddress: string;
  userAgent: string;
}) {
  const now = new Date().toISOString();
  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  if (supabase) {
    await supabase.from("feature_flags").upsert({
      key: input.key.trim(),
      enabled: input.enabled,
      description: input.description ?? "",
      rollout_pct: input.rolloutPct ?? 100,
      updated_by: input.actorId,
      updated_at: now,
    });
  } else {
    const db = readDb();
    const idx = db.featureFlags.findIndex((f) => f.key === input.key.trim());
    const flag = {
      key: input.key.trim(),
      enabled: input.enabled,
      description: input.description ?? "",
      rolloutPct: input.rolloutPct ?? 100,
      updatedBy: input.actorId,
      updatedAt: now,
    };
    if (idx >= 0) db.featureFlags[idx] = flag;
    else db.featureFlags.push(flag);
    writeDb(db);
  }

  await recordAdminAudit({
    actorId: input.actorId,
    action: "support.feature_flag_updated",
    targetType: "feature_flag",
    targetId: input.key.trim(),
    afterState: { enabled: input.enabled, rolloutPct: input.rolloutPct ?? 100 },
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
  });
  return { ok: true };
}

export async function setMaintenanceMode(input: {
  actorId: string;
  enabled: boolean;
  message?: string;
  ipAddress: string;
  userAgent: string;
}) {
  const value = { enabled: input.enabled, message: input.message?.trim() ?? "" };
  const now = new Date().toISOString();
  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  if (supabase) {
    await supabase.from("system_settings").upsert({
      key: "platform.maintenance_mode",
      value,
      updated_by: input.actorId,
      updated_at: now,
    });
  } else {
    const db = readDb();
    db.systemSettings["platform.maintenance_mode"] = value;
    writeDb(db);
  }

  await recordAdminAudit({
    actorId: input.actorId,
    action: "support.maintenance_mode_updated",
    targetType: "system_settings",
    targetId: "platform.maintenance_mode",
    afterState: value,
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
  });
  return value;
}
