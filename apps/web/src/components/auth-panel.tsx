"use client";

import React, { useEffect, useState } from "react";
import Link from "@/i18n/link";
import { useRouter, useSearchParams } from "@/i18n/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  Github,
  KeyRound,
  Loader2,
  Mail,
  Smartphone,
  UserRound,
  Wallet,
} from "lucide-react";
import { PasswordInput } from "@/components/password-input";
import { WalletCreateFlow } from "@/components/wallet-create-flow";
import { useI18n } from "@/i18n/client";
import type { MessageKey } from "@/i18n/types";
import {
  getInjectedProvider,
  shortAddress,
  signInWithInjectedWallet,
  signInWithMnemonic,
  WalletError,
} from "@/lib/wallet-client";
import { decryptVault, listVaults, type WalletVault } from "@/lib/wallet-vault";

interface Methods {
  password: boolean;
  wallet: boolean;
  google: boolean;
  github: boolean;
  emailCode: boolean;
  phone: boolean;
  devCodes: boolean;
  mode: "supabase" | "local";
}

type Tab = "password" | "email-code" | "phone";
type View = "methods" | "create-wallet" | "saved-wallet" | "forgot-password" | "reset-password";

const FIELD =
  "cz-focus w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-cyan-400/60";
const METHOD_BTN =
  "cz-focus flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-white/12 bg-white/[0.04] px-4 py-3 text-sm font-medium text-white transition hover:border-white/30 hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-50";

const CALLBACK_ERRORS: Record<string, MessageKey> = {
  provider_unavailable: "auth.error.providerUnavailable",
  unknown_provider: "auth.error.unknownProvider",
  oauth_start_failed: "auth.error.oauthStartFailed",
  access_denied: "auth.error.accessDenied",
  callback_failed: "auth.error.callbackFailed",
  link_expired: "auth.error.linkExpired",
  profile_failed: "auth.error.profileFailed",
};

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7Z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.3a12 12 0 0 0 0 10.8l4-3.1Z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8L20 3.1A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9Z" />
    </svg>
  );
}

export function AuthPanel() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { t, rich } = useI18n();

  const rawNext = searchParams.get("next") ?? "";
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/dashboard";
  const rawView = searchParams.get("view");
  const initialView: View = rawView === "reset-password" ? "reset-password" : "methods";
  const [mode, setMode] = useState<"login" | "register">(
    searchParams.get("mode") === "register" ? "register" : "login"
  );
  const [view, setView] = useState<View>(initialView);
  const [tab, setTab] = useState<Tab>("password");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(() => {
    const callbackError = CALLBACK_ERRORS[searchParams.get("error") ?? ""];
    return callbackError ? t(callbackError) : null;
  });
  const [notice, setNotice] = useState<string | null>(null);

  // password & confirm
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  // forgot / reset password
  const [resetEmail, setResetEmail] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [resetDevCode, setResetDevCode] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);
  const [resetCodeRequired, setResetCodeRequired] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  // one-time code
  const [identifier, setIdentifier] = useState("");
  const [code, setCode] = useState("");
  const [codeSentTo, setCodeSentTo] = useState<string | null>(null);
  const [devCode, setDevCode] = useState<string | null>(null);
  // saved wallet
  const [vaults, setVaults] = useState<WalletVault[]>([]);
  const [vaultPassword, setVaultPassword] = useState("");
  const [hasInjected, setHasInjected] = useState(false);

  // Have the destination ready before the form is submitted.
  useEffect(() => {
    router.prefetch(next);
  }, [router, next]);

  useEffect(() => {
    setVaults(listVaults());
    setHasInjected(Boolean(getInjectedProvider()));
  }, []);

  const { data } = useQuery<{ methods: Methods }>({
    queryKey: ["auth-providers"],
    queryFn: async () => (await fetch("/api/v1/auth/providers")).json(),
    staleTime: 60_000,
  });
  const methods = data?.methods;

  async function completeSignIn() {
    // Move on at once; the account details load while the next page is already showing.
    void queryClient.invalidateQueries({ queryKey: ["auth-me"] });
    router.push(next);
    router.refresh();
  }

  async function run(label: string, fn: () => Promise<void>) {
    setError(null);
    setBusy(label);
    try {
      await fn();
    } catch (e) {
      setError(
        e instanceof WalletError || e instanceof Error ? e.message : t("common.state.error")
      );
    } finally {
      setBusy(null);
    }
  }

  async function postJson(url: string, body: unknown) {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      const fields = json?.error?.details?.fieldErrors as Record<string, string[]> | undefined;
      const firstField = fields ? Object.values(fields).flat()[0] : undefined;
      throw new Error(firstField ?? json?.error?.message ?? t("auth.error.requestFailed"));
    }
    return json;
  }

  const submitPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === "register" && password !== confirmPassword) {
      setError(t("auth.error.passwordsMismatch"));
      return;
    }
    void run("password", async () => {
      await postJson(
        mode === "login" ? "/api/v1/auth/login" : "/api/v1/auth/register",
        mode === "login" ? { email, password } : { email, username, displayName, password }
      );
      await completeSignIn();
    });
  };

  const requestPasswordReset = (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    void run("forgot-password", async () => {
      const json = (await postJson("/api/v1/auth/password/forgot", {
        email: resetEmail,
        next,
      })) as { mode?: string; devCode?: string };
      if (json.mode === "local") {
        setResetCodeRequired(true);
        setResetDevCode(json.devCode ?? null);
        setView("reset-password");
        setNotice(
          json.devCode
            ? t("auth.reset.devNotice")
            : t("auth.reset.codeNotice")
        );
      } else {
        setResetSent(true);
        setNotice(t("auth.forgot.sentNotice", { email: resetEmail.trim() }));
      }
    });
  };

  const submitPasswordReset = (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    if (newPassword.length < 8) {
      setError(t("auth.error.newPasswordLength"));
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setError(t("auth.error.passwordsMismatch"));
      return;
    }
    void run("reset-password", async () => {
      await postJson("/api/v1/auth/password/reset", {
        password: newPassword,
        ...(resetCodeRequired ? { email: resetEmail, code: resetCode } : {}),
      });
      setNewPassword("");
      setConfirmNewPassword("");
      setResetCode("");
      setResetDevCode(null);
      await completeSignIn();
    });
  };

  const channel = tab === "phone" ? "phone" : "email";
  const sendCode = (e: React.FormEvent) => {
    e.preventDefault();
    void run("code", async () => {
      const json = await postJson("/api/v1/auth/otp/start", { channel, identifier, next });
      setCodeSentTo(identifier);
      setDevCode(json?.devCode ?? null);
      setCode("");
    });
  };
  const verifyCode = (e: React.FormEvent) => {
    e.preventDefault();
    void run("code", async () => {
      await postJson("/api/v1/auth/otp/verify", { channel, identifier: codeSentTo, code });
      await completeSignIn();
    });
  };

  const connectWallet = () =>
    run("wallet", async () => {
      await signInWithInjectedWallet();
      await completeSignIn();
    });

  const unlockSavedWallet = (vault: WalletVault) => (e: React.FormEvent) => {
    e.preventDefault();
    void run("saved-wallet", async () => {
      const mnemonic = await decryptVault(vault, vaultPassword);
      await signInWithMnemonic(mnemonic);
      setVaultPassword("");
      await completeSignIn();
    });
  };

  function switchTab(nextTab: Tab) {
    setTab(nextTab);
    setError(null);
    setCodeSentTo(null);
    setDevCode(null);
    setIdentifier("");
    setCode("");
  }

  const tabs: Array<{ id: Tab; label: string; icon: typeof Mail; show: boolean }> = [
    { id: "password", label: t("auth.field.password"), icon: KeyRound, show: true },
    { id: "email-code", label: t("auth.tab.emailCode"), icon: Mail, show: Boolean(methods?.emailCode) },
    { id: "phone", label: t("auth.tab.phone"), icon: Smartphone, show: Boolean(methods?.phone) },
  ];

  return (
    <div className="cz-card p-6 sm:p-8">
      {view === "create-wallet" ? (
        <WalletCreateFlow onDone={completeSignIn} onCancel={() => setView("methods")} />
      ) : view === "saved-wallet" ? (
        <div>
          <button
            type="button"
            onClick={() => {
              setView("methods");
              setError(null);
            }}
            className="cz-focus cursor-pointer rounded text-xs text-zinc-400 hover:text-white"
          >
            {t("auth.nav.backToOptions")}
          </button>
          <h2 className="mt-4 text-xl font-semibold text-white">{t("auth.saved.title")}</h2>
          <p className="mt-2 text-sm text-zinc-400">
            {t("auth.saved.body")}
          </p>
          {vaults.map((v) => (
            <form key={v.address} onSubmit={unlockSavedWallet(v)} className="mt-5 space-y-3">
              <p className="font-mono text-xs text-zinc-300">{shortAddress(v.address)}</p>
              <PasswordInput
                autoComplete="current-password"
                required
                value={vaultPassword}
                onChange={(e) => setVaultPassword(e.target.value)}
                placeholder={t("auth.wallet.password")}
                aria-label={t("auth.wallet.password")}
                inputClassName={FIELD}
              />
              <button type="submit" disabled={busy !== null} className="cz-btn cz-btn-primary w-full disabled:opacity-60">
                {busy === "saved-wallet" && <Loader2 className="h-4 w-4 animate-spin" />}
                {t("auth.saved.submit")}
              </button>
            </form>
          ))}
        </div>
      ) : view === "forgot-password" ? (
        <div>
          <button
            type="button"
            onClick={() => {
              setView("methods");
              setError(null);
              setNotice(null);
              setResetSent(false);
            }}
            className="cz-focus cursor-pointer rounded text-xs text-zinc-400 hover:text-white"
          >
            {t("auth.nav.backToSignIn")}
          </button>
          <h2 className="mt-4 text-xl font-semibold text-white">{t("auth.forgot.title")}</h2>
          <p className="mt-2 text-sm text-zinc-400">
            {t("auth.forgot.body")}
          </p>

          {resetSent ? (
            <div className="mt-5 space-y-4">
              <div className="rounded-xl border border-emerald-400/30 bg-emerald-400/10 p-4 text-xs leading-relaxed text-emerald-100">
                <div className="flex items-center gap-2 font-semibold">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  {t("auth.forgot.requested")}
                </div>
                <p className="mt-1.5">{notice}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setResetSent(false);
                  setNotice(null);
                }}
                className="cz-btn cz-btn-ghost w-full text-xs"
              >
                {t("auth.forgot.differentEmail")}
              </button>
            </div>
          ) : (
            <form onSubmit={requestPasswordReset} className="mt-5 space-y-3.5">
              <label className="block text-xs font-medium text-zinc-300">
                {t("auth.field.accountEmail")}
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder={t("auth.field.emailPlaceholder")}
                  className={`${FIELD} mt-1.5`}
                />
              </label>
              <button
                type="submit"
                disabled={busy !== null}
                className="cz-btn cz-btn-primary w-full disabled:opacity-60"
              >
                {busy === "forgot-password" && <Loader2 className="h-4 w-4 animate-spin" />}
                {t("auth.forgot.submit")}
              </button>
            </form>
          )}
        </div>
      ) : view === "reset-password" ? (
        <div>
          <button
            type="button"
            onClick={() => {
              setView("methods");
              setError(null);
              setNotice(null);
              setResetCodeRequired(false);
            }}
            className="cz-focus cursor-pointer rounded text-xs text-zinc-400 hover:text-white"
          >
            {t("auth.nav.backToSignIn")}
          </button>
          <h2 className="mt-4 text-xl font-semibold text-white">{t("auth.reset.title")}</h2>
          <p className="mt-2 text-sm text-zinc-400">
            {t("auth.reset.body")}
          </p>

          {notice && (
            <p className="mt-4 rounded-xl border border-cyan-400/30 bg-cyan-400/10 px-3.5 py-2.5 text-xs text-cyan-100">
              {notice}
            </p>
          )}
          {resetDevCode && (
            <p className="mt-3 rounded-xl border border-amber-400/30 bg-amber-400/10 px-3.5 py-2.5 text-xs text-amber-100">
              {rich(
                "auth.reset.devCode",
                { code: (c) => <span className="font-mono text-sm font-semibold">{c}</span> },
                { code: resetDevCode }
              )}
            </p>
          )}

          <form onSubmit={submitPasswordReset} className="mt-5 space-y-3.5">
            {resetCodeRequired && (
              <label className="block text-xs font-medium text-zinc-300">
                {t("auth.field.recoveryCode")}
                <input
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  required
                  pattern="\d{6}"
                  maxLength={6}
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value.replace(/\D/g, ""))}
                  placeholder="000000"
                  className={`${FIELD} mt-1.5 text-center font-mono text-base tracking-[0.4em]`}
                />
              </label>
            )}
            <label className="block text-xs font-medium text-zinc-300">
              {t("auth.field.newPassword")}
              <PasswordInput
                required
                minLength={8}
                maxLength={128}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={t("auth.field.passwordMin")}
                inputClassName={FIELD}
                className="mt-1.5"
              />
            </label>
            <label className="block text-xs font-medium text-zinc-300">
              {t("auth.field.confirmNewPassword")}
              <PasswordInput
                required
                minLength={8}
                maxLength={128}
                autoComplete="new-password"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                placeholder={t("auth.field.confirmNewPlaceholder")}
                inputClassName={FIELD}
                className="mt-1.5"
              />
            </label>
            <button
              type="submit"
              disabled={busy !== null}
              className="cz-btn cz-btn-primary w-full disabled:opacity-60"
            >
              {busy === "reset-password" && <Loader2 className="h-4 w-4 animate-spin" />}
              {t("auth.reset.submit")}
            </button>
          </form>
        </div>
      ) : (
        <>
          <h2 className="text-2xl font-semibold tracking-tight text-white">
            {mode === "login" ? t("auth.methods.titleLogin") : t("auth.methods.titleRegister")}
          </h2>
          <p className="mt-1.5 text-sm text-zinc-400">
            {mode === "login"
              ? t("auth.methods.subtitleLogin")
              : t("auth.methods.subtitleRegister")}
          </p>

          <div role="tablist" aria-label={t("auth.methods.modeLabel")} className="mt-5 grid grid-cols-2 rounded-xl border border-white/10 bg-white/[0.03] p-1 text-sm font-medium">
            {(["login", "register"] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                onClick={() => {
                  setMode(m);
                  setError(null);
                }}
                className={`cz-focus cursor-pointer rounded-lg py-2 transition ${
                  mode === m ? "bg-white text-zinc-950" : "text-zinc-400 hover:text-white"
                }`}
              >
                {m === "login" ? t("common.action.signIn") : t("auth.methods.register")}
              </button>
            ))}
          </div>

          <div className="mt-5 space-y-2.5">
            <button type="button" onClick={connectWallet} disabled={busy !== null} className={METHOD_BTN}>
              {busy === "wallet" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wallet className="h-4 w-4 text-cyan-300" />}
              {hasInjected ? t("auth.methods.wallet") : t("auth.methods.connectWallet")}
            </button>
            {vaults.length > 0 && (
              <button type="button" onClick={() => setView("saved-wallet")} disabled={busy !== null} className={METHOD_BTN}>
                <KeyRound className="h-4 w-4 text-violet-300" />
                {t("auth.methods.savedWallet")}
              </button>
            )}
            {methods?.google && (
              <a href={`/api/v1/auth/oauth/google?next=${encodeURIComponent(next)}`} className={METHOD_BTN}>
                <GoogleIcon />
                {t("auth.methods.google")}
              </a>
            )}
            {methods?.github && (
              <a href={`/api/v1/auth/oauth/github?next=${encodeURIComponent(next)}`} className={METHOD_BTN}>
                <Github className="h-4 w-4" />
                {t("auth.methods.github")}
              </a>
            )}
            <p className="pt-1 text-center text-xs text-zinc-500">
              {rich("auth.methods.noWallet", {
                action: (c) => (
                  <button
                    type="button"
                    onClick={() => {
                      setView("create-wallet");
                      setError(null);
                    }}
                    className="cz-focus cursor-pointer rounded font-medium text-cyan-300 underline-offset-2 hover:underline"
                  >
                    {c}
                  </button>
                ),
              })}
            </p>
          </div>

          <div className="my-6 flex items-center gap-3 text-[11px] uppercase tracking-widest text-zinc-600">
            <span className="h-px flex-1 bg-white/10" />
            {t("auth.methods.or")}
            <span className="h-px flex-1 bg-white/10" />
          </div>

          {tabs.filter((item) => item.show).length > 1 && (
            <div role="tablist" aria-label={t("auth.methods.tabsLabel")} className="mb-4 flex gap-1.5">
              {tabs
                .filter((item) => item.show)
                .map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={tab === item.id}
                    onClick={() => switchTab(item.id)}
                    className={`cz-focus inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-xs font-medium transition ${
                      tab === item.id
                        ? "border-cyan-400/50 bg-cyan-400/10 text-white"
                        : "border-white/10 text-zinc-400 hover:text-white"
                    }`}
                  >
                    <item.icon className="h-3.5 w-3.5" />
                    {item.label}
                  </button>
                ))}
            </div>
          )}

          {tab === "password" && (
            <form onSubmit={submitPassword} className="space-y-3.5">
              <label className="block text-xs font-medium text-zinc-300">
                {t("auth.field.email")}
                <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t("auth.field.emailPlaceholder")} className={`${FIELD} mt-1.5`} />
              </label>
              {mode === "register" && (
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <label className="block text-xs font-medium text-zinc-300">
                    {t("auth.field.username")}
                    <input required pattern="[a-zA-Z0-9_\-]{3,32}" title={t("auth.field.usernameHint")} autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} placeholder={t("auth.field.usernamePlaceholder")} className={`${FIELD} mt-1.5`} />
                  </label>
                  <label className="block text-xs font-medium text-zinc-300">
                    {t("auth.field.displayName")}
                    <input required minLength={2} maxLength={60} autoComplete="name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder={t("auth.field.displayNamePlaceholder")} className={`${FIELD} mt-1.5`} />
                  </label>
                </div>
              )}
              <div className="block text-xs font-medium text-zinc-300">
                <div className="flex items-center justify-between">
                  <label htmlFor="auth-password-input">{t("auth.field.password")}</label>
                  {mode === "login" && (
                    <button
                      type="button"
                      onClick={() => {
                        setResetEmail(email);
                        setError(null);
                        setNotice(null);
                        setResetSent(false);
                        setView("forgot-password");
                      }}
                      className="cz-focus cursor-pointer rounded text-[11px] font-medium text-cyan-300 hover:underline"
                    >
                      {t("auth.methods.forgot")}
                    </button>
                  )}
                </div>
                <PasswordInput
                  id="auth-password-input"
                  required
                  minLength={mode === "register" ? 8 : 1}
                  maxLength={128}
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === "register" ? t("auth.field.passwordMin") : t("auth.field.passwordEnter")}
                  inputClassName={FIELD}
                  className="mt-1.5"
                />
              </div>
              {mode === "register" && (
                <>
                  <label className="block text-xs font-medium text-zinc-300">
                    {t("auth.field.confirmPassword")}
                    <PasswordInput
                      required
                      minLength={8}
                      maxLength={128}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder={t("auth.field.confirmPlaceholder")}
                      inputClassName={FIELD}
                      className="mt-1.5"
                    />
                  </label>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-zinc-400">
                    <span className={password.length >= 8 ? "text-emerald-300" : ""}>
                      • {t("auth.hint.length")}
                    </span>
                    <span className={/\d/.test(password) || /[^A-Za-z0-9]/.test(password) ? "text-emerald-300" : ""}>
                      • {t("auth.hint.symbol")}
                    </span>
                    {confirmPassword.length > 0 && (
                      <span className={password === confirmPassword ? "text-emerald-300" : "text-rose-300"}>
                        • {password === confirmPassword ? t("auth.hint.match") : t("auth.hint.mismatch")}
                      </span>
                    )}
                  </div>
                </>
              )}
              <button type="submit" disabled={busy !== null} className="cz-btn cz-btn-primary w-full disabled:opacity-60">
                {busy === "password" && <Loader2 className="h-4 w-4 animate-spin" />}
                {mode === "login" ? t("common.action.signIn") : t("common.action.createAccount")}
              </button>
            </form>
          )}

          {tab !== "password" &&
            (codeSentTo ? (
              <form onSubmit={verifyCode} className="space-y-3.5">
                <p className="text-sm text-zinc-400">
                  {rich(
                    "auth.code.prompt",
                    { target: (c) => <span className="break-all text-white">{c}</span> },
                    { target: codeSentTo }
                  )}
                </p>
                {devCode && (
                  <p className="rounded-xl border border-amber-400/30 bg-amber-400/10 px-3.5 py-2.5 text-xs text-amber-100">
                    {rich(
                      "auth.code.dev",
                      { code: (c) => <span className="font-mono text-sm font-semibold">{c}</span> },
                      { code: devCode }
                    )}
                  </p>
                )}
                <input inputMode="numeric" autoComplete="one-time-code" required pattern="\d{6}" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} placeholder="000000" aria-label={t("auth.code.label")} className={`${FIELD} text-center font-mono text-lg tracking-[0.5em]`} />
                <button type="submit" disabled={busy !== null || code.length !== 6} className="cz-btn cz-btn-primary w-full disabled:opacity-60">
                  {busy === "code" && <Loader2 className="h-4 w-4 animate-spin" />}
                  {t("auth.code.verify")}
                </button>
                <button type="button" onClick={() => setCodeSentTo(null)} className="cz-focus w-full cursor-pointer rounded text-xs text-zinc-400 hover:text-white">
                  {tab === "phone" ? t("auth.code.differentNumber") : t("auth.code.differentEmail")}
                </button>
              </form>
            ) : (
              <form onSubmit={sendCode} className="space-y-3.5">
                <label className="block text-xs font-medium text-zinc-300">
                  {tab === "phone" ? t("auth.field.mobile") : t("auth.field.email")}
                  <input
                    type={tab === "phone" ? "tel" : "email"}
                    required
                    autoComplete={tab === "phone" ? "tel" : "email"}
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder={tab === "phone" ? "+14155552671" : t("auth.field.emailPlaceholder")}
                    className={`${FIELD} mt-1.5`}
                  />
                </label>
                <p className="text-xs text-zinc-500">
                  {tab === "phone" ? t("auth.code.helpPhone") : t("auth.code.helpEmail")}
                </p>
                <button type="submit" disabled={busy !== null} className="cz-btn cz-btn-primary w-full disabled:opacity-60">
                  {busy === "code" && <Loader2 className="h-4 w-4 animate-spin" />}
                  {t("auth.code.send")}
                </button>
              </form>
            ))}
        </>
      )}

      {error && view !== "create-wallet" && (
        <p role="alert" className="mt-4 rounded-xl border border-rose-400/30 bg-rose-400/10 px-3.5 py-2.5 text-xs text-rose-200">
          {error}
        </p>
      )}

      {view === "methods" && (
        <div className="mt-6 border-t border-white/10 pt-5 text-center">
          <Link href="/challenges" className="cz-focus inline-flex items-center gap-2 rounded text-sm font-medium text-zinc-300 hover:text-white">
            <UserRound className="h-4 w-4" />
            {t("auth.guest.cta")}
          </Link>
          <p className="mt-1.5 text-xs text-zinc-500">
            {t("auth.guest.note")}
          </p>
        </div>
      )}
    </div>
  );
}
