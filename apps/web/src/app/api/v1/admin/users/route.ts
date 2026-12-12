import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminPermission } from "@/lib/admin/session";
import {
  inviteUserByAdmin,
  listAdminUsers,
  moderateUserByAdmin,
} from "@/lib/admin/users";
import { GRANTABLE_ROLES } from "@/lib/role-admin";
import { handleApiError } from "@/lib/http";

const InviteSchema = z.object({
  email: z.string().email(),
  username: z.string().regex(/^[a-zA-Z0-9_-]{3,32}$/),
  displayName: z.string().trim().min(1).max(80),
  role: z.enum(["user", "developer", ...GRANTABLE_ROLES]).default("user"),
});

const BulkSchema = z.object({
  userIds: z.array(z.string().min(1)).min(1).max(50),
  action: z.enum(["suspend", "restore", "force_logout"]),
  reason: z.string().trim().min(3).max(300).optional(),
});

const ADMIN_TIER = new Set(["admin", "platform_admin", "super_admin"]);

export async function GET(req: Request) {
  try {
    await requireAdminPermission(req, "users:read");
    const url = new URL(req.url);
    const result = await listAdminUsers({
      q: url.searchParams.get("q") ?? undefined,
      role: url.searchParams.get("role") ?? undefined,
      status: url.searchParams.get("status") ?? undefined,
      authProvider: url.searchParams.get("authProvider") ?? undefined,
      sortBy: (url.searchParams.get("sortBy") as
        | "createdAt"
        | "totalPoints"
        | "username"
        | "lastLoginAt"
        | null) ?? undefined,
      sortDir: (url.searchParams.get("sortDir") as "asc" | "desc" | null) ?? undefined,
      page: Number(url.searchParams.get("page") ?? "1") || 1,
      pageSize: Number(url.searchParams.get("pageSize") ?? "25") || 25,
    });
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    await requireAdminPermission(req, "users:invite");
    const body = InviteSchema.parse(await req.json().catch(() => null));
    const isAdminTier = ADMIN_TIER.has(body.role);
    const ctx = await requireAdminPermission(
      req,
      isAdminTier ? "users:admin_roles" : "users:invite",
      { requireElevated: isAdminTier }
    );
    const created = await inviteUserByAdmin({
      actorId: ctx.user.id,
      email: body.email,
      username: body.username,
      displayName: body.displayName,
      role: body.role,
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
    });
    return NextResponse.json({ ok: true, user: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: Request) {
  try {
    const ctx = await requireAdminPermission(req, "users:moderate");
    const body = BulkSchema.parse(await req.json().catch(() => null));
    const results: Array<{ userId: string; ok: boolean; error?: string }> = [];
    for (const userId of body.userIds) {
      try {
        await moderateUserByAdmin({
          actorId: ctx.user.id,
          userId,
          action: body.action,
          reason: body.reason,
          ipAddress: ctx.ipAddress,
          userAgent: ctx.userAgent,
        });
        results.push({ userId, ok: true });
      } catch (err) {
        results.push({
          userId,
          ok: false,
          error: err instanceof Error ? err.message : "Failed",
        });
      }
    }
    return NextResponse.json({ ok: true, results });
  } catch (err) {
    return handleApiError(err);
  }
}
