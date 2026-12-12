import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  ADMIN_IMPERSONATION_COOKIE,
  ADMIN_IMPERSONATION_TTL_MS,
  requireAdminPermission,
} from "@/lib/admin/session";
import {
  startReadOnlyImpersonation,
  stopReadOnlyImpersonation,
} from "@/lib/admin/users";
import { handleApiError } from "@/lib/http";

const StartSchema = z.object({
  reason: z.string().trim().min(3).max(300),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireAdminPermission(req, "users:impersonate", {
      requireElevated: true,
    });
    const { id } = await context.params;
    const body = StartSchema.parse(await req.json().catch(() => null));
    const started = await startReadOnlyImpersonation({
      adminId: ctx.user.id,
      targetUserId: id,
      reason: body.reason,
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
    });

    const res = NextResponse.json({ ok: true, readOnly: true, impersonation: started });
    res.cookies.set(ADMIN_IMPERSONATION_COOKIE, started.id, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: Math.floor(ADMIN_IMPERSONATION_TTL_MS / 1000),
    });
    return res;
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(req: Request) {
  try {
    const ctx = await requireAdminPermission(req, "users:impersonate");
    const cookieStore = await cookies();
    const impId = cookieStore.get(ADMIN_IMPERSONATION_COOKIE)?.value;
    if (impId) {
      await stopReadOnlyImpersonation({
        adminId: ctx.user.id,
        impersonationId: impId,
        ipAddress: ctx.ipAddress,
        userAgent: ctx.userAgent,
      });
    }
    const res = NextResponse.json({ ok: true });
    res.cookies.set(ADMIN_IMPERSONATION_COOKIE, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 0,
    });
    return res;
  } catch (err) {
    return handleApiError(err);
  }
}
