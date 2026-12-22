"use client";

import React from "react";
import Link from "@/i18n/link";
import { useQuery } from "@tanstack/react-query";
import { Pencil } from "lucide-react";

/** Renders a subtle top-right Pencil icon button when the logged-in developer views their own portfolio. */
export function PortfolioOwnerActions({ username }: { username: string }) {
  const { data } = useQuery<{ user: { username: string } | null }>({
    queryKey: ["auth-me"],
    queryFn: async () => {
      const res = await fetch("/api/v1/auth/me");
      return res.ok ? res.json() : { user: null };
    },
  });

  if (data?.user?.username !== username) return null;

  return (
    <Link
      href="/profile?edit=1"
      aria-label="Edit profile"
      title="Edit profile, handle extension & avatar"
      className="cz-focus grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/15 bg-white/5 text-zinc-300 transition hover:border-cyan-400/50 hover:bg-cyan-400/15 hover:text-white"
    >
      <Pencil className="h-4 w-4" />
    </Link>
  );
}
