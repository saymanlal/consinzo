import { NextResponse } from "next/server";
import { z } from "zod";
import {
  blockIpAddress,
  getSecurityDashboard,
  revokeAdminSessionById,
  triggerSecurityAlert,
  unblockIpAddress,
  upsertSecurityAlertRule,
} from "@/lib/admin/security";
import { requireAdminPermission } from "@/lib/admin/session";
import { moderateUserByAdmin } from "@/lib/admin/users";
import { handleApiError } from "@/lib/http";

const SecurityActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("block_ip"),
    ipCidr: z.string().trim().min(3).max(64),
    reason: z.string().trim().min(3).max(300),
    expiresHours: z.number().int().min(1).max(8760).optional(),
  }),
  z.object({
    action: z.literal("unblock_ip"),
    ipCidr: z.string().trim().min(3).max(64),
  }),
  z.object({
    action: z.literal("revoke_session"),
    sessionId: z.string().min(1),
  }),
  z.object({
    action: z.literal("lock_account"),
    userId: z.string().min(1),
    reason: z.string().trim().min(3).max(300),
  }),
  z.object({
    action: z.literal("upsert_alert_rule"),
    eventType: z.enum(["brute_force", "role_change", "bulk_export", "sandbox_escape", "error_spike"]),
    threshold: z.number().int().min(1).max(100000),
    windowMinutes: z.number().int().min(1).max(1440),
    channel: z.enum(["email", "webhook"]),
    target: z.string().trim().min(3).max(300),
    enabled: z.boolean().default(true),
  }),
  z.object({
    action: z.literal("test_alert"),
    eventType: z.string().min(2).max(60),
    summary: z.string().trim().min(3).max(300),
  }),
]);

export async function GET(req: Request) {
  try {
    await requireAdminPermission(req, "security:read");
    const days = Number(new URL(req.url).searchParams.get("days") ?? "7") || 7;
    const dashboard = await getSecurityDashboard(days);
    return NextResponse.json(dashboard, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const ctx = await requireAdminPermission(req, "security:act");
    const body = SecurityActionSchema.parse(await req.json().catch(() => null));

    switch (body.action) {
      case "block_ip":
        return NextResponse.json(
          await blockIpAddress({
            actorId: ctx.user.id,
            ipCidr: body.ipCidr,
            reason: body.reason,
            expiresHours: body.expiresHours,
            ipAddress: ctx.ipAddress,
            userAgent: ctx.userAgent,
          })
        );
      case "unblock_ip":
        return NextResponse.json(
          await unblockIpAddress({
            actorId: ctx.user.id,
            ipCidr: body.ipCidr,
            ipAddress: ctx.ipAddress,
            userAgent: ctx.userAgent,
          })
        );
      case "revoke_session":
        return NextResponse.json(
          await revokeAdminSessionById({
            actorId: ctx.user.id,
            sessionId: body.sessionId,
            ipAddress: ctx.ipAddress,
            userAgent: ctx.userAgent,
          })
        );
      case "lock_account":
        await moderateUserByAdmin({
          actorId: ctx.user.id,
          userId: body.userId,
          action: "suspend",
          reason: body.reason,
          ipAddress: ctx.ipAddress,
          userAgent: ctx.userAgent,
        });
        return NextResponse.json({ ok: true });
      case "upsert_alert_rule":
        return NextResponse.json(
          await upsertSecurityAlertRule({
            actorId: ctx.user.id,
            eventType: body.eventType,
            threshold: body.threshold,
            windowMinutes: body.windowMinutes,
            channel: body.channel,
            target: body.target,
            enabled: body.enabled,
            ipAddress: ctx.ipAddress,
            userAgent: ctx.userAgent,
          })
        );
      case "test_alert":
        return NextResponse.json(
          await triggerSecurityAlert({
            eventType: body.eventType,
            severity: "high",
            summary: body.summary,
          })
        );
    }
  } catch (err) {
    return handleApiError(err);
  }
}
