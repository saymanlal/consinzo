import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getAddress, verifyMessage } from "viem";
import { parseSiweMessage } from "viem/siwe";
import { z } from "zod";
import { ConsinzoError } from "@consinzo/shared";
import {
  hashPassword,
  requireSessionUser,
  verifyPassword,
  verifyTypedToken,
} from "@/lib/auth";
import { getRequestOrigin } from "@/lib/auth-methods";
import {
  getUserPasswordHashLocal,
  getUserProfileById,
  setAccountPassword,
  setProfilePrivacy,
  updateAccountEmail,
  updateAccountWallet,
  updateUserProfileSafe,
} from "@/lib/data-adapter";
import { getServerEnv } from "@/lib/env";
import { handleApiError } from "@/lib/http";

const NONCE_COOKIE = "consinzo_wallet_nonce";

const EmailSchema = z.object({
  action: z.literal("update_email"),
  email: z.string().trim().email("Enter a valid email address.").max(160),
});

const GithubSchema = z.object({
  action: z.literal("update_github"),
  github: z.string().trim().max(200),
});

const LinkWalletSchema = z.object({
  action: z.literal("link_wallet"),
  message: z.string().min(40).max(2000).optional(),
  signature: z.string().regex(/^0x[0-9a-fA-F]{130}$/).optional(),
  address: z.string().regex(/^0x[0-9a-fA-F]{40}$/).optional(),
});

const UnlinkWalletSchema = z.object({
  action: z.literal("unlink_wallet"),
});

const PasswordSchema = z.object({
  action: z.literal("change_password"),
  currentPassword: z.string().max(128).optional(),
  newPassword: z.string().min(8, "Password must be at least 8 characters.").max(128),
});

const PrivacySchema = z.object({
  action: z.literal("update_privacy"),
  isPrivate: z.boolean(),
});

const AccountActionSchema = z.discriminatedUnion("action", [
  EmailSchema,
  PrivacySchema,
  GithubSchema,
  LinkWalletSchema,
  UnlinkWalletSchema,
  PasswordSchema,
]);

function normalizeGithubInput(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) {
    const parsed = new URL(trimmed);
    if (parsed.hostname.toLowerCase() !== "github.com" && parsed.hostname.toLowerCase() !== "www.github.com") {
      throw new ConsinzoError("INVALID_GITHUB", "Use a valid github.com profile URL or username.", 400);
    }
    const cleanPath = parsed.pathname.replace(/^\/+|\/+$/g, "");
    if (!/^[a-zA-Z0-9-]{1,39}$/.test(cleanPath)) {
      throw new ConsinzoError("INVALID_GITHUB", "Invalid GitHub username.", 400);
    }
    return `https://github.com/${cleanPath}`;
  }
  const handle = trimmed.replace(/^@/, "");
  if (!/^[a-zA-Z0-9-]{1,39}$/.test(handle)) {
    throw new ConsinzoError("INVALID_GITHUB", "Invalid GitHub username.", 400);
  }
  return `https://github.com/${handle}`;
}

export async function PATCH(req: Request) {
  try {
    const session = await requireSessionUser();
    const payload = AccountActionSchema.parse(await req.json());

    if (payload.action === "update_email") {
      const email = await updateAccountEmail(session.id, payload.email);
      const profile = await getUserProfileById(session.id);
      return NextResponse.json({ ok: true, email, profile });
    }

    if (payload.action === "update_privacy") {
      const isPrivate = await setProfilePrivacy(session.id, payload.isPrivate);
      return NextResponse.json({ ok: true, isPrivate });
    }

    if (payload.action === "update_github") {
      const githubUrl = normalizeGithubInput(payload.github);
      const profile = await updateUserProfileSafe(session.id, { githubUrl });
      return NextResponse.json({ ok: true, githubUrl, profile });
    }

    if (payload.action === "link_wallet") {
      let checksumAddress: string;
      if (payload.message && payload.signature) {
        const cookieStore = await cookies();
        const issued = verifyTypedToken<{ nonce: string; address: string }>(
          "wallet-nonce",
          cookieStore.get(NONCE_COOKIE)?.value
        );
        const parsed = parseSiweMessage(payload.message);
        const { host } = getRequestOrigin(req);
        if (
          !issued ||
          !parsed.address ||
          !parsed.nonce ||
          parsed.nonce !== issued.nonce ||
          getAddress(parsed.address) !== issued.address ||
          parsed.domain !== host
        ) {
          throw new ConsinzoError("WALLET_SIGNATURE_INVALID", "Wallet verification failed.", 401);
        }
        const ok = await verifyMessage({
          address: issued.address as `0x${string}`,
          message: payload.message,
          signature: payload.signature as `0x${string}`,
        }).catch(() => false);
        if (!ok) {
          throw new ConsinzoError("WALLET_SIGNATURE_INVALID", "Wallet signature invalid.", 401);
        }
        checksumAddress = issued.address;
      } else if (payload.address) {
        checksumAddress = getAddress(payload.address);
      } else {
        throw new ConsinzoError("WALLET_REQUIRED", "Provide a wallet signature or valid EVM address.", 400);
      }

      const walletAddress = await updateAccountWallet(session.id, checksumAddress);
      const profile = await getUserProfileById(session.id);
      const res = NextResponse.json({ ok: true, walletAddress, profile });
      res.cookies.set(NONCE_COOKIE, "", { path: "/api/v1/auth/wallet", maxAge: 0 });
      return res;
    }

    if (payload.action === "unlink_wallet") {
      await updateAccountWallet(session.id, null);
      const profile = await getUserProfileById(session.id);
      return NextResponse.json({ ok: true, walletAddress: null, profile });
    }

    // change_password
    if (!getServerEnv().isSupabaseConfigured) {
      const currentHash = await getUserPasswordHashLocal(session.id);
      if (currentHash && (!payload.currentPassword || !verifyPassword(payload.currentPassword, currentHash))) {
        throw new ConsinzoError("INVALID_PASSWORD", "Current password is incorrect.", 401);
      }
    }
    await setAccountPassword(session.id, payload.newPassword, hashPassword(payload.newPassword));
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
