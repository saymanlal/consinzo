import { NextResponse } from "next/server";
import { z } from "zod";
import {
  elevateExistingAdminSession,
  requireAdminPermission,
} from "@/lib/admin/session";
import { handleApiError } from "@/lib/http";

const ReauthSchema = z.object({
  code: z.string().trim().min(6).max(16),
});

export async function POST(req: Request) {
  try {
    const ctx = await requireAdminPermission(req, "overview:read");
    const body = ReauthSchema.parse(await req.json().catch(() => null));
    const result = await elevateExistingAdminSession({
      sessionId: ctx.adminSessionId,
      userId: ctx.user.id,
      code: body.code,
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
    });
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return handleApiError(err);
  }
}
