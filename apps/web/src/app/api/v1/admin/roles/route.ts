import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminPermission } from "@/lib/admin/session";
import { handleApiError } from "@/lib/http";
import { GRANTABLE_ROLES, setUserRole } from "@/lib/role-admin";

const RoleChangeSchema = z.object({
  username: z.string().trim().min(3).max(33),
  role: z.enum(GRANTABLE_ROLES),
  grant: z.boolean(),
  reason: z.string().trim().max(300).optional(),
});

const ADMIN_TIER_ROLES = new Set(["admin", "platform_admin", "super_admin"]);

/** Grants or removes a role, for example `competition_organizer` after an access request. */
export async function POST(req: Request) {
  try {
    await requireAdminPermission(req, "users:roles");
    const body = RoleChangeSchema.parse(await req.json().catch(() => null));
    const perm = ADMIN_TIER_ROLES.has(body.role) ? "users:admin_roles" : "users:roles";
    const ctx = await requireAdminPermission(req, perm, {
      requireElevated: ADMIN_TIER_ROLES.has(body.role),
    });
    const result = await setUserRole({
      actor: { id: ctx.user.id, roles: ctx.user.roles },
      username: body.username,
      role: body.role,
      grant: body.grant,
      reason: body.reason,
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
    });
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return handleApiError(err);
  }
}
