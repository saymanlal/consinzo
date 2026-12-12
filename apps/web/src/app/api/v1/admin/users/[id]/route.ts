import { NextResponse } from "next/server";
import { z } from "zod";
import { hasPermission } from "@/lib/admin/rbac";
import { requireAdminPermission } from "@/lib/admin/session";
import {
  adjustUserPointsByAdmin,
  editUserByAdmin,
  getAdminUserDetail,
  moderateUserByAdmin,
} from "@/lib/admin/users";
import { handleApiError } from "@/lib/http";
import { ConsinzoError } from "@consinzo/shared";

const EditSchema = z.object({
  displayName: z.string().trim().min(1).max(80).optional(),
  bio: z.string().max(500).optional(),
  city: z.string().max(80).optional(),
  country: z.string().max(80).optional(),
  isPrivate: z.boolean().optional(),
});

const ActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.enum(["suspend", "ban", "restore", "force_logout", "password_reset", "delete_anonymise"]),
    reason: z.string().trim().max(300).optional(),
    suspendedUntil: z.string().datetime().optional(),
  }),
  z.object({
    action: z.literal("adjust_points"),
    delta: z.number().int().refine((v) => v !== 0, "Delta cannot be zero"),
    reason: z.string().trim().min(3).max(300),
  }),
]);

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminPermission(req, "users:read");
    const { id } = await context.params;
    const detail = await getAdminUserDetail(id);
    if (!detail) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "User not found." } },
        { status: 404 }
      );
    }
    return NextResponse.json(detail, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireAdminPermission(req, "users:edit");
    const { id } = await context.params;
    const body = EditSchema.parse(await req.json().catch(() => null));
    const res = await editUserByAdmin({
      actorId: ctx.user.id,
      userId: id,
      ...body,
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
    });
    return NextResponse.json(res);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = ActionSchema.parse(await req.json().catch(() => null));

    if (body.action === "adjust_points") {
      const ctx = await requireAdminPermission(req, "users:points");
      const result = await adjustUserPointsByAdmin({
        actorId: ctx.user.id,
        userId: id,
        delta: body.delta,
        reason: body.reason,
        ipAddress: ctx.ipAddress,
        userAgent: ctx.userAgent,
      });
      return NextResponse.json({ ok: true, ...result });
    }

    if (body.action === "delete_anonymise") {
      const ctx = await requireAdminPermission(req, "users:delete", { requireElevated: true });
      const result = await moderateUserByAdmin({
        actorId: ctx.user.id,
        userId: id,
        action: body.action,
        reason: body.reason,
        ipAddress: ctx.ipAddress,
        userAgent: ctx.userAgent,
      });
      return NextResponse.json(result);
    }

    if (body.action === "force_logout" || body.action === "password_reset") {
      const ctx = await requireAdminPermission(req, "users:support");
      if (!hasPermission(ctx.user.roles, "users:support") && !hasPermission(ctx.user.roles, "users:moderate")) {
        throw new ConsinzoError("FORBIDDEN", "Insufficient permissions.", 403);
      }
      const result = await moderateUserByAdmin({
        actorId: ctx.user.id,
        userId: id,
        action: body.action,
        reason: body.reason,
        ipAddress: ctx.ipAddress,
        userAgent: ctx.userAgent,
      });
      return NextResponse.json(result);
    }

    const ctx = await requireAdminPermission(req, "users:moderate", {
      requireElevated: body.action === "ban",
    });
    const result = await moderateUserByAdmin({
      actorId: ctx.user.id,
      userId: id,
      action: body.action,
      reason: body.reason,
      suspendedUntil: body.suspendedUntil,
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
    });
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}
