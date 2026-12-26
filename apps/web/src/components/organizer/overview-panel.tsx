"use client";

import React, { useMemo } from "react";
import { AlertTriangle, CalendarDays, ChevronRight, MapPin, Plus } from "lucide-react";
import { Button } from "@consinzo/ui";
import { eventKindLabel, formatInZone, formatMoney, humanize } from "@/lib/organizer/event-model";
import type { OrganizerEvent } from "./api";
import { useOrganizer, type TabId } from "./context";
import { EmptyState, Panel, PanelHeader, PhaseBadge, Stat } from "./ui";

interface Attention {
  key: string;
  text: string;
  action: string;
  tab: TabId;
  slug: string;
}

/** Things an organiser should act on, most urgent first. */
function findAttention(events: OrganizerEvent[], nowMs: number): Attention[] {
  const items: Attention[] = [];
  for (const e of events) {
    if (e.phase === "archived" || e.phase === "cancelled") continue;
    const stats = e.registrationStats;
    const startsInDays = (Date.parse(e.startsAt) - nowMs) / 86_400_000;
    if (stats.pending > 0) {
      items.push({
        key: `${e.slug}-pending`,
        text: `${e.title}: ${stats.pending} ${stats.pending === 1 ? "registration is" : "registrations are"} waiting for approval.`,
        action: "Review",
        tab: "registrations",
        slug: e.slug,
      });
    }
    if (stats.waitlisted > 0 && (stats.seatsLeft === undefined || stats.seatsLeft > 0)) {
      items.push({
        key: `${e.slug}-waitlist`,
        text: `${e.title}: ${stats.waitlisted} on the waitlist and seats are free.`,
        action: "Promote",
        tab: "registrations",
        slug: e.slug,
      });
    }
    if (e.phase === "draft" && startsInDays < 7 && startsInDays > 0) {
      items.push({
        key: `${e.slug}-draft`,
        text: `${e.title} starts in ${Math.max(1, Math.round(startsInDays))} ${Math.round(startsInDays) <= 1 ? "day" : "days"} and is still a draft.`,
        action: "Open",
        tab: "events",
        slug: e.slug,
      });
    }
    if (e.phase === "ended" && e.prizeSummary.totalSlots > e.prizeSummary.filledSlots) {
      const open = e.prizeSummary.totalSlots - e.prizeSummary.filledSlots;
      items.push({
        key: `${e.slug}-allot`,
        text: `${e.title} has ended with ${open} prize ${open === 1 ? "slot" : "slots"} not allotted.`,
        action: "Allot",
        tab: "prizes",
        slug: e.slug,
      });
    }
    if (e.prizeSummary.outstanding > 0) {
      items.push({
        key: `${e.slug}-payout`,
        text: `${e.title}: ${formatMoney(e.prizeSummary.outstanding, e.prizeSummary.currency)} in prizes allotted but not paid.`,
        action: "Pay out",
        tab: "prizes",
        slug: e.slug,
      });
    }
    if (e.event.format !== "online" && e.event.schedule.agenda.length === 0 && e.phase !== "ended") {
      items.push({
        key: `${e.slug}-agenda`,
        text: `${e.title} is in person and has no agenda yet.`,
        action: "Plan",
        tab: "schedule",
        slug: e.slug,
      });
    }
  }
  return items;
}

export function OverviewPanel() {
  const { events, openTab, openEditor } = useOrganizer();

  const summary = useMemo(() => {
    const nowMs = Date.now();
    const active = events.filter((e) => e.phase !== "archived" && e.phase !== "cancelled");
    const pools = new Map<string, number>();
    for (const e of active) {
      if (e.prizeSummary.pool > 0) {
        pools.set(e.prizeSummary.currency, (pools.get(e.prizeSummary.currency) ?? 0) + e.prizeSummary.pool);
      }
    }
    return {
      live: active.filter((e) => e.phase === "live").length,
      upcoming: active.filter((e) => ["scheduled", "registration_open", "registration_closed"].includes(e.phase)).length,
      drafts: active.filter((e) => e.phase === "draft").length,
      confirmed: active.reduce((n, e) => n + e.registrationStats.confirmed, 0),
      checkedIn: active.reduce((n, e) => n + e.registrationStats.checkedIn, 0),
      pools: [...pools.entries()],
      attention: findAttention(events, nowMs),
      next: active
        .filter((e) => Date.parse(e.endsAt) >= nowMs && e.phase !== "draft")
        .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
        .slice(0, 5),
    };
  }, [events]);

  if (events.length === 0) {
    return (
      <Panel>
        <EmptyState
          icon={<CalendarDays className="h-7 w-7" />}
          title="No events yet"
          action={
            <Button size="sm" onClick={() => openEditor({ mode: "create" })}>
              <Plus className="h-3.5 w-3.5" />
              New event
            </Button>
          }
        >
          Create a contest, hackathon, workshop or meetup. You can save it as a draft and publish when it is ready.
        </EmptyState>
      </Panel>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Stat label="Live now" value={summary.live} tone={summary.live > 0 ? "good" : "neutral"} />
        <Stat label="Upcoming" value={summary.upcoming} />
        <Stat label="Drafts" value={summary.drafts} />
        <Stat label="Confirmed attendees" value={summary.confirmed.toLocaleString()} />
        <Stat label="Checked in" value={summary.checkedIn.toLocaleString()} />
        <Stat
          label="Prize pool"
          value={summary.pools.length === 0 ? "None" : formatMoney(summary.pools[0]![1], summary.pools[0]![0])}
          note={
            summary.pools.length > 1
              ? `+ ${summary.pools
                  .slice(1)
                  .map(([currency, amount]) => formatMoney(amount, currency))
                  .join(", ")}`
              : undefined
          }
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel>
          <PanelHeader
            title="Needs attention"
            icon={<AlertTriangle className="h-4 w-4 text-amber-600" />}
            description="Open items across your events."
          />
          {summary.attention.length === 0 ? (
            <p className="px-5 py-8 text-center text-xs text-zinc-600">Nothing needs you right now.</p>
          ) : (
            <ul className="divide-y divide-zinc-200">
              {summary.attention.slice(0, 8).map((item) => (
                <li key={item.key} className="flex items-center justify-between gap-3 px-5 py-3">
                  <p className="min-w-0 text-sm text-zinc-800">{item.text}</p>
                  <Button size="sm" variant="outline" className="shrink-0" onClick={() => openTab(item.tab, item.slug)}>
                    {item.action}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel>
          <PanelHeader
            title="Next up"
            icon={<CalendarDays className="h-4 w-4 text-blue-700" />}
            description="Published events that are live or still to come."
          />
          {summary.next.length === 0 ? (
            <p className="px-5 py-8 text-center text-xs text-zinc-600">No published events are scheduled.</p>
          ) : (
            <ul className="divide-y divide-zinc-200">
              {summary.next.map((e) => (
                <li key={e.slug}>
                  <button
                    type="button"
                    onClick={() => openTab("registrations", e.slug)}
                    className="flex w-full cursor-pointer items-center gap-3 px-5 py-3 text-left hover:bg-zinc-50"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-sm font-medium text-zinc-950">{e.title}</span>
                        <PhaseBadge phase={e.phase} />
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-zinc-600">
                        <span>
                          {eventKindLabel(e.event.kind)} · {humanize(e.event.format)}
                        </span>
                        <span>{formatInZone(e.startsAt, e.timezone ?? "UTC")}</span>
                        {e.event.venue.city && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {e.event.venue.city}
                          </span>
                        )}
                        <span className="tabular-nums">
                          {e.registrationStats.confirmed}
                          {e.registrationStats.capacity !== undefined ? ` / ${e.registrationStats.capacity}` : ""} confirmed
                        </span>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-zinc-500" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
