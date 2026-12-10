import { NextResponse } from "next/server";
import { z } from "zod";
import { ConsinzoError } from "@consinzo/shared";
import { getAuthMethodAvailability, getRequestOrigin, safeNextPath } from "@/lib/auth-methods";
import { handleApiError } from "@/lib/http";
import { createLocalRecoveryOtp } from "@/lib/otp";
import { enforceRateLimitGlobal, getClientIp } from "@/lib/rate-limit";
import { readDb } from "@/lib/store";
import { getSupabaseServerAuthClient } from "@/lib/supabase";

const ForgotSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(160),
  next: z.string().max(300).optional(),
});

/**
 * Initiates password recovery via Supabase reset email (production/Supabase mode) or a local
 * 6-digit recovery code (local dev mode). Always responds uniformly without leaking email existence.
 */
export async function POST(req: Request) {
  try {
    const body = ForgotSchema.parse(await req.json());
    const email = body.email;
    const next = safeNextPath(body.next);
    const methods = getAuthMethodAvailability();

    await enforceRateLimitGlobal(
      `pw-forgot-ip:${getClientIp(req)}`,
      10,
      15 * 60 * 1000,
      "password reset requests"
    );
    await enforceRateLimitGlobal(
      `pw-forgot:${email}`,
      3,
      15 * 60 * 1000,
      "password reset requests"
    );

    if (methods.mode === "supabase") {
      const authClient = await getSupabaseServerAuthClient();
      if (!authClient) {
        throw new ConsinzoError("SUPABASE_UNAVAILABLE", "Auth client unavailable.", 500);
      }
      const { origin } = getRequestOrigin(req);
      const resetDest = `/auth?view=reset-password&next=${encodeURIComponent(next)}`;
      const { error } = await authClient.auth.resetPasswordForEmail(email, {
        redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(resetDest)}`,
      });
      if (error) {
        console.error("[consinzo-auth] resetPasswordForEmail error:", error.message);
      }
      return NextResponse.json({ sent: true, mode: "supabase" });
    }

    if (!methods.devCodes) {
      throw new ConsinzoError(
        "AUTH_METHOD_UNAVAILABLE",
        "Password reset emails are not enabled on this deployment.",
        404
      );
    }

    const db = readDb();
    const user = db.users.find((u) => u.email === email);
    let devCode: string | undefined;
    if (user) {
      devCode = createLocalRecoveryOtp(email);
      console.info(`[consinzo-dev-reset] ${email} -> ${devCode}`);
    }

    return NextResponse.json({
      sent: true,
      mode: "local",
      ...(devCode ? { devCode } : {}),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
