"use client";

import React, { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Inbox, RotateCcw, Star, UserPlus } from "lucide-react";
import { Badge, Button, Card, Input } from "@consinzo/ui";

type Topic =
  | "bug"
  | "idea"
  | "praise"
  | "organizer_access"
  | "general"
  | "support"
  | "partnership"
  | "security"
  | "press";

interface InboxMessage {
  id: string;
  name: string;
  email: string;
  topic: Topic;
  message: string;
  rating?: number;
  page?: string;
  username?: string;
  handled: boolean;
  createdAt: string;
}

interface InboxResponse {
  messages: InboxMessage[];
  openCounts: Record<Topic, number>;
  openTotal: number;
}

const TOPIC_LABEL: Record<Topic, string> = {
  bug: "Bug report",
  idea: "Idea",
  praise: "Praise",
  organizer_access: "Organizer access request",
  general: "General",
  support: "Support",
  partnership: "Partnership",
  security: "Security report",
  press: "Press",
};

const TOPIC_TONE: Record<Topic, "red" | "amber" | "green" | "blue" | "neutral"> = {
  bug: "red",
  security: "red",
  organizer_access: "amber",
  idea: "blue",
  praise: "green",
  general: "neutral",
  support: "blue",
  partnership: "neutral",
  press: "neutral",
};

const FILTERS: Array<{ id: string; label: string; topics: Topic[] | null }> = [
  { id: "all", label: "All", topics: null },
  { id: "bugs", label: "Bug reports", topics: ["bug"] },
  { id: "organizer", label: "Organizer requests", topics: ["organizer_access"] },
  { id: "feedback", label: "Ideas & praise", topics: ["idea", "praise"] },
  { id: "contact", label: "Contact", topics: ["general", "support", "partnership", "security", "press"] },
];

const GRANTABLE_ROLES = [
  { id: "competition_organizer", label: "Competition organizer" },
  { id: "security_reviewer", label: "Security reviewer" },
  { id: "challenge_manager", label: "Challenge manager" },
  { id: "content_editor", label: "Content editor" },
  { id: "ecosystem_manager", label: "Ecosystem manager" },
  { id: "platform_admin", label: "Platform admin (super admin only)" },
  { id: "super_admin", label: "Super admin (super admin only)" },
];

function formatWhen(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString();
}

/**
 * The team inbox on the admin console: everything sent through "Report a bug", the contact
 * form and "Request Organizer Access", plus the control that grants a role.
 */
export function AdminInbox() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState("all");
  const [showHandled, setShowHandled] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [roleUsername, setRoleUsername] = useState("");
  const [role, setRole] = useState("competition_organizer");
  const [roleBusy, setRoleBusy] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-inbox"],
    queryFn: async () => {
      const res = await fetch("/api/v1/admin/inbox", { cache: "no-store" });
      const body = await res.json().catch(() => null);
      return { status: res.status, body: body as (InboxResponse & { error?: { message?: string } }) | null };
    },
    refetchInterval: 60_000,
  });

  const messages = useMemo(() => {
    const all = data?.status === 200 ? (data.body?.messages ?? []) : [];
    const topics = FILTERS.find((f) => f.id === filter)?.topics ?? null;
    return all.filter(
      (m) => (showHandled || !m.handled) && (!topics || topics.includes(m.topic))
    );
  }, [data, filter, showHandled]);

  // Reviewers and challenge managers can open /admin but the inbox is for admins only.
  if (data?.status === 401 || data?.status === 403) return null;

  const openCounts = data?.body?.openCounts;
  function openFor(topics: Topic[] | null): number {
    if (!openCounts) return 0;
    if (!topics) return data?.body?.openTotal ?? 0;
    return topics.reduce((sum, t) => sum + (openCounts[t] ?? 0), 0);
  }

  async function setHandled(id: string, handled: boolean) {
    setBusyId(id);
    setNotice(null);
    try {
      const res = await fetch("/api/v1/admin/inbox", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, handled }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setNotice({ tone: "error", text: json?.error?.message ?? "Could not update the message." });
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ["admin-inbox"] });
    } catch {
      setNotice({ tone: "error", text: "Network error. Try again." });
    } finally {
      setBusyId(null);
    }
  }

  async function changeRole(username: string, roleId: string, grant: boolean) {
    setRoleBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/v1/admin/roles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim(), role: roleId, grant }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setNotice({
          tone: "error",
          text:
            json?.error?.code === "VALIDATION_ERROR"
              ? "Enter the account's username (3 to 32 characters)."
              : (json?.error?.message ?? "Could not change the role."),
        });
        return;
      }
      setNotice({
        tone: "ok",
        text: `@${json.username} now has: ${(json.roles as string[]).join(", ") || "developer"}.`,
      });
      setRoleUsername("");
    } catch {
      setNotice({ tone: "error", text: "Network error. Try again." });
    } finally {
      setRoleBusy(false);
    }
  }

  return (
    <Card className="p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-zinc-950">
          <Inbox className="h-4 w-4" />
          Inbox: bug reports, organizer requests and messages
          {data?.body?.openTotal ? <Badge tone="red">{data.body.openTotal} open</Badge> : null}
        </h2>
        <label className="flex cursor-pointer items-center gap-2 text-xs text-zinc-600">
          <input
            type="checkbox"
            checked={showHandled}
            onChange={(e) => setShowHandled(e.target.checked)}
          />
          Show handled
        </label>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => {
          const open = openFor(f.topics);
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              aria-pressed={filter === f.id}
              className={`rounded-full border px-3 py-1 text-xs font-medium ${
                filter === f.id
                  ? "border-zinc-900 bg-zinc-900 text-white"
                  : "border-zinc-300 bg-white text-zinc-700 hover:border-zinc-500"
              }`}
            >
              {f.label}
              {open > 0 ? ` (${open})` : ""}
            </button>
          );
        })}
      </div>

      {notice && (
        <div
          role="status"
          className={`rounded border px-3 py-2 text-xs ${
            notice.tone === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          {notice.text}
        </div>
      )}

      {isLoading ? (
        <p className="text-xs text-zinc-500">Loading inbox...</p>
      ) : data?.status !== 200 ? (
        <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
          {data?.body?.error?.message ?? "The inbox could not be loaded."}
        </div>
      ) : messages.length === 0 ? (
        <p className="text-xs text-zinc-500">
          {showHandled ? "Nothing here yet." : "No open messages. Everything is handled."}
        </p>
      ) : (
        <div className="max-h-[640px] space-y-3 overflow-y-auto pr-1 text-xs">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`rounded border p-3 space-y-2 ${
                m.handled ? "border-zinc-200 bg-zinc-50 opacity-75" : "border-zinc-200"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={TOPIC_TONE[m.topic]}>{TOPIC_LABEL[m.topic]}</Badge>
                  {typeof m.rating === "number" && (
                    <span
                      className="inline-flex items-center gap-0.5 font-mono text-amber-600"
                      aria-label={`Rated ${m.rating} out of 5`}
                    >
                      <Star className="h-3 w-3 fill-current" />
                      {m.rating}/5
                    </span>
                  )}
                  {m.page && <span className="font-mono text-zinc-500">page: {m.page}</span>}
                  {m.handled && <Badge tone="green">Handled</Badge>}
                </div>
                <span className="font-mono text-[11px] text-zinc-500">{formatWhen(m.createdAt)}</span>
              </div>
              <div className="font-mono text-[11px] text-zinc-600">
                {m.name}
                {m.username && m.username !== m.name ? ` · @${m.username}` : ""}
                {m.email ? (
                  <>
                    {" · "}
                    <a href={`mailto:${m.email}`} className="text-blue-700 hover:underline">
                      {m.email}
                    </a>
                  </>
                ) : (
                  " · no email given"
                )}
              </div>
              <p className="whitespace-pre-wrap break-words text-zinc-800">{m.message}</p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Button
                  size="sm"
                  variant={m.handled ? "outline" : undefined}
                  disabled={busyId === m.id}
                  onClick={() => setHandled(m.id, !m.handled)}
                  className="h-8"
                >
                  {m.handled ? <RotateCcw className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />}
                  {m.handled ? "Reopen" : "Mark handled"}
                </Button>
                {m.topic === "organizer_access" && m.username && !m.handled && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={roleBusy}
                    onClick={() => changeRole(m.username!, "competition_organizer", true)}
                    className="h-8"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Make @{m.username} an organizer
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void changeRole(roleUsername, role, true);
        }}
        className="border-t border-zinc-100 pt-4 space-y-2 text-xs"
      >
        <h3 className="font-semibold uppercase tracking-wider text-zinc-500">Give or remove a role</h3>
        <p className="text-zinc-500">
          Use the account&apos;s username (the name in its profile link, /u/username). The person
          must have signed up first.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            required
            value={roleUsername}
            onChange={(e) => setRoleUsername(e.target.value)}
            placeholder="username"
            aria-label="Username"
            className="h-9 w-48 text-xs"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            aria-label="Role"
            className="h-9 rounded-md border border-zinc-300 bg-white px-3 text-xs text-zinc-800"
          >
            {GRANTABLE_ROLES.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </select>
          <Button type="submit" size="sm" disabled={roleBusy} className="h-9">
            Grant
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={roleBusy || !roleUsername.trim()}
            onClick={() => changeRole(roleUsername, role, false)}
            className="h-9"
          >
            Remove
          </Button>
        </div>
      </form>
    </Card>
  );
}
