import { NextResponse } from "next/server";
import { z } from "zod";
import {
  confirmMfaEnrollment,
  createAdminSessionAfterMfa,
  getRequestMeta,
  requireAdminUserOnly,
  setAdminSessionCookie,
  startMfaEnrollment,
} from "@/lib/admin/session";
import { handleApiError } from "@/lib/http";

const ConfirmSchema = z.object({
  code: z.string().trim().min(6).max(16),
});

export async function POST(req: Request) {
  try {
    const user = await requireAdminUserOnly(req);
    const enrollment = await startMfaEnrollment({
      userId: user.id,
      accountName: user.email || user.username,
    });
    return NextResponse.json(enrollment, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PUT(req: Request) {
  try {
    const user = await requireAdminUserOnly(req);
    const body = ConfirmSchema.parse(await req.json().catch(() => null));
    const meta = getRequestMeta(req);
    const { recoveryCodes } = await confirmMfaEnrollment({
      userId: user.id,
      code: body.code,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });

    const session = await createAdminSessionAfterMfa({
      userId: user.id,
      code: body.code,
      elevate: true,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });

    const res = NextResponse.json(
      {
        ok: true,
        recoveryCodes,
        sessionId: session.sessionId,
        expiresAt: session.expiresAt,
        elevatedUntil: session.elevatedUntil,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
    setAdminSessionCookie(res, session.rawToken);
    return res;
  } catch (err) {
    return handleApiError(err);
  }
}
