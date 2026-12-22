"use client";

import React, { useState } from "react";
import Link from "@/i18n/link";
import { useRouter } from "@/i18n/navigation";
import { ShieldCheck } from "lucide-react";
import { Button, Card, Input } from "@consinzo/ui";
import { PasswordInput } from "@/components/password-input";

export default function OrganizerLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message ?? "Invalid organizer credentials.");
        return;
      }

      const check = await fetch("/api/v1/organizer/overview");
      if (check.status === 403 || check.status === 401) {
        setError(
          "Signed in, but this account does not have competition_organizer or platform_admin permissions."
        );
        return;
      }

      router.push("/organizer");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <Card className="p-6 space-y-5">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-blue-700">
            <ShieldCheck className="h-4 w-4" />
            Organizer Portal
          </div>
          <h1 className="mt-2 text-xl font-semibold text-zinc-950">Organizer Sign In</h1>
          <p className="mt-1 text-xs text-zinc-600">
            Restricted to verified competition organizers and platform administrators. Ordinary
            participant accounts cannot access organizer controls.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div>
            <label className="block font-medium text-zinc-700 mb-1">Organizer Email</label>
            <Input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="organizer@organization.org"
            />
          </div>
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="block font-medium text-zinc-700">Password</label>
              <Link href="/auth" className="text-[11px] font-medium text-blue-700 hover:underline">
                Forgot password?
              </Link>
            </div>
            <PasswordInput
              surface="auto"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              inputClassName="flex h-9 w-full rounded-md border border-zinc-300 bg-white px-3 py-1 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-slate-900 focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded border border-red-200 bg-red-50 p-2.5 text-red-800">{error}</div>
          )}

          <Button type="submit" disabled={loading} className="w-full">
            {loading ? "Verifying Organizer Role..." : "Sign In to Organizer Dashboard"}
          </Button>
        </form>

        <div className="border-t border-zinc-100 pt-3 flex items-center justify-between text-xs text-zinc-500">
          <Link href="/competitions" className="hover:text-zinc-900">
            Back to Competitions
          </Link>
          <Link href="/contact?topic=organizer_access" className="text-blue-700 hover:underline">
            Request Organizer Access
          </Link>
        </div>
      </Card>
    </div>
  );
}
