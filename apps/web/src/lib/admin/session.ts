import crypto from "node:crypto";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { ConsinzoError } from "@consinzo/shared";
import { requireSessionUser, type SessionUser } from "@/lib/auth";
import { getServerEnv } from "@/lib/env";
import { enforceRateLimitGlobal, getClientIp } from "@/lib/rate-limit";
import { readDb, writeDb } from "@/lib/store";
import { getSupabaseAdminClient } from "@/lib/supabase";
import { recordAdminAudit } from "./audit";
import { hasPermission, isAdminRole, type AdminPermission } from "./rbac";
import {
  buildOtpAuthUri,
  decryptMfaSecret,
  encryptMfaSecret,
  generateRecoveryCodes,
  generateTotpSecret,
  hashRecoveryCode,
  verifyTotpCode,
} from "./totp";

export const ADMIN_SESSION_COOKIE = "consinzo_admin_session";
export const ADMIN_IMPERSONATION_COOKIE = "consinzo_view_as";
export const ADMIN_SESSION_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours
export const ADMIN_ELEVATION_TTL_MS = 10 * 60 * 1000; // 10 minutes
export const ADMIN_IMPERSONATION_TTL_MS = 15 * 60 * 1000; // 15 minutes

export interface AdminContext {
  user: SessionUser;
  adminSessionId: string;
  elevatedUntil: string | null;
  ipAddress: string;
  userAgent: string;
}

export function getRequestMeta(req?: Request | null): { ipAddress: string; userAgent: string } {
  if (!req) return { ipAddress: "local", userAgent: "" };
  return {
    ipAddress: getClientIp(req),
    userAgent: (req.headers.get("user-agent") ?? "").slice(0, 300),
  };
}

export function assertSameOrigin(req: Request): void {
  const method = req.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return;

  const secFetchSite = req.headers.get("sec-fetch-site");
  if (secFetchSite === "cross-site") {
    throw new ConsinzoError("CSRF_BLOCKED", "Cross-site state-changing request blocked.", 403);
  }

  const origin = req.headers.get("origin");
  const referer = req.headers.get("referer");
  const host = req.headers.get("host");
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;

  const allowedHosts = new Set<string>();
  if (host) allowedHosts.add(host.toLowerCase());
  if (appUrl) {
    try {
      allowedHosts.add(new URL(appUrl).host.toLowerCase());
    } catch {
      // ignore invalid appUrl
    }
  }

  const checkUrlHost = (raw: string | null): boolean => {
    if (!raw) return true;
    try {
      const parsed = new URL(raw);
      return allowedHosts.size === 0 || allowedHosts.has(parsed.host.toLowerCase());
    } catch {
      return false;
    }
  };

  if (origin && !checkUrlHost(origin)) {
    throw new ConsinzoError("CSRF_BLOCKED", "Origin mismatch on administrative request.", 403);
  }
  if (!origin && referer && !checkUrlHost(referer)) {
    throw new ConsinzoError("CSRF_BLOCKED", "Referer mismatch on administrative request.", 403);
  }
}

function hashSessionToken(rawToken: string): string {
  const { authSecret } = getServerEnv();
  return crypto.createHmac("sha256", authSecret).update(rawToken).digest("hex");
}

export function setAdminSessionCookie(res: NextResponse, rawToken: string): void {
  res.cookies.set(ADMIN_SESSION_COOKIE, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: Math.floor(ADMIN_SESSION_TTL_MS / 1000),
  });
}

export function clearAdminSessionCookie(res: NextResponse): void {
  res.cookies.set(ADMIN_SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getMfaStatus(userId: string): Promise<{
  enrolled: boolean;
  verified: boolean;
  lastVerifiedAt: string | null;
}> {
  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  if (supabase) {
    const { data } = await supabase
      .from("admin_mfa_factors")
      .select("verified, last_verified_at")
      .eq("user_id", userId)
      .maybeSingle();
    if (!data) return { enrolled: false, verified: false, lastVerifiedAt: null };
    return {
      enrolled: true,
      verified: Boolean(data.verified),
      lastVerifiedAt: data.last_verified_at ? String(data.last_verified_at) : null,
    };
  }

  const db = readDb();
  const factor = db.adminMfaFactors.find((f) => f.userId === userId);
  if (!factor) return { enrolled: false, verified: false, lastVerifiedAt: null };
  return {
    enrolled: true,
    verified: factor.verified,
    lastVerifiedAt: factor.lastVerifiedAt ?? null,
  };
}

export async function startMfaEnrollment(input: {
  userId: string;
  accountName: string;
}): Promise<{ secret: string; otpauthUri: string }> {
  const secret = generateTotpSecret();
  const encrypted = encryptMfaSecret(secret);
  const now = new Date().toISOString();

  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  if (supabase) {
    const { data: existing } = await supabase
      .from("admin_mfa_factors")
      .select("verified")
      .eq("user_id", input.userId)
      .maybeSingle();
    if (existing?.verified) {
      throw new ConsinzoError("MFA_ALREADY_ACTIVE", "MFA is already verified for this account.", 409);
    }
    const { error } = await supabase.from("admin_mfa_factors").upsert({
      user_id: input.userId,
      totp_secret_encrypted: encrypted,
      verified: false,
      recovery_codes_hashes: [],
      updated_at: now,
    });
    if (error) {
      throw new ConsinzoError("MFA_ENROLL_FAILED", "Could not initialize MFA enrollment.", 500);
    }
  } else {
    const db = readDb();
    const existing = db.adminMfaFactors.find((f) => f.userId === input.userId);
    if (existing?.verified) {
      throw new ConsinzoError("MFA_ALREADY_ACTIVE", "MFA is already verified for this account.", 409);
    }
    const idx = db.adminMfaFactors.findIndex((f) => f.userId === input.userId);
    const row = {
      userId: input.userId,
      totpSecretEncrypted: encrypted,
      verified: false,
      recoveryCodesHashes: [],
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    if (idx >= 0) db.adminMfaFactors[idx] = row;
    else db.adminMfaFactors.push(row);
    writeDb(db);
  }

  return {
    secret,
    otpauthUri: buildOtpAuthUri({ secret, accountName: input.accountName }),
  };
}

export async function confirmMfaEnrollment(input: {
  userId: string;
  code: string;
  ipAddress?: string;
  userAgent?: string;
}): Promise<{ recoveryCodes: string[] }> {
  const now = new Date().toISOString();
  const recoveryCodes = generateRecoveryCodes(8);
  const recoveryHashes = recoveryCodes.map(hashRecoveryCode);

  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  if (supabase) {
    const { data: factor } = await supabase
      .from("admin_mfa_factors")
      .select("totp_secret_encrypted, verified")
      .eq("user_id", input.userId)
      .maybeSingle();
    if (!factor) {
      throw new ConsinzoError("MFA_NOT_STARTED", "Start MFA enrollment first.", 400);
    }
    const secret = decryptMfaSecret(String(factor.totp_secret_encrypted));
    if (!verifyTotpCode(secret, input.code)) {
      throw new ConsinzoError("INVALID_MFA_CODE", "Invalid 6-digit authenticator code.", 401);
    }
    await supabase
      .from("admin_mfa_factors")
      .update({
        verified: true,
        recovery_codes_hashes: recoveryHashes,
        last_verified_at: now,
        updated_at: now,
      })
      .eq("user_id", input.userId);
  } else {
    const db = readDb();
    const factor = db.adminMfaFactors.find((f) => f.userId === input.userId);
    if (!factor) {
      throw new ConsinzoError("MFA_NOT_STARTED", "Start MFA enrollment first.", 400);
    }
    const secret = decryptMfaSecret(factor.totpSecretEncrypted);
    if (!verifyTotpCode(secret, input.code)) {
      throw new ConsinzoError("INVALID_MFA_CODE", "Invalid 6-digit authenticator code.", 401);
    }
    factor.verified = true;
    factor.recoveryCodesHashes = recoveryHashes;
    factor.lastVerifiedAt = now;
    factor.updatedAt = now;
    writeDb(db);
  }

  await recordAdminAudit({
    actorId: input.userId,
    action: "admin.mfa.enrolled",
    targetType: "admin_mfa",
    targetId: input.userId,
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
  });

  return { recoveryCodes };
}

export async function verifyMfaCodeForUser(userId: string, code: string): Promise<boolean> {
  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  const now = new Date().toISOString();

  if (supabase) {
    const { data: factor } = await supabase
      .from("admin_mfa_factors")
      .select("totp_secret_encrypted, verified, recovery_codes_hashes")
      .eq("user_id", userId)
      .maybeSingle();
    if (!factor || !factor.verified) return false;

    const secret = decryptMfaSecret(String(factor.totp_secret_encrypted));
    if (verifyTotpCode(secret, code)) {
      await supabase
        .from("admin_mfa_factors")
        .update({ last_verified_at: now, updated_at: now })
        .eq("user_id", userId);
      return true;
    }

    const codeHash = hashRecoveryCode(code);
    const hashes = Array.isArray(factor.recovery_codes_hashes)
      ? (factor.recovery_codes_hashes as string[])
      : [];
    const matchIdx = hashes.indexOf(codeHash);
    if (matchIdx >= 0) {
      const remaining = hashes.filter((_, idx) => idx !== matchIdx);
      await supabase
        .from("admin_mfa_factors")
        .update({ recovery_codes_hashes: remaining, last_verified_at: now, updated_at: now })
        .eq("user_id", userId);
      return true;
    }
    return false;
  }

  const db = readDb();
  const factor = db.adminMfaFactors.find((f) => f.userId === userId);
  if (!factor || !factor.verified) return false;
  const secret = decryptMfaSecret(factor.totpSecretEncrypted);
  if (verifyTotpCode(secret, code)) {
    factor.lastVerifiedAt = now;
    factor.updatedAt = now;
    writeDb(db);
    return true;
  }
  const codeHash = hashRecoveryCode(code);
  const matchIdx = factor.recoveryCodesHashes.indexOf(codeHash);
  if (matchIdx >= 0) {
    factor.recoveryCodesHashes.splice(matchIdx, 1);
    factor.lastVerifiedAt = now;
    factor.updatedAt = now;
    writeDb(db);
    return true;
  }
  return false;
}

export async function createAdminSessionAfterMfa(input: {
  userId: string;
  code: string;
  elevate?: boolean;
  ipAddress: string;
  userAgent: string;
}): Promise<{ rawToken: string; sessionId: string; expiresAt: string; elevatedUntil: string | null }> {
  const valid = await verifyMfaCodeForUser(input.userId, input.code);
  if (!valid) {
    throw new ConsinzoError("INVALID_MFA_CODE", "Invalid authenticator or recovery code.", 401);
  }

  const rawToken = crypto.randomBytes(32).toString("base64url");
  const tokenHash = hashSessionToken(rawToken);
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const expiresAt = new Date(nowMs + ADMIN_SESSION_TTL_MS).toISOString();
  const elevatedUntil = input.elevate
    ? new Date(nowMs + ADMIN_ELEVATION_TTL_MS).toISOString()
    : null;
  const sessionId = crypto.randomUUID();

  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  if (supabase) {
    const { error } = await supabase.from("admin_sessions").insert({
      id: sessionId,
      user_id: input.userId,
      token_hash: tokenHash,
      mfa_verified_at: nowIso,
      elevated_until: elevatedUntil,
      ip_address: input.ipAddress,
      user_agent: input.userAgent,
      expires_at: expiresAt,
    });
    if (error) {
      throw new ConsinzoError("ADMIN_SESSION_FAILED", "Could not start admin session.", 500);
    }
  } else {
    const db = readDb();
    db.adminSessions.unshift({
      id: sessionId,
      userId: input.userId,
      tokenHash,
      mfaVerifiedAt: nowIso,
      elevatedUntil: elevatedUntil ?? undefined,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
      expiresAt,
      createdAt: nowIso,
    });
    writeDb(db);
  }

  await recordAdminAudit({
    actorId: input.userId,
    action: "admin.session.created",
    targetType: "admin_session",
    targetId: sessionId,
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
  });

  return { rawToken, sessionId, expiresAt, elevatedUntil };
}

export async function elevateExistingAdminSession(input: {
  sessionId: string;
  userId: string;
  code: string;
  ipAddress: string;
  userAgent: string;
}): Promise<{ elevatedUntil: string }> {
  const valid = await verifyMfaCodeForUser(input.userId, input.code);
  if (!valid) {
    throw new ConsinzoError("INVALID_MFA_CODE", "Invalid authenticator or recovery code.", 401);
  }
  const elevatedUntil = new Date(Date.now() + ADMIN_ELEVATION_TTL_MS).toISOString();

  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  if (supabase) {
    await supabase
      .from("admin_sessions")
      .update({ elevated_until: elevatedUntil })
      .eq("id", input.sessionId)
      .eq("user_id", input.userId);
  } else {
    const db = readDb();
    const s = db.adminSessions.find((x) => x.id === input.sessionId && x.userId === input.userId);
    if (s) {
      s.elevatedUntil = elevatedUntil;
      writeDb(db);
    }
  }

  await recordAdminAudit({
    actorId: input.userId,
    action: "admin.session.elevated",
    targetType: "admin_session",
    targetId: input.sessionId,
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
  });

  return { elevatedUntil };
}

export async function getActiveAdminSession(userId: string): Promise<{
  id: string;
  expiresAt: string;
  elevatedUntil: string | null;
} | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  if (!rawToken) return null;
  const tokenHash = hashSessionToken(rawToken);
  const nowIso = new Date().toISOString();

  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  if (supabase) {
    const { data } = await supabase
      .from("admin_sessions")
      .select("id, expires_at, elevated_until, revoked_at")
      .eq("token_hash", tokenHash)
      .eq("user_id", userId)
      .is("revoked_at", null)
      .gt("expires_at", nowIso)
      .maybeSingle();
    if (!data) return null;
    return {
      id: String(data.id),
      expiresAt: String(data.expires_at),
      elevatedUntil: data.elevated_until ? String(data.elevated_until) : null,
    };
  }

  const db = readDb();
  const session = db.adminSessions.find(
    (s) =>
      s.tokenHash === tokenHash &&
      s.userId === userId &&
      !s.revokedAt &&
      s.expiresAt > nowIso
  );
  if (!session) return null;
  return {
    id: session.id,
    expiresAt: session.expiresAt,
    elevatedUntil: session.elevatedUntil ?? null,
  };
}

export async function revokeAdminSessionById(sessionId: string): Promise<void> {
  const now = new Date().toISOString();
  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  if (supabase) {
    await supabase.from("admin_sessions").update({ revoked_at: now }).eq("id", sessionId);
    return;
  }
  const db = readDb();
  const s = db.adminSessions.find((x) => x.id === sessionId);
  if (s) {
    s.revokedAt = now;
    writeDb(db);
  }
}

export async function revokeAllAdminSessionsForUser(userId: string): Promise<void> {
  const now = new Date().toISOString();
  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  if (supabase) {
    await supabase
      .from("admin_sessions")
      .update({ revoked_at: now })
      .eq("user_id", userId)
      .is("revoked_at", null);
    return;
  }
  const db = readDb();
  let changed = false;
  for (const s of db.adminSessions) {
    if (s.userId === userId && !s.revokedAt) {
      s.revokedAt = now;
      changed = true;
    }
  }
  if (changed) writeDb(db);
}

async function assertAccountActive(userId: string): Promise<void> {
  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  if (supabase) {
    const { data } = await supabase
      .from("profiles")
      .select("status, suspended_until")
      .eq("id", userId)
      .maybeSingle();
    const status = data?.status ? String(data.status) : "active";
    if (status === "banned" || status === "deleted") {
      throw new ConsinzoError("ACCOUNT_DISABLED", "This account is disabled.", 403);
    }
    if (status === "suspended") {
      const until = data?.suspended_until ? new Date(String(data.suspended_until)).getTime() : 0;
      if (!until || until > Date.now()) {
        throw new ConsinzoError("ACCOUNT_SUSPENDED", "This account is currently suspended.", 403);
      }
    }
    return;
  }

  const db = readDb();
  const user = db.users.find((u) => u.id === userId);
  if (!user) return;
  if (user.status === "banned" || user.status === "deleted") {
    throw new ConsinzoError("ACCOUNT_DISABLED", "This account is disabled.", 403);
  }
  if (user.status === "suspended") {
    const until = user.suspendedUntil ? new Date(user.suspendedUntil).getTime() : 0;
    if (!until || until > Date.now()) {
      throw new ConsinzoError("ACCOUNT_SUSPENDED", "This account is currently suspended.", 403);
    }
  }
}

export async function requireAdminUserOnly(req?: Request | null): Promise<SessionUser> {
  if (req) assertSameOrigin(req);
  const user = await requireSessionUser();
  if (!isAdminRole(user.roles)) {
    throw new ConsinzoError(
      "FORBIDDEN",
      "Administrative access requires an authorized staff role.",
      403
    );
  }
  await assertAccountActive(user.id);
  await enforceRateLimitGlobal(`admin-api:${user.id}`, 120, 60_000, "admin API requests");
  return user;
}

export async function requireAdminPermission(
  req: Request | null,
  permission: AdminPermission,
  opts?: { requireElevated?: boolean }
): Promise<AdminContext> {
  const user = await requireAdminUserOnly(req);
  if (!hasPermission(user.roles, permission)) {
    throw new ConsinzoError(
      "FORBIDDEN",
      `Missing required administrative permission: ${permission}.`,
      403
    );
  }

  const mfa = await getMfaStatus(user.id);
  if (!mfa.enrolled || !mfa.verified) {
    throw new ConsinzoError(
      "MFA_ENROLLMENT_REQUIRED",
      "Mandatory MFA must be enrolled and verified before accessing admin resources.",
      403
    );
  }

  const session = await getActiveAdminSession(user.id);
  if (!session) {
    throw new ConsinzoError(
      "MFA_VERIFICATION_REQUIRED",
      "Verify your MFA code to start a short-lived admin session.",
      403
    );
  }

  if (opts?.requireElevated) {
    const elevatedMs = session.elevatedUntil ? new Date(session.elevatedUntil).getTime() : 0;
    if (!elevatedMs || elevatedMs <= Date.now()) {
      throw new ConsinzoError(
        "REAUTH_REQUIRED",
        "Re-authenticate with your MFA code to perform this sensitive action.",
        403
      );
    }
  }

  const meta = getRequestMeta(req);
  return {
    user,
    adminSessionId: session.id,
    elevatedUntil: session.elevatedUntil,
    ipAddress: meta.ipAddress,
    userAgent: meta.userAgent,
  };
}
