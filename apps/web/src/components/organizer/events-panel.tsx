"use client";

import React, { useDeferredValue, useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Archive,
  CalendarDays,
  Copy,
  Download,
  ExternalLink,
  Pause,
  Pencil,
  Play,
  Plus,
  Search,
  Trash2,
  Users,
  XCircle,
} from "lucide-react";
import { Button, Input } from "@consinzo/ui";
import Link from "@/i18n/link";
import {
  EVENT_FORMATS,
  EVENT_KINDS,
  eventKindLabel,
  formatDuration,
  formatInZone,
  formatMoney,
  humanize,
  type EventPhase,
} from "@/lib/organizer/event-model";
import { api, downloadText, errorMessage, removeEvent, upsertEvent, type OrganizerEvent } from "./api";
import { useOrganizer } from "./context";
import { ConfirmDialog, EmptyState, IconButton, Panel, PanelHeader, PhaseBadge, Select } from "./ui";

type Status = NonNullable<OrganizerEvent["status"]>;

const PHASE_FILTERS: Array<{ value: "all" | "active" | EventPhase; label: string }> = [
  { value: "active", label: "Current" },
  { value: "all", label: "All" },
  { value: "draft", label: "Drafts" },
  { value: "live", label: "Live" },
  { value: "registration_open", label: "Registration open" },
  { value: "ended", label: "Ended" },
  { value: "paused", label: "Paused" },
  { value: "cancelled", label: "Cancelled" },
  { value: "archived", label: "Archived" },
];

type Pending =
  | { kind: "delete"; event: OrganizerEvent }
  | { kind: "status"; event: OrganizerEvent; status: Status; title: string; body: string; label: string }
  | null;

export function EventsPanel() {
  const { events, notify, openTab, openEditor } = useOrganizer();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [phase, setPhase] = useState<(typeof PHASE_FILTERS)[number]["value"]>("active");
  const [kind, setKind] = useState("all");
  const [format, setFormat] = useState("all");
  const [sort, setSort] = useState<"start_desc" | "start_asc" | "title" | "registrations">("start_desc");
  const [pending, setPending] = useState<Pending>(null);
  const deferredSearch = useDeferredValue(search);

  const visible = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    const rows = events.filter((e) => {
      if (phase === "active" ? e.phase === "archived" || e.phase === "cancelled" : phase !== "all" && e.phase !== phase) {
        return false;
      }
      if (kind !== "all" && e.event.kind !== kind) return false;
      if (format !== "all" && e.event.format !== format) return false;
      if (!q) return true;
      return [e.title, e.slug, e.organizationName, e.event.venue.name, e.event.venue.city]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
    return rows.sort((a, b) => {
      if (sort === "title") return a.title.localeCompare(b.title);
      if (sort === "registrations") return b.registrationStats.confirmed - a.registrationStats.confirmed;
      return sort === "start_asc" ? a.startsAt.localeCompare(b.startsAt) : b.startsAt.localeCompare(a.startsAt);
    });
  }, [events, deferredSearch, phase, kind, format, sort]);

  const setStatus = useMutation({
    mutationFn: ({ slug, status }: { slug: string; status: Status }) =>
      api<{ contest: OrganizerEvent }>(`/api/v1/contests/${slug}`, { method: "PATCH", body: { status } }),
    onSuccess: ({ contest }) => {
      upsertEvent(queryClient, contest);
      notify("success", `${contest.title} is now ${contest.status}.`);
      setPending(null);
    },
    onError: (err) => {
      notify("error", errorMessage(err));
      setPending(null);
    },
  });

  const duplicate = useMutation({
    mutationFn: (slug: string) =>
      api<{ contest: OrganizerEvent }>(`/api/v1/organizer/events/${slug}/duplicate`, { method: "POST", body: {} }),
    onSuccess: ({ contest }) => {
      upsertEvent(queryClient, contest);
      notify("success", `Created "${contest.title}" as a draft. Check its dates before publishing.`);
      openEditor({ mode: "edit", slug: contest.slug });
    },
    onError: (err) => notify("error", errorMessage(err)),
  });

  const remove = useMutation({
    mutationFn: (slug: string) => api<{ deleted: boolean }>(`/api/v1/contests/${slug}`, { method: "DELETE" }),
    onSuccess: (_result, slug) => {
      removeEvent(queryClient, slug);
      notify("success", "Event deleted.");
      setPending(null);
    },
    onError: (err) => {
      notify("error", errorMessage(err));
      setPending(null);
    },
  });

  function exportJson() {
    downloadText("consinzo-events.json", JSON.stringify(visible, null, 2), "application/json");
  }

  const busySlug = setStatus.isPending ? setStatus.variables?.slug : duplicate.isPending ? duplicate.variables : undefined;

  return (
    <>
      <Panel>
        <PanelHeader
          title={`Events (${visible.length}${visible.length !== events.length ? ` of ${events.length}` : ""})`}
          icon={<CalendarDays className="h-4 w-4 text-blue-700" />}
          actions={
            <>
              <Button size="sm" variant="outline" onClick={exportJson} disabled={visible.length === 0}>
                <Download className="h-3.5 w-3.5" />
                Export
              </Button>
              <Button size="sm" onClick={() => openEditor({ mode: "create" })}>
                <Plus className="h-3.5 w-3.5" />
                New event
              </Button>
            </>
          }
        />

        <div className="grid gap-2 border-b border-zinc-200 px-5 py-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_repeat(4,auto)]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-zinc-500" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, slug or venue"
              aria-label="Search events"
              className="pl-8"
            />
          </div>
          <Select value={phase} onChange={(e) => setPhase(e.target.value as typeof phase)} aria-label="Filter by state">
            {PHASE_FILTERS.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </Select>
          <Select value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Filter by type">
            <option value="all">All types</option>
            {EVENT_KINDS.map((k) => (
              <option key={k} value={k}>
                {eventKindLabel(k)}
              </option>
            ))}
          </Select>
          <Select value={format} onChange={(e) => setFormat(e.target.value)} aria-label="Filter by format">
            <option value="all">All formats</option>
            {EVENT_FORMATS.map((f) => (
              <option key={f} value={f}>
                {humanize(f)}
              </option>
            ))}
          </Select>
          <Select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label="Sort events">
            <option value="start_desc">Newest first</option>
            <option value="start_asc">Soonest first</option>
            <option value="title">Name</option>
            <option value="registrations">Most registered</option>
          </Select>
        </div>

        {visible.length === 0 ? (
          <EmptyState
            icon={<CalendarDays className="h-7 w-7" />}
            title={events.length === 0 ? "No events yet" : "No events match these filters"}
            action={
              events.length === 0 ? (
                <Button size="sm" onClick={() => openEditor({ mode: "create" })}>
                  <Plus className="h-3.5 w-3.5" />
                  New event
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setSearch("");
                    setPhase("all");
                    setKind("all");
                    setFormat("all");
                  }}
                >
                  Clear filters
                </Button>
              )
            }
          >
            {events.length === 0
              ? "Create your first contest, hackathon, workshop or meetup."
              : "Try a different search, or clear the filters to see everything."}
          </EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead className="border-b border-zinc-200 text-xs text-zinc-600">
                <tr>
                  <th scope="col" className="px-5 py-2.5 font-medium">Event</th>
                  <th scope="col" className="px-3 py-2.5 font-medium">Type</th>
                  <th scope="col" className="px-3 py-2.5 font-medium">When</th>
                  <th scope="col" className="px-3 py-2.5 text-right font-medium">Registered</th>
                  <th scope="col" className="px-3 py-2.5 text-right font-medium">Prize pool</th>
                  <th scope="col" className="px-3 py-2.5 font-medium">State</th>
                  <th scope="col" className="px-5 py-2.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {visible.map((e) => {
                  const status = e.status ?? "published";
                  const zone = e.timezone ?? "UTC";
                  const busy = busySlug === e.slug;
                  return (
                    <tr key={e.slug} className={busy ? "opacity-60" : undefined}>
                      <td className="max-w-[320px] px-5 py-3 align-top">
                        <button
                          type="button"
                          onClick={() => openEditor({ mode: "edit", slug: e.slug })}
                          className="block max-w-full cursor-pointer truncate text-left font-medium text-zinc-950 hover:underline"
                        >
                          {e.title}
                        </button>
                        <div className="mt-0.5 truncate font-mono text-xs text-zinc-500">/{e.slug}</div>
                        {(e.event.venue.name || e.event.venue.city) && (
                          <div className="mt-0.5 truncate text-xs text-zinc-600">
                            {[e.event.venue.name, e.event.venue.city].filter(Boolean).join(", ")}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-3 align-top text-xs text-zinc-700">
                        <div>{eventKindLabel(e.event.kind)}</div>
                        <div className="text-zinc-500">{humanize(e.event.format)}</div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 align-top text-xs text-zinc-700">
                        <div>{formatInZone(e.startsAt, zone)}</div>
                        <div className="text-zinc-500">
                          {formatDuration(e.startsAt, e.endsAt)} · {zone}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-right align-top tabular-nums">
                        <div className="text-zinc-900">
                          {e.registrationStats.confirmed}
                          {e.registrationStats.capacity !== undefined && (
                            <span className="text-zinc-500"> / {e.registrationStats.capacity}</span>
                          )}
                        </div>
                        {(e.registrationStats.pending > 0 || e.registrationStats.waitlisted > 0) && (
                          <div className="text-xs text-amber-600">
                            {[
                              e.registrationStats.pending > 0 ? `${e.registrationStats.pending} pending` : "",
                              e.registrationStats.waitlisted > 0 ? `${e.registrationStats.waitlisted} waitlisted` : "",
                            ]
                              .filter(Boolean)
                              .join(", ")}
                          </div>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-right align-top tabular-nums text-zinc-900">
                        {e.prizeSummary.pool > 0 ? formatMoney(e.prizeSummary.pool, e.prizeSummary.currency) : "—"}
                      </td>
                      <td className="px-3 py-3 align-top">
                        <PhaseBadge phase={e.phase} />
                      </td>
                      <td className="px-5 py-2 align-top">
                        <div className="flex items-center justify-end gap-0.5">
                          {status === "draft" && (
                            <Button
                              size="sm"
                              disabled={busy}
                              onClick={() => setStatus.mutate({ slug: e.slug, status: "published" })}
                            >
                              Publish
                            </Button>
                          )}
                          {status === "paused" && (
                            <IconButton
                              label={`Resume ${e.title}`}
                              disabled={busy}
                              onClick={() => setStatus.mutate({ slug: e.slug, status: "published" })}
                            >
                              <Play className="h-4 w-4" />
                            </IconButton>
                          )}
                          {status === "published" && (
                            <IconButton
                              label={`Pause ${e.title}`}
                              disabled={busy}
                              onClick={() =>
                                setPending({
                                  kind: "status",
                                  event: e,
                                  status: "paused",
                                  title: `Pause ${e.title}?`,
                                  body: "Registration closes and live scoring stops until you resume it. Nothing is deleted.",
                                  label: "Pause event",
                                })
                              }
                            >
                              <Pause className="h-4 w-4" />
                            </IconButton>
                          )}
                          <IconButton label={`Registrations ${e.title}`} onClick={() => openTab("registrations", e.slug)}>
                            <Users className="h-4 w-4" />
                          </IconButton>
                          <IconButton label={`Edit ${e.title}`} onClick={() => openEditor({ mode: "edit", slug: e.slug })}>
                            <Pencil className="h-4 w-4" />
                          </IconButton>
                          <IconButton label={`Duplicate ${e.title}`} disabled={busy} onClick={() => duplicate.mutate(e.slug)}>
                            <Copy className="h-4 w-4" />
                          </IconButton>
                          {(status === "published" || status === "paused") && (
                            <Link
                              href="/competitions"
                              aria-label={`Open participant view of ${e.title}`}
                              title="Open participant view"
                              className="inline-grid h-8 w-8 place-items-center rounded-md text-zinc-600 hover:bg-zinc-100"
                            >
                              <ExternalLink className="h-4 w-4" />
                            </Link>
                          )}
                          {(status === "published" || status === "paused" || status === "draft") && (
                            <IconButton
                              label={`Cancel event ${e.title}`}
                              disabled={busy}
                              onClick={() =>
                                setPending({
                                  kind: "status",
                                  event: e,
                                  status: "cancelled",
                                  title: `Cancel ${e.title}?`,
                                  body: "Participants will see it as cancelled and can no longer register. You can move it back to draft later.",
                                  label: "Cancel event",
                                })
                              }
                            >
                              <XCircle className="h-4 w-4" />
                            </IconButton>
                          )}
                          {(status === "cancelled" || e.phase === "ended") && (
                            <IconButton
                              label={`Archive ${e.title}`}
                              disabled={busy}
                              onClick={() => setStatus.mutate({ slug: e.slug, status: "archived" })}
                            >
                              <Archive className="h-4 w-4" />
                            </IconButton>
                          )}
                          {(status === "cancelled" || status === "archived") && (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={busy}
                              onClick={() => setStatus.mutate({ slug: e.slug, status: "draft" })}
                            >
                              Restore
                            </Button>
                          )}
                          <IconButton
                            label={`Delete ${e.title}`}
                            className="text-red-600 hover:bg-red-50"
                            onClick={() => setPending({ kind: "delete", event: e })}
                          >
                            <Trash2 className="h-4 w-4" />
                          </IconButton>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {pending?.kind === "status" && (
        <ConfirmDialog
          title={pending.title}
          confirmLabel={pending.label}
          danger={pending.status === "cancelled"}
          busy={setStatus.isPending}
          onClose={() => setPending(null)}
          onConfirm={() => setStatus.mutate({ slug: pending.event.slug, status: pending.status })}
        >
          {pending.body}
        </ConfirmDialog>
      )}
      {pending?.kind === "delete" && (
        <ConfirmDialog
          title={`Delete ${pending.event.title}?`}
          confirmLabel="Delete event"
          danger
          busy={remove.isPending}
          onClose={() => setPending(null)}
          onConfirm={() => remove.mutate(pending.event.slug)}
        >
          <p>
            This removes the event with its {pending.event.registrationStats.total} registration
            {pending.event.registrationStats.total === 1 ? "" : "s"}, teams, scores, schedule and prizes. It
            cannot be undone.
          </p>
          {pending.event.registrationStats.total > 0 &&
            pending.event.status !== "draft" &&
            pending.event.status !== "cancelled" &&
            pending.event.status !== "archived" && (
              <p className="mt-2 text-amber-600">
                People are registered, so cancel or archive the event first.
              </p>
            )}
        </ConfirmDialog>
      )}
    </>
  );
}
