import { NextResponse } from "next/server";
import { z } from "zod";
import { ConsinzoError } from "@consinzo/shared";
import {
  getSessionUser,
  hashPassword,
  setLocalSessionCookie,
  toSessionUser,
} from "@/lib/auth";
import { getAuthMethodAvailability } from "@/lib/auth-methods";
import { handleApiError } from "@/lib/http";
import { consumeLocalRecoveryOtp } from "@/lib/otp";
import { enforceRateLimitGlobal, getClientIp } from "@/lib/rate-limit";
import { readDb, writeDb } from "@/lib/store";
import { getSupabaseServerAuthClient } from "@/lib/supabase";

const ResetSchema = z.object({
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
  email: z.string().trim().toLowerCase().email().max(160).optional(),
  code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit recovery code").optional(),
});

/**
 * Completes password reset:
 * - Supabase mode: updates password on the active recovery session established by `/auth/callback`.
 * - Local mode: verifies recovery code (or active local session) and updates `passwordHash`.
 */
export async function POST(req: Request) {
  try {
    const body = ResetSchema.parse(await req.json());
    const methods = getAuthMethodAvailability();

    await enforceRateLimitGlobal(
      `pw-reset-ip:${getClientIp(req)}`,
      15,
      15 * 60 * 1000,
      "password reset attempts"
    );

    if (methods.mode === "supabase") {
      const authClient = await getSupabaseServerAuthClient();
      if (!authClient) {
        throw new ConsinzoError("SUPABASE_UNAVAILABLE", "Auth client unavailable.", 500);
      }
      const { data: userRes, error: userErr } = await authClient.auth.getUser();
      if (userErr || !userRes?.user) {
        throw new ConsinzoError(
          "UNAUTHORIZED",
          "Your reset link has expired or is invalid. Request a new password reset.",
          401
        );
      }
      const { error: updateErr } = await authClient.auth.updateUser({
        password: body.password,
      });
      if (updateErr) {
        throw new ConsinzoError("RESET_FAILED", updateErr.message, 400);
      }
      return NextResponse.json({ reset: true });
    }

    let targetUserId: string | null = null;
    if (body.email && body.code) {
      await enforceRateLimitGlobal(
        `pw-reset-code:${body.email}`,
        8,
        15 * 60 * 1000,
        "password reset attempts"
      );
      consumeLocalRecoveryOtp(body.email, body.code);
      const db = readDb();
      const hit = db.users.find((u) => u.email === body.email);
      if (!hit) {
        throw new ConsinzoError("INVALID_CODE", "Invalid recovery request.", 401);
      }
      targetUserId = hit.id;
    } else {
      const session = await getSessionUser();
      if (session) targetUserId = session.id;
    }

    if (!targetUserId) {
      throw new ConsinzoError(
        "UNAUTHORIZED",
        "Enter your email and 6-digit recovery code to reset your password.",
        401
      );
    }

    const db = readDb();
    const user = db.users.find((u) => u.id === targetUserId);
    if (!user) {
      throw new ConsinzoError("NOT_FOUND", "Account not found.", 404);
    }

    user.passwordHash = hashPassword(body.password);
    writeDb(db);

    const res = NextResponse.json({ reset: true, user: toSessionUser(user) });
    setLocalSessionCookie(res, user.id);
    return res;
  } catch (err) {
    return handleApiError(err);
  }
}
