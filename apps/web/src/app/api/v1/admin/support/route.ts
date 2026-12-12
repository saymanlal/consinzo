import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminPermission } from "@/lib/admin/session";
import {
  createAnnouncement,
  getSupportConsoleData,
  sendEmailCampaign,
  setMaintenanceMode,
  upsertFeatureFlag,
} from "@/lib/admin/support";
import { handleApiError } from "@/lib/http";

const SupportActionSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("announcement"),
    title: z.string().trim().min(2).max(160),
    body: z.string().trim().min(2).max(2000),
    level: z.enum(["info", "warning", "maintenance"]).default("info"),
    active: z.boolean().default(true),
  }),
  z.object({
    type: z.literal("campaign"),
    subject: z.string().trim().min(2).max(200),
    body: z.string().trim().min(5).max(10000),
  }),
  z.object({
    type: z.literal("feature_flag"),
    key: z.string().regex(/^[a-z0-9_.-]{2,80}$/),
    enabled: z.boolean(),
    description: z.string().max(300).optional(),
    rolloutPct: z.number().int().min(0).max(100).optional(),
  }),
  z.object({
    type: z.literal("maintenance_mode"),
    enabled: z.boolean(),
    message: z.string().max(500).optional(),
  }),
]);

export async function GET(req: Request) {
  try {
    await requireAdminPermission(req, "inbox:read");
    const data = await getSupportConsoleData();
    return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    await requireAdminPermission(req, "announcements:manage");
    const body = SupportActionSchema.parse(await req.json().catch(() => null));

    if (body.type === "announcement") {
      const ctx = await requireAdminPermission(req, "announcements:manage");
      const res = await createAnnouncement({
        actorId: ctx.user.id,
        title: body.title,
        body: body.body,
        level: body.level,
        active: body.active,
        ipAddress: ctx.ipAddress,
        userAgent: ctx.userAgent,
      });
      return NextResponse.json({ ok: true, ...res }, { status: 201 });
    }

    if (body.type === "campaign") {
      const ctx = await requireAdminPermission(req, "announcements:manage");
      const res = await sendEmailCampaign({
        actorId: ctx.user.id,
        subject: body.subject,
        body: body.body,
        ipAddress: ctx.ipAddress,
        userAgent: ctx.userAgent,
      });
      return NextResponse.json({ ok: true, ...res }, { status: 201 });
    }

    if (body.type === "feature_flag") {
      const ctx = await requireAdminPermission(req, "flags:manage");
      const res = await upsertFeatureFlag({
        actorId: ctx.user.id,
        key: body.key,
        enabled: body.enabled,
        description: body.description,
        rolloutPct: body.rolloutPct,
        ipAddress: ctx.ipAddress,
        userAgent: ctx.userAgent,
      });
      return NextResponse.json(res);
    }

    const ctx = await requireAdminPermission(req, "flags:manage");
    const res = await setMaintenanceMode({
      actorId: ctx.user.id,
      enabled: body.enabled,
      message: body.message,
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
    });
    return NextResponse.json({ ok: true, maintenanceMode: res });
  } catch (err) {
    return handleApiError(err);
  }
}
