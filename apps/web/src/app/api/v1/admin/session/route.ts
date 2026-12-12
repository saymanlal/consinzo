import { NextResponse } from "next/server";
import { z } from "zod";
import { getPermissionsForRoles } from "@/lib/admin/rbac";
import {
  ADMIN_IMPERSONATION_COOKIE,
  clearAdminSessionCookie,
  createAdminSessionAfterMfa,
  getActiveAdminSession,
  getMfaStatus,
  getRequestMeta,
  requireAdminUserOnly,
  revokeAdminSessionById,
  setAdminSessionCookie,
} from "@/lib/admin/session";
import { handleApiError } from "@/lib/http";
import { readDb } from "@/lib/store";
import { getServerEnv } from "@/lib/env";
import { getSupabaseAdminClient } from "@/lib/supabase";
import { cookies } from "next/headers";

const VerifySchema = z.object({
  code: z.string().trim().min(6).max(16),
  elevate: z.boolean().optional(),
});

export async function GET(req: Request) {
  try {
    const user = await requireAdminUserOnly(req);
    const [mfa, adminSession] = await Promise.all([
      getMfaStatus(user.id),
      getActiveAdminSession(user.id),
    ]);

    let impersonation: {
      id: string;
      targetUserId: string;
      targetUsername?: string;
      expiresAt: string;
    } | null = null;
    const cookieStore = await cookies();
    const impId = cookieStore.get(ADMIN_IMPERSONATION_COOKIE)?.value;
    if (impId) {
      const nowIso = new Date().toISOString();
      const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
      if (supabase) {
        const { data } = await supabase
          .from("admin_impersonation_sessions")
          .select("id, target_user_id, expires_at, revoked_at, target:profiles!admin_impersonation_sessions_target_user_id_fkey(username)")
          .eq("id", impId)
          .eq("admin_id", user.id)
          .is("revoked_at", null)
          .gt("expires_at", nowIso)
          .maybeSingle();
        if (data) {
          const targetRel = data.target as { username?: string } | Array<{ username?: string }> | null;
          const targetUsername = Array.isArray(targetRel) ? targetRel[0]?.username : targetRel?.username;
          impersonation = {
            id: String(data.id),
            targetUserId: String(data.target_user_id),
            targetUsername: targetUsername ?? undefined,
            expiresAt: String(data.expires_at),
          };
        }
      } else {
        const db = readDb();
        const imp = db.adminImpersonationSessions.find(
          (s) => s.id === impId && s.adminId === user.id && !s.revokedAt && s.expiresAt > nowIso
        );
        if (imp) {
          const target = db.users.find((u) => u.id === imp.targetUserId);
          impersonation = {
            id: imp.id,
            targetUserId: imp.targetUserId,
            targetUsername: target?.username,
            expiresAt: imp.expiresAt,
          };
        }
      }
    }

    return NextResponse.json(
      {
        user: {
          id: user.id,
          email: user.email,
          username: user.username,
          displayName: user.displayName,
          roles: user.roles,
        },
        permissions: getPermissionsForRoles(user.roles),
        mfa,
        adminSession: adminSession
          ? {
              active: true,
              id: adminSession.id,
              expiresAt: adminSession.expiresAt,
              elevatedUntil: adminSession.elevatedUntil,
            }
          : { active: false },
        impersonation,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireAdminUserOnly(req);
    const body = VerifySchema.parse(await req.json().catch(() => null));
    const meta = getRequestMeta(req);
    const created = await createAdminSessionAfterMfa({
      userId: user.id,
      code: body.code,
      elevate: body.elevate,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });
    const res = NextResponse.json({
      ok: true,
      sessionId: created.sessionId,
      expiresAt: created.expiresAt,
      elevatedUntil: created.elevatedUntil,
    });
    setAdminSessionCookie(res, created.rawToken);
    return res;
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(req: Request) {
  try {
    const user = await requireAdminUserOnly(req);
    const active = await getActiveAdminSession(user.id);
    if (active) {
      await revokeAdminSessionById(active.id);
    }
    const res = NextResponse.json({ ok: true });
    clearAdminSessionCookie(res);
    return res;
  } catch (err) {
    return handleApiError(err);
  }
}
