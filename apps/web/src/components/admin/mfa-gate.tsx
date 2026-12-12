"use client";

import React, { useState } from "react";
import { KeyRound, ShieldCheck } from "lucide-react";
import { Badge, Button, Card, Input } from "@consinzo/ui";

interface MfaGateProps {
  username: string;
  roles: string[];
  mfaEnrolled: boolean;
  mfaVerified: boolean;
  onSuccess: () => void;
}

export function MfaGate({
  username,
  roles,
  mfaEnrolled,
  mfaVerified,
  onSuccess,
}: MfaGateProps) {
  const [secret, setSecret] = useState<string | null>(null);
  const [otpauthUri, setOtpauthUri] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const needsEnrollment = !mfaEnrolled || !mfaVerified;

  async function handleStartEnroll() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/admin/mfa/enroll", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Failed to initialize MFA enrollment.");
        return;
      }
      setSecret(data.secret);
      setOtpauthUri(data.otpauthUri);
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirmEnroll(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/admin/mfa/enroll", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Invalid verification code.");
        return;
      }
      setRecoveryCodes(data.recoveryCodes ?? []);
      setCode("");
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifySession(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/admin/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code.trim(), elevate: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Verification failed.");
        return;
      }
      onSuccess();
    } finally {
      setBusy(false);
    }
  }

  if (recoveryCodes) {
    return (
      <div className="mx-auto max-w-lg px-6 py-12">
        <Card className="space-y-4 border-emerald-500/30 p-6">
          <div className="flex items-center gap-2 text-emerald-400">
            <ShieldCheck className="h-5 w-5" />
            <h1 className="text-lg font-semibold text-white">MFA Enabled — Save Recovery Codes</h1>
          </div>
          <p className="text-xs text-zinc-400">
            Store these one-time recovery codes in a password manager. They will not be shown again.
          </p>
          <div className="grid grid-cols-2 gap-2 rounded-lg border border-zinc-800 bg-zinc-950 p-3 font-mono text-xs text-zinc-200">
            {recoveryCodes.map((rc) => (
              <div key={rc}>{rc}</div>
            ))}
          </div>
          <Button onClick={onSuccess} className="w-full">
            Continue to Admin Console
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg px-6 py-12">
      <Card className="space-y-5 p-6">
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-white">
              <KeyRound className="h-4 w-4 text-emerald-400" />
              {needsEnrollment ? "Mandatory Admin MFA Setup" : "Verify Admin MFA Session"}
            </span>
            <Badge tone="neutral">@{username}</Badge>
          </div>
          <p className="text-xs text-zinc-400">
            Roles: {roles.join(", ")}. Admin sessions expire after 2 hours and require TOTP MFA.
          </p>
        </div>

        {needsEnrollment ? (
          !secret ? (
            <Button onClick={handleStartEnroll} disabled={busy} className="w-full">
              {busy ? "Generating secret..." : "Generate Authenticator Secret"}
            </Button>
          ) : (
            <form onSubmit={handleConfirmEnroll} className="space-y-4">
              <div className="space-y-2 rounded-lg border border-zinc-800 bg-zinc-950 p-3 text-xs">
                <div className="font-medium text-zinc-200">1. Add to Authenticator App</div>
                <div className="break-all font-mono text-[11px] text-emerald-300">
                  Secret: {secret}
                </div>
                {otpauthUri && (
                  <div className="break-all font-mono text-[10px] text-zinc-500">
                    {otpauthUri}
                  </div>
                )}
              </div>
              <div className="space-y-1.5">
                <label className="text-xs text-zinc-300">2. Enter 6-digit code to confirm</label>
                <Input
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="123456"
                  maxLength={12}
                  required
                />
              </div>
              {error && <p className="text-xs text-red-400">{error}</p>}
              <Button type="submit" disabled={busy} className="w-full">
                {busy ? "Verifying..." : "Activate MFA & Enter Console"}
              </Button>
            </form>
          )
        ) : (
          <form onSubmit={handleVerifySession} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs text-zinc-300">
                Enter 6-digit TOTP code or recovery code
              </label>
              <Input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="123456 or ABCD-1234"
                maxLength={16}
                required
              />
            </div>
            {error && <p className="text-xs text-red-400">{error}</p>}
            <Button type="submit" disabled={busy} className="w-full">
              {busy ? "Verifying..." : "Start 2-Hour Admin Session"}
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
}
