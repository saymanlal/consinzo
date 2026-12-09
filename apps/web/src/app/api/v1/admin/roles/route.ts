import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminRole } from "@/lib/auth";
import { handleApiError } from "@/lib/http";
import { GRANTABLE_ROLES, setUserRole } from "@/lib/role-admin";

const RoleChangeSchema = z.object({
  username: z.string().trim().min(3).max(33),
  role: z.enum(GRANTABLE_ROLES),
  grant: z.boolean(),
});

/** Grants or removes a role, for example `competition_organizer` after an access request. */
export async function POST(req: Request) {
  try {
    const admin = await requireAdminRole(["super_admin", "platform_admin"]);
    const body = RoleChangeSchema.parse(await req.json().catch(() => null));
    const result = await setUserRole({
      actor: { id: admin.id, roles: admin.roles },
      username: body.username,
      role: body.role,
      grant: body.grant,
    });
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return handleApiError(err);
  }
}
