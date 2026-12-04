"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Pencil } from "lucide-react";

/** Shows an inline Edit Profile CTA when the logged-in developer views their own public portfolio. */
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
      href="/profile"
      className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/45 bg-cyan-400/15 px-3.5 py-1.5 text-xs font-medium text-cyan-100 transition hover:bg-cyan-400/25 hover:text-white"
    >
      <Pencil className="h-3.5 w-3.5" />
      Edit Profile &amp; Photo
    </Link>
  );
}
