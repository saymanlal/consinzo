"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useQuery } from "@tanstack/react-query";
import { Plus, RefreshCw, Trophy } from "lucide-react";
import { Button, cn } from "@consinzo/ui";
import Link from "@/i18n/link";
import { formatInZone, humanize } from "@/lib/organizer/event-model";
import { OVERVIEW_KEY, api, type OrganizerOverview } from "./api";
import {
  OrganizerContext,
  TABS,
  type EditorState,
  type OrganizerContextValue,
  type TabId,
} from "./context";
import { EventsPanel } from "./events-panel";
import { OverviewPanel } from "./overview-panel";
import { NoticeStack, Panel, PhaseBadge, Select, type Notice } from "./ui";

function PanelSkeleton() {
  return <div className="h-64 animate-pulse rounded-xl border border-zinc-200 bg-zinc-50" aria-hidden />;
}

// Each working area is its own chunk, fetched when its tab is first opened. next/dynamic
// needs the import and the options written inline, so they are spelled out per panel.
const EventEditor = dynamic(() => import("./event-editor").then((m) => m.EventEditor), {
  ssr: false,
  loading: PanelSkeleton,
});
const RegistrationsPanel = dynamic(() => import("./registrations-panel").then((m) => m.RegistrationsPanel), {
  ssr: false,
  loading: PanelSkeleton,
});
const SchedulePanel = dynamic(() => import("./schedule-panel").then((m) => m.SchedulePanel), {
  ssr: false,
  loading: PanelSkeleton,
});
const PrizesPanel = dynamic(() => import("./prizes-panel").then((m) => m.PrizesPanel), {
  ssr: false,
  loading: PanelSkeleton,
});
const AnnouncementsPanel = dynamic(() => import("./announcements-panel").then((m) => m.AnnouncementsPanel), {
  ssr: false,
  loading: PanelSkeleton,
});
const IntegrityPanel = dynamic(() => import("./integrity-panel").then((m) => m.IntegrityPanel), {
  ssr: false,
  loading: PanelSkeleton,
});
const ActivityPanel = dynamic(() => import("./activity-panel").then((m) => m.ActivityPanel), {
  ssr: false,
  loading: PanelSkeleton,
});

// Hovering or focusing a tab starts its download, so the click feels instant.
const preloaders: Record<string, () => Promise<unknown>> = {
  editor: () => import("./event-editor"),
  registrations: () => import("./registrations-panel"),
  schedule: () => import("./schedule-panel"),
  prizes: () => import("./prizes-panel"),
  announcements: () => import("./announcements-panel"),
  integrity: () => import("./integrity-panel"),
  activity: () => import("./activity-panel"),
};

function preload(tab: TabId | "editor") {
  void preloaders[tab]?.();
}

function isTab(value: string | null): value is TabId {
  return TABS.some((t) => t.id === value);
}

export function OrganizerDashboard({ initialOverview }: { initialOverview: OrganizerOverview }) {
  const [tab, setTab] = useState<TabId>("overview");
  const [selectedSlug, setSelectedSlug] = useState("");
  const [editor, setEditor] = useState<EditorState>(null);
  const [notices, setNotices] = useState<Notice[]>([]);
  const noticeId = useRef(0);

  const { data, isFetching, refetch } = useQuery<OrganizerOverview>({
    queryKey: OVERVIEW_KEY,
    queryFn: () => api<OrganizerOverview>("/api/v1/organizer/overview"),
    initialData: initialOverview,
    initialDataUpdatedAt: () => Date.parse(initialOverview.generatedAt),
    staleTime: 30_000,
  });
  const events = data.events;

  // Restore the tab and event from the address bar, then keep the address bar in step.
  const restored = useRef(false);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlTab = params.get("tab");
    if (isTab(urlTab)) setTab(urlTab);
    const urlEvent = params.get("event");
    if (urlEvent) setSelectedSlug(urlEvent);
    restored.current = true;
  }, []);
  useEffect(() => {
    if (!restored.current) return;
    const params = new URLSearchParams(window.location.search);
    if (tab === "overview") params.delete("tab");
    else params.set("tab", tab);
    if (selectedSlug) params.set("event", selectedSlug);
    else params.delete("event");
    const query = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
  }, [tab, selectedSlug]);

  const selected = useMemo(
    () => events.find((e) => e.slug === selectedSlug) ?? events[0] ?? null,
    [events, selectedSlug]
  );

  const notify = useCallback<OrganizerContextValue["notify"]>((kind, text) => {
    const id = ++noticeId.current;
    setNotices((current) => [...current.slice(-3), { id, kind, text }]);
  }, []);
  const dismiss = useCallback((id: number) => setNotices((current) => current.filter((n) => n.id !== id)), []);

  const openTab = useCallback<OrganizerContextValue["openTab"]>((next, slug) => {
    if (slug) setSelectedSlug(slug);
    setEditor(null);
    setTab(next);
    window.scrollTo({ top: 0 });
  }, []);
  const openEditor = useCallback<OrganizerContextValue["openEditor"]>((state) => {
    setEditor(state);
    if (state) window.scrollTo({ top: 0 });
  }, []);

  const context = useMemo<OrganizerContextValue>(
    () => ({ events, notify, openTab, openEditor }),
    [events, notify, openTab, openEditor]
  );

  const activeTab = TABS.find((t) => t.id === tab)!;
  const editing = editor?.mode === "edit" ? events.find((e) => e.slug === editor.slug) : undefined;

  return (
    <OrganizerContext.Provider value={context}>
      <div className="mx-auto max-w-[1440px] space-y-6 px-4 py-8 lg:px-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-blue-700">
              <Trophy className="h-4 w-4" />
              Organiser portal
            </div>
            <h1 className="mt-2 text-2xl font-semibold text-zinc-950">Events</h1>
            <p className="mt-1 text-xs text-zinc-600">
              Signed in as <span className="font-semibold text-zinc-900">{data.organizer.displayName}</span> ·{" "}
              {data.organizer.roles.map(humanize).join(", ")}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => refetch()} disabled={isFetching}>
              <RefreshCw className={cn("h-3.5 w-3.5", isFetching && "animate-spin")} />
              Refresh
            </Button>
            <Link
              href="/competitions"
              className="inline-flex h-8 items-center rounded-md border border-zinc-300 bg-white px-3 text-xs font-medium text-zinc-900 hover:bg-zinc-50"
            >
              Participant view
            </Link>
            <Button
              size="sm"
              onClick={() => openEditor({ mode: "create" })}
              onMouseEnter={() => preload("editor")}
              onFocus={() => preload("editor")}
            >
              <Plus className="h-3.5 w-3.5" />
              New event
            </Button>
          </div>
        </header>

        {editor ? (
          <EventEditor
            key={editor.mode === "edit" ? editor.slug : "create"}
            event={editing}
            initialStep={editor.mode === "edit" ? editor.step : undefined}
            onClose={() => setEditor(null)}
            onSaved={(saved, created) => {
              setEditor(null);
              setSelectedSlug(saved.slug);
              if (created) setTab("events");
            }}
          />
        ) : (
          <>
            <div
              role="tablist"
              aria-label="Organiser sections"
              className="flex gap-1 overflow-x-auto border-b border-zinc-200"
            >
              {TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  id={`organizer-tab-${t.id}`}
                  aria-selected={tab === t.id}
                  aria-controls="organizer-tabpanel"
                  onClick={() => setTab(t.id)}
                  onMouseEnter={() => preload(t.id)}
                  onFocus={() => preload(t.id)}
                  className={cn(
                    "-mb-px cursor-pointer whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium",
                    tab === t.id
                      ? "border-blue-600 text-zinc-950"
                      : "border-transparent text-zinc-600 hover:text-zinc-900"
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {activeTab.scoped && events.length > 0 && selected && (
              <Panel className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
                <label htmlFor="organizer-event-picker" className="text-xs font-medium text-zinc-700">
                  Event
                </label>
                <Select
                  id="organizer-event-picker"
                  value={selected.slug}
                  onChange={(e) => setSelectedSlug(e.target.value)}
                  className="w-auto min-w-56 max-w-full"
                >
                  {events.map((e) => (
                    <option key={e.slug} value={e.slug}>
                      {e.title}
                    </option>
                  ))}
                </Select>
                <PhaseBadge phase={selected.phase} />
                <span className="text-xs text-zinc-600">
                  {formatInZone(selected.startsAt, selected.timezone ?? "UTC")} –{" "}
                  {formatInZone(selected.endsAt, selected.timezone ?? "UTC")} ({selected.timezone ?? "UTC"})
                </span>
              </Panel>
            )}

            <div role="tabpanel" id="organizer-tabpanel" aria-labelledby={`organizer-tab-${tab}`}>
              {tab === "overview" && <OverviewPanel />}
              {tab === "events" && <EventsPanel />}
              {tab === "activity" && <ActivityPanel logs={data.auditLogs} />}
              {activeTab.scoped &&
                (selected ? (
                  <>
                    {tab === "registrations" && <RegistrationsPanel key={selected.slug} event={selected} />}
                    {tab === "schedule" && <SchedulePanel key={selected.slug} event={selected} />}
                    {tab === "prizes" && <PrizesPanel key={selected.slug} event={selected} />}
                    {tab === "announcements" && <AnnouncementsPanel key={selected.slug} event={selected} />}
                    {tab === "integrity" && <IntegrityPanel key={selected.slug} event={selected} />}
                  </>
                ) : (
                  <Panel className="px-6 py-12 text-center">
                    <h2 className="text-sm font-semibold text-zinc-950">Create an event first</h2>
                    <p className="mx-auto mt-1 max-w-md text-xs text-zinc-600">
                      {activeTab.label} belong to an event. Once you have one, you can manage it here.
                    </p>
                    <Button className="mt-4" size="sm" onClick={() => openEditor({ mode: "create" })}>
                      <Plus className="h-3.5 w-3.5" />
                      New event
                    </Button>
                  </Panel>
                ))}
            </div>
          </>
        )}
      </div>
      <NoticeStack notices={notices} onDismiss={dismiss} />
    </OrganizerContext.Provider>
  );
}
