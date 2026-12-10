"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Check,
  Code2,
  Eye,
  EyeOff,
  Github,
  Globe2,
  KeyRound,
  LogOut,
  Lock,
  Mail,
  Palette,
  Settings,
  Unlink,
  Wallet,
} from "lucide-react";
import { Button, Card, Input } from "@consinzo/ui";
import { useI18n } from "@/components/i18n-provider";
import { PasswordInput } from "@/components/password-input";
import { ThemeSelector } from "@/components/theme-selector";
import { SUPPORTED_LANGUAGES } from "@/lib/i18n-catalog";
import { linkInjectedWalletToAccount, shortAddress } from "@/lib/wallet-client";

interface MeData {
  user: {
    id: string;
    username: string;
    displayName: string;
    email: string;
    phone: string | null;
    walletAddress: string | null;
    authProvider: string;
    githubUrl: string;
    isPrivate?: boolean;
  } | null;
}

const EDITOR_PREFS_KEY = "consinzo-editor-prefs";

interface EditorPrefs {
  fontSize: number;
  tabSize: 2 | 4;
  wordWrap: boolean;
  autoSave: boolean;
}

const DEFAULT_EDITOR_PREFS: EditorPrefs = {
  fontSize: 13,
  tabSize: 4,
  wordWrap: true,
  autoSave: true,
};

export default function SettingsPage() {
  const queryClient = useQueryClient();
  const { lang, setLanguage, t } = useI18n();

  const { data, isLoading } = useQuery<MeData>({
    queryKey: ["auth-me"],
    queryFn: async () => {
      const res = await fetch("/api/v1/auth/me");
      return res.ok ? res.json() : { user: null };
    },
  });
  const user = data?.user ?? null;

  const [signingOut, setSigningOut] = useState(false);
  async function signOut() {
    setSigningOut(true);
    try {
      await fetch("/api/v1/auth/logout", { method: "POST" });
    } finally {
      queryClient.setQueryData(["auth-me"], { user: null });
      window.location.assign("/");
    }
  }

  // Email
  const [emailInput, setEmailInput] = useState("");
  const [emailMsg, setEmailMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [emailSaving, setEmailSaving] = useState(false);

  // GitHub
  const [githubInput, setGithubInput] = useState("");
  const [githubMsg, setGithubMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [githubSaving, setGithubSaving] = useState(false);

  // Profile visibility
  const [privacyMsg, setPrivacyMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [privacySaving, setPrivacySaving] = useState(false);

  // Wallet
  const [manualWallet, setManualWallet] = useState("");
  const [walletMsg, setWalletMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [walletSaving, setWalletSaving] = useState(false);

  // Password
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordMsg, setPasswordMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [passwordSaving, setPasswordSaving] = useState(false);

  // IDE Prefs
  const [editorPrefs, setEditorPrefs] = useState<EditorPrefs>(DEFAULT_EDITOR_PREFS);
  const [prefsSaved, setPrefsSaved] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(EDITOR_PREFS_KEY);
      if (raw) {
        setEditorPrefs({ ...DEFAULT_EDITOR_PREFS, ...JSON.parse(raw) });
      }
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    if (user) {
      setEmailInput(user.email ?? "");
      setGithubInput(user.githubUrl ?? "");
    }
  }, [user?.username, user?.email, user?.githubUrl]);

  function updateEditorPrefs(patch: Partial<EditorPrefs>) {
    const next = { ...editorPrefs, ...patch };
    setEditorPrefs(next);
    try {
      window.localStorage.setItem(EDITOR_PREFS_KEY, JSON.stringify(next));
      setPrefsSaved(true);
      setTimeout(() => setPrefsSaved(false), 1800);
    } catch {
      /* ignore */
    }
  }

  async function submitAccountAction(
    body: Record<string, unknown>,
    setMsg: (m: { ok: boolean; text: string } | null) => void,
    setBusy: (b: boolean) => void,
    successText: string
  ) {
    setMsg(null);
    setBusy(true);
    try {
      const res = await fetch("/api/v1/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => null);
      if (res.ok) {
        setMsg({ ok: true, text: successText });
        await queryClient.invalidateQueries({ queryKey: ["auth-me"] });
        return true;
      }
      setMsg({ ok: false, text: json?.error?.message ?? "Request failed." });
      return false;
    } catch {
      setMsg({ ok: false, text: "Network error. Try again." });
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function handleConnectBrowserWallet() {
    setWalletMsg(null);
    setWalletSaving(true);
    try {
      const addr = await linkInjectedWalletToAccount();
      setWalletMsg({ ok: true, text: `Wallet ${shortAddress(addr)} verified & connected.` });
      await queryClient.invalidateQueries({ queryKey: ["auth-me"] });
    } catch (err) {
      setWalletMsg({
        ok: false,
        text: err instanceof Error ? err.message : "Could not connect browser wallet.",
      });
    } finally {
      setWalletSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1160px] px-4 py-8 lg:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200 pb-5">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold text-zinc-950">
            <Settings className="h-5 w-5 text-blue-700" />
            <span>{t("settings.title")}</span>
          </h1>
          <p className="mt-1 text-xs text-zinc-500 max-w-2xl">{t("settings.subtitle")}</p>
        </div>
        {user && (
          <Link
            href="/profile?edit=1"
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 bg-white px-3.5 py-2 text-xs font-medium text-zinc-900 hover:bg-zinc-50"
          >
            Edit Profile &amp; Web3 Avatar
          </Link>
        )}
      </div>

      {/* Theme & Language Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6 space-y-4">
          <div className="flex items-start gap-3">
            <Palette className="mt-0.5 h-4 w-4 text-blue-700 shrink-0" />
            <div>
              <h2 className="text-sm font-semibold text-zinc-950">{t("settings.appearance")}</h2>
              <p className="mt-1 text-xs text-zinc-500">{t("settings.appearanceDesc")}</p>
            </div>
          </div>
          <div className="pt-1">
            <ThemeSelector variant="labeled" />
          </div>
        </Card>

        <Card className="p-6 space-y-4">
          <div className="flex items-start gap-3">
            <Code2 className="mt-0.5 h-4 w-4 text-emerald-700 shrink-0" />
            <div className="flex-1">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-zinc-950">{t("settings.editorSection")}</h2>
                {prefsSaved && (
                  <span className="text-[11px] font-medium text-emerald-700">Saved</span>
                )}
              </div>
              <p className="mt-1 text-xs text-zinc-500">
                Customize Monaco editor typography, indentation, wrapping, and local auto-save.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <label className="block font-medium text-zinc-700">
              Font Size
              <select
                value={editorPrefs.fontSize}
                onChange={(e) => updateEditorPrefs({ fontSize: Number(e.target.value) })}
                className="mt-1 h-9 w-full rounded-md border border-zinc-300 bg-white px-2.5 text-xs text-zinc-900"
              >
                {[12, 13, 14, 15, 16].map((sz) => (
                  <option key={sz} value={sz}>
                    {sz}px
                  </option>
                ))}
              </select>
            </label>
            <label className="block font-medium text-zinc-700">
              Tab Size
              <select
                value={editorPrefs.tabSize}
                onChange={(e) =>
                  updateEditorPrefs({ tabSize: Number(e.target.value) === 2 ? 2 : 4 })
                }
                className="mt-1 h-9 w-full rounded-md border border-zinc-300 bg-white px-2.5 text-xs text-zinc-900"
              >
                <option value={2}>2 spaces</option>
                <option value={4}>4 spaces</option>
              </select>
            </label>
          </div>

          <div className="flex flex-wrap gap-4 pt-1 text-xs text-zinc-700">
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={editorPrefs.wordWrap}
                onChange={(e) => updateEditorPrefs({ wordWrap: e.target.checked })}
                className="h-3.5 w-3.5 accent-blue-700"
              />
              <span>Word wrap</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={editorPrefs.autoSave}
                onChange={(e) => updateEditorPrefs({ autoSave: e.target.checked })}
                className="h-3.5 w-3.5 accent-blue-700"
              />
              <span>Auto-save drafts</span>
            </label>
          </div>
        </Card>
      </div>

      {/* Complete Platform Language Matrix */}
      <Card className="p-6 space-y-4">
        <div className="flex items-start gap-3">
          <Globe2 className="mt-0.5 h-4 w-4 text-indigo-700 shrink-0" />
          <div>
            <h2 className="text-sm font-semibold text-zinc-950">{t("settings.language")}</h2>
            <p className="mt-1 text-xs text-zinc-500">{t("settings.languageDesc")}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-5" data-no-translate>
          {SUPPORTED_LANGUAGES.map((opt) => {
            const active = lang === opt.code;
            return (
              <button
                key={opt.code}
                type="button"
                onClick={() => setLanguage(opt.code)}
                aria-pressed={active}
                className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left transition ${
                  active
                    ? "border-blue-600 bg-blue-50 text-blue-950 ring-2 ring-blue-600/20"
                    : "border-zinc-200 bg-white text-zinc-800 hover:border-zinc-400"
                }`}
              >
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold">{opt.nativeName}</div>
                  <div className="font-mono text-[10px] text-zinc-500">{opt.scriptTag}</div>
                </div>
                {active && <Check className="h-4 w-4 shrink-0 text-blue-700" />}
              </button>
            );
          })}
        </div>
      </Card>

      {/* Account Connections & Security */}
      {isLoading ? (
        <Card className="p-6 text-xs text-zinc-500">Loading connected identities…</Card>
      ) : !user ? (
        <Card className="p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Lock className="mt-0.5 h-4 w-4 text-zinc-500" />
            <div>
              <h2 className="text-sm font-semibold text-zinc-950">
                Sign in to manage Email, GitHub, Wallet &amp; Password
              </h2>
              <p className="mt-1 text-xs text-zinc-500">
                Theme, language, and editor settings work immediately for guests too. Sign in to
                configure your account connections.
              </p>
            </div>
          </div>
          <Link
            href="/auth?next=/settings"
            className="inline-flex rounded-md bg-slate-900 px-4 py-2 text-xs font-medium text-white"
          >
            Sign In / Create Account
          </Link>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Profile Visibility */}
          <Card className="p-6 space-y-4 lg:col-span-2">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-2.5">
                {user.isPrivate ? (
                  <EyeOff className="mt-0.5 h-4 w-4 text-zinc-900 shrink-0" />
                ) : (
                  <Eye className="mt-0.5 h-4 w-4 text-blue-700 shrink-0" />
                )}
                <div>
                  <h2 className="text-sm font-semibold text-zinc-950">
                    {t("settings.privacySection")}
                  </h2>
                  <p className="mt-1 max-w-xl text-xs text-zinc-500">
                    {user.isPrivate
                      ? "Your profile is private. Only you can open your portfolio, badges, followers and reactions, and you are hidden from developer search. Nobody new can follow you."
                      : "Your profile is public. Anyone can open your portfolio, follow you, react, and see your followers and following lists."}
                  </p>
                </div>
              </div>
              <div
                role="radiogroup"
                aria-label={t("settings.privacySection")}
                className="inline-flex shrink-0 rounded-lg border border-zinc-200 bg-zinc-50 p-1 text-xs font-medium"
              >
                {[
                  { value: false, label: "Public", Icon: Eye },
                  { value: true, label: "Private", Icon: Lock },
                ].map(({ value, label, Icon }) => {
                  const active = Boolean(user.isPrivate) === value;
                  return (
                    <button
                      key={label}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      disabled={privacySaving}
                      onClick={() => {
                        if (active) return;
                        void submitAccountAction(
                          { action: "update_privacy", isPrivate: value },
                          setPrivacyMsg,
                          setPrivacySaving,
                          value ? "Your profile is now private." : "Your profile is now public."
                        );
                      }}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3.5 py-1.5 transition disabled:cursor-wait ${
                        active
                          ? "bg-slate-900 text-white shadow-sm"
                          : "text-zinc-600 hover:text-zinc-950"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
            {privacyMsg && (
              <p
                role="status"
                className={`text-xs font-medium ${privacyMsg.ok ? "text-emerald-700" : "text-red-700"}`}
              >
                {privacyMsg.text}
              </p>
            )}
          </Card>

          {/* Email Connection */}
          <Card className="p-6 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 text-blue-700 shrink-0" />
                <div>
                  <h2 className="text-sm font-semibold text-zinc-950">{t("settings.emailSection")}</h2>
                  <p className="mt-0.5 font-mono text-[11px] text-zinc-500">
                    {user.email ? user.email : "No primary email linked yet"}
                  </p>
                </div>
              </div>
              <span
                className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                  user.email
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-zinc-200 bg-zinc-50 text-zinc-500"
                }`}
              >
                {user.email ? "Connected" : "Not set"}
              </span>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void submitAccountAction(
                  { action: "update_email", email: emailInput },
                  setEmailMsg,
                  setEmailSaving,
                  "Email updated cleanly."
                );
              }}
              className="flex flex-wrap gap-2 text-xs"
            >
              <Input
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="you@domain.com"
                className="h-9 flex-1 text-xs"
              />
              <Button type="submit" size="sm" disabled={emailSaving}>
                {emailSaving ? "Saving…" : "Update Email"}
              </Button>
            </form>
            {emailMsg && (
              <p className={`text-xs font-medium ${emailMsg.ok ? "text-emerald-700" : "text-red-700"}`}>
                {emailMsg.text}
              </p>
            )}
          </Card>

          {/* GitHub Connection */}
          <Card className="p-6 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2.5">
                <Github className="mt-0.5 h-4 w-4 text-zinc-900 shrink-0" />
                <div>
                  <h2 className="text-sm font-semibold text-zinc-950">{t("settings.githubSection")}</h2>
                  <p className="mt-0.5 font-mono text-[11px] text-zinc-500 truncate max-w-[260px]">
                    {user.githubUrl || "Not linked"}
                  </p>
                </div>
              </div>
              <span
                className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                  user.githubUrl
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-zinc-200 bg-zinc-50 text-zinc-500"
                }`}
              >
                {user.githubUrl ? "Linked" : "Not linked"}
              </span>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void submitAccountAction(
                  { action: "update_github", github: githubInput },
                  setGithubMsg,
                  setGithubSaving,
                  githubInput.trim() ? "GitHub account updated." : "GitHub disconnected."
                );
              }}
              className="flex flex-wrap gap-2 text-xs"
            >
              <Input
                value={githubInput}
                onChange={(e) => setGithubInput(e.target.value)}
                placeholder="@github-handle or https://github.com/handle"
                className="h-9 flex-1 text-xs"
              />
              <Button type="submit" size="sm" disabled={githubSaving}>
                {githubSaving ? "Saving…" : "Save GitHub"}
              </Button>
              {user.githubUrl && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={githubSaving}
                  onClick={() => {
                    setGithubInput("");
                    void submitAccountAction(
                      { action: "update_github", github: "" },
                      setGithubMsg,
                      setGithubSaving,
                      "GitHub account disconnected."
                    );
                  }}
                >
                  <Unlink className="h-3.5 w-3.5" />
                </Button>
              )}
            </form>
            {githubMsg && (
              <p className={`text-xs font-medium ${githubMsg.ok ? "text-emerald-700" : "text-red-700"}`}>
                {githubMsg.text}
              </p>
            )}
          </Card>

          {/* Connected Wallet */}
          <Card className="p-6 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2.5">
                <Wallet className="mt-0.5 h-4 w-4 text-blue-700 shrink-0" />
                <div>
                  <h2 className="text-sm font-semibold text-zinc-950">{t("settings.walletSection")}</h2>
                  <p className="mt-0.5 font-mono text-[11px] text-zinc-500 break-all">
                    {user.walletAddress ? user.walletAddress : "No EVM wallet connected"}
                  </p>
                </div>
              </div>
              <span
                className={`rounded-full border px-2 py-0.5 text-[10px] font-medium shrink-0 ${
                  user.walletAddress
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-zinc-200 bg-zinc-50 text-zinc-500"
                }`}
              >
                {user.walletAddress ? "Connected" : "Unlinked"}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                disabled={walletSaving}
                onClick={() => void handleConnectBrowserWallet()}
              >
                <Wallet className="h-3.5 w-3.5" />
                {user.walletAddress ? "Switch MetaMask / Browser Wallet" : "Connect MetaMask / Browser Wallet"}
              </Button>
              {user.walletAddress && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={walletSaving}
                  onClick={() =>
                    void submitAccountAction(
                      { action: "unlink_wallet" },
                      setWalletMsg,
                      setWalletSaving,
                      "Wallet disconnected."
                    )
                  }
                >
                  <Unlink className="h-3.5 w-3.5" />
                  Disconnect
                </Button>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void submitAccountAction(
                  { action: "link_wallet", address: manualWallet.trim() },
                  setWalletMsg,
                  setWalletSaving,
                  "Wallet address linked."
                );
              }}
              className="flex flex-wrap gap-2 pt-1 text-xs"
            >
              <Input
                value={manualWallet}
                onChange={(e) => setManualWallet(e.target.value)}
                placeholder="Or paste checksum EVM address (0x...)"
                className="h-9 flex-1 font-mono text-xs"
              />
              <Button type="submit" variant="outline" size="sm" disabled={walletSaving}>
                Link Address
              </Button>
            </form>
            {walletMsg && (
              <p className={`text-xs font-medium ${walletMsg.ok ? "text-emerald-700" : "text-red-700"}`}>
                {walletMsg.text}
              </p>
            )}
          </Card>

          {/* Password & Security */}
          <Card className="p-6 space-y-4">
            <div className="flex items-start gap-2.5">
              <KeyRound className="mt-0.5 h-4 w-4 text-amber-600 shrink-0" />
              <div>
                <h2 className="text-sm font-semibold text-zinc-950">{t("settings.passwordSection")}</h2>
                <p className="mt-0.5 text-xs text-zinc-500">
                  Update your password or set a password if your account started via wallet or OTP.
                </p>
              </div>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const ok = await submitAccountAction(
                  {
                    action: "change_password",
                    currentPassword: currentPassword || undefined,
                    newPassword,
                  },
                  setPasswordMsg,
                  setPasswordSaving,
                  "Password updated."
                );
                if (ok) {
                  setCurrentPassword("");
                  setNewPassword("");
                }
              }}
              className="space-y-2.5 text-xs"
            >
              <PasswordInput
                surface="auto"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Current password (if already set)"
                inputClassName="h-9 w-full rounded-md border border-zinc-300 bg-white px-3 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-slate-900 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              />
              <div className="flex flex-wrap gap-2">
                <PasswordInput
                  surface="auto"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="New password (min 8 chars)"
                  className="flex-1"
                  inputClassName="h-9 w-full rounded-md border border-zinc-300 bg-white px-3 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-slate-900 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
                <Button type="submit" size="sm" disabled={passwordSaving}>
                  {passwordSaving ? "Updating…" : "Update Password"}
                </Button>
              </div>
            </form>
            {passwordMsg && (
              <p className={`text-xs font-medium ${passwordMsg.ok ? "text-emerald-700" : "text-red-700"}`}>
                {passwordMsg.text}
              </p>
            )}
          </Card>
        </div>
      )}

      {user && (
        <Card className="flex flex-wrap items-center justify-between gap-3 p-5">
          <div>
            <h2 className="text-sm font-semibold text-zinc-950">Sign out</h2>
            <p className="mt-0.5 text-xs text-zinc-500">
              Signed in as <span className="font-medium text-zinc-700">@{user.username}</span>. You
              stay signed in on this device until you sign out.
            </p>
          </div>
          <button
            type="button"
            onClick={signOut}
            disabled={signingOut}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 transition hover:border-red-300 hover:bg-red-100 disabled:opacity-60"
          >
            <LogOut className="h-3.5 w-3.5" />
            {signingOut ? "Signing out…" : "Sign out"}
          </button>
        </Card>
      )}
    </div>
  );
}
