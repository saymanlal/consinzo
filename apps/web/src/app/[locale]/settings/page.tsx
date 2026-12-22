"use client";

import React, { useEffect, useState } from "react";
import Link from "@/i18n/link";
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
import { useSwitchLocale } from "@/components/language-switcher";
import { useI18n } from "@/i18n/client";
import { PasswordInput } from "@/components/password-input";
import { ThemeSelector } from "@/components/theme-selector";
import { LOCALES } from "@/i18n/config";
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
  const { locale, t, rich } = useI18n();
  const switchLocale = useSwitchLocale();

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
      setMsg({ ok: false, text: json?.error?.message ?? t("auth.error.requestFailed") });
      return false;
    } catch {
      setMsg({ ok: false, text: t("settings.error.network") });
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
      setWalletMsg({ ok: true, text: t("settings.wallet.verified", { address: shortAddress(addr) }) });
      await queryClient.invalidateQueries({ queryKey: ["auth-me"] });
    } catch (err) {
      setWalletMsg({
        ok: false,
        text: err instanceof Error ? err.message : t("settings.wallet.connectFailed"),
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
            {t("settings.editProfile")}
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
                  <span className="text-[11px] font-medium text-emerald-700">{t("settings.editor.saved")}</span>
                )}
              </div>
              <p className="mt-1 text-xs text-zinc-500">
                {t("settings.editor.desc")}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <label className="block font-medium text-zinc-700">
              {t("settings.editor.fontSize")}
              <select
                value={editorPrefs.fontSize}
                onChange={(e) => updateEditorPrefs({ fontSize: Number(e.target.value) })}
                className="mt-1 h-9 w-full rounded-md border border-zinc-300 bg-white px-2.5 text-xs text-zinc-900"
              >
                {[12, 13, 14, 15, 16].map((sz) => (
                  <option key={sz} value={sz}>
                    {t("settings.editor.fontSizeOption", { size: sz })}
                  </option>
                ))}
              </select>
            </label>
            <label className="block font-medium text-zinc-700">
              {t("settings.editor.tabSize")}
              <select
                value={editorPrefs.tabSize}
                onChange={(e) =>
                  updateEditorPrefs({ tabSize: Number(e.target.value) === 2 ? 2 : 4 })
                }
                className="mt-1 h-9 w-full rounded-md border border-zinc-300 bg-white px-2.5 text-xs text-zinc-900"
              >
                <option value={2}>{t("settings.editor.spaces", { count: 2 })}</option>
                <option value={4}>{t("settings.editor.spaces", { count: 4 })}</option>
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
              <span>{t("settings.editor.wordWrap")}</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={editorPrefs.autoSave}
                onChange={(e) => updateEditorPrefs({ autoSave: e.target.checked })}
                className="h-3.5 w-3.5 accent-blue-700"
              />
              <span>{t("settings.editor.autoSave")}</span>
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

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-5">
          {LOCALES.map((opt) => {
            const active = locale === opt.code;
            return (
              <button
                key={opt.code}
                type="button"
                onClick={() => {
                  if (!active) switchLocale(opt.code);
                }}
                lang={opt.tag}
                aria-pressed={active}
                className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left transition ${
                  active
                    ? "border-blue-600 bg-blue-50 text-blue-950 ring-2 ring-blue-600/20"
                    : "border-zinc-200 bg-white text-zinc-800 hover:border-zinc-400"
                }`}
              >
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold">{opt.nativeName}</div>
                  <div className="font-mono text-[10px] uppercase text-zinc-500">{opt.code}</div>
                </div>
                {active && <Check className="h-4 w-4 shrink-0 text-blue-700" />}
              </button>
            );
          })}
        </div>
      </Card>

      {/* Account Connections & Security */}
      {isLoading ? (
        <Card className="p-6 text-xs text-zinc-500">{t("settings.account.loading")}</Card>
      ) : !user ? (
        <Card className="p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Lock className="mt-0.5 h-4 w-4 text-zinc-500" />
            <div>
              <h2 className="text-sm font-semibold text-zinc-950">
                {t("settings.account.signInTitle")}
              </h2>
              <p className="mt-1 text-xs text-zinc-500">
                {t("settings.account.signInBody")}
              </p>
            </div>
          </div>
          <Link
            href="/auth?next=/settings"
            className="inline-flex rounded-md bg-slate-900 px-4 py-2 text-xs font-medium text-white"
          >
            {t("settings.account.signInCta")}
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
                      ? t("settings.privacy.privateDesc")
                      : t("settings.privacy.publicDesc")}
                  </p>
                </div>
              </div>
              <div
                role="radiogroup"
                aria-label={t("settings.privacySection")}
                className="inline-flex shrink-0 rounded-lg border border-zinc-200 bg-zinc-50 p-1 text-xs font-medium"
              >
                {[
                  { value: false, label: t("settings.privacy.public"), Icon: Eye },
                  { value: true, label: t("settings.privacy.private"), Icon: Lock },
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
                          value ? t("settings.privacy.nowPrivate") : t("settings.privacy.nowPublic")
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
                    {user.email ? user.email : t("settings.email.none")}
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
                {user.email ? t("settings.status.connected") : t("settings.status.notSet")}
              </span>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void submitAccountAction(
                  { action: "update_email", email: emailInput },
                  setEmailMsg,
                  setEmailSaving,
                  t("settings.email.updated")
                );
              }}
              className="flex flex-wrap gap-2 text-xs"
            >
              <Input
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder={t("settings.email.placeholder")}
                className="h-9 flex-1 text-xs"
              />
              <Button type="submit" size="sm" disabled={emailSaving}>
                {emailSaving ? t("common.action.saving") : t("settings.email.update")}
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
                    {user.githubUrl || t("settings.status.notLinked")}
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
                {user.githubUrl ? t("settings.status.linked") : t("settings.status.notLinked")}
              </span>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void submitAccountAction(
                  { action: "update_github", github: githubInput },
                  setGithubMsg,
                  setGithubSaving,
                  githubInput.trim() ? t("settings.github.updated") : t("settings.github.disconnected")
                );
              }}
              className="flex flex-wrap gap-2 text-xs"
            >
              <Input
                value={githubInput}
                onChange={(e) => setGithubInput(e.target.value)}
                placeholder={t("settings.github.placeholder")}
                className="h-9 flex-1 text-xs"
              />
              <Button type="submit" size="sm" disabled={githubSaving}>
                {githubSaving ? t("common.action.saving") : t("settings.github.save")}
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
                      t("settings.github.accountDisconnected")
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
                    {user.walletAddress ? user.walletAddress : t("settings.wallet.none")}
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
                {user.walletAddress ? t("settings.status.connected") : t("settings.status.unlinked")}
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
                {user.walletAddress ? t("settings.wallet.switch") : t("settings.wallet.connect")}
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
                      t("settings.wallet.disconnected")
                    )
                  }
                >
                  <Unlink className="h-3.5 w-3.5" />
                  {t("settings.wallet.disconnect")}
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
                  t("settings.wallet.linked")
                );
              }}
              className="flex flex-wrap gap-2 pt-1 text-xs"
            >
              <Input
                value={manualWallet}
                onChange={(e) => setManualWallet(e.target.value)}
                placeholder={t("settings.wallet.placeholder")}
                className="h-9 flex-1 font-mono text-xs"
              />
              <Button type="submit" variant="outline" size="sm" disabled={walletSaving}>
                {t("settings.wallet.link")}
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
                  {t("settings.password.desc")}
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
                  t("settings.password.updated")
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
                placeholder={t("settings.password.currentPlaceholder")}
                inputClassName="h-9 w-full rounded-md border border-zinc-300 bg-white px-3 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-slate-900 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              />
              <div className="flex flex-wrap gap-2">
                <PasswordInput
                  surface="auto"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder={t("settings.password.newPlaceholder")}
                  className="flex-1"
                  inputClassName="h-9 w-full rounded-md border border-zinc-300 bg-white px-3 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-slate-900 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
                <Button type="submit" size="sm" disabled={passwordSaving}>
                  {passwordSaving ? t("settings.password.updating") : t("settings.password.update")}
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
            <h2 className="text-sm font-semibold text-zinc-950">{t("shell.nav.signOut")}</h2>
            <p className="mt-0.5 text-xs text-zinc-500">
              {rich(
                "settings.signOut.body",
                { user: (c) => <span className="font-medium text-zinc-700">{c}</span> },
                { username: user.username }
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={signOut}
            disabled={signingOut}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 transition hover:border-red-300 hover:bg-red-100 disabled:opacity-60"
          >
            <LogOut className="h-3.5 w-3.5" />
            {signingOut ? t("settings.signOut.busy") : t("shell.nav.signOut")}
          </button>
        </Card>
      )}
    </div>
  );
}
