"use client";

import React, { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CalendarClock, Download, Pencil, Plus, Trash2, Wand2 } from "lucide-react";
import { Badge, Button, Input, Textarea, cn } from "@consinzo/ui";
import {
  AGENDA_KINDS,
  buildAgendaFromPreset,
  eventKindLabel,
  formatDuration,
  formatInZone,
  humanize,
  validateSchedule,
  type AgendaItem,
  type AgendaKind,
} from "@/lib/organizer/event-model";
import { api, downloadText, errorMessage, upsertEvent, type OrganizerEvent } from "./api";
import { useOrganizer } from "./context";
import { ConfirmDialog, Dialog, EmptyState, Field, IconButton, Panel, PanelHeader, Select, Spinner, ZonedDateTimeInput } from "./ui";

interface Milestone {
  label: string;
  at?: string;
  note?: string;
}

function icsDate(iso: string): string {
  return new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function icsText(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([,;])/g, "\\$1");
}

/** An iCalendar file with the event and each agenda item, for importing into any calendar. */
function buildIcs(event: OrganizerEvent): string {
  const location = [event.event.venue.name, event.event.venue.addressLine, event.event.venue.city].filter(Boolean).join(", ");
  const entries = [
    { id: "event", title: event.title, startsAt: event.startsAt, endsAt: event.endsAt, location, description: event.description },
    ...event.event.schedule.agenda.map((a) => ({
      id: a.id,
      title: `${event.title}: ${a.title}`,
      startsAt: a.startsAt,
      endsAt: a.endsAt ?? a.startsAt,
      location: a.location ?? location,
      description: [a.speaker, a.description].filter(Boolean).join(" · "),
    })),
  ];
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Consinzo//Organiser//EN"];
  for (const entry of entries) {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${event.slug}-${entry.id}@consinzo`,
      `DTSTAMP:${icsDate(new Date().toISOString())}`,
      `DTSTART:${icsDate(entry.startsAt)}`,
      `DTEND:${icsDate(entry.endsAt)}`,
      `SUMMARY:${icsText(entry.title)}`
    );
    if (entry.location) lines.push(`LOCATION:${icsText(entry.location)}`);
    if (entry.description) lines.push(`DESCRIPTION:${icsText(entry.description)}`);
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

export function SchedulePanel({ event }: { event: OrganizerEvent }) {
  const { notify, openEditor } = useOrganizer();
  const queryClient = useQueryClient();
  const zone = event.timezone ?? "UTC";
  const schedule = event.event.schedule;
  const [dialog, setDialog] = useState<
    { kind: "item"; item?: AgendaItem } | { kind: "delete"; item: AgendaItem } | { kind: "replace" } | null
  >(null);

  const issues = useMemo(
    () => validateSchedule({ startsAt: event.startsAt, endsAt: event.endsAt, schedule }),
    [event.startsAt, event.endsAt, schedule]
  );
  const issueByItem = useMemo(() => {
    const map = new Map<string, string>();
    for (const issue of issues) {
      if (issue.field.startsWith("agenda.")) map.set(issue.field.slice(7), issue.message);
    }
    return map;
  }, [issues]);

  const milestones: Milestone[] = [
    { label: "Registration opens", at: schedule.registrationOpensAt, note: "When published" },
    { label: "Registration closes", at: schedule.registrationClosesAt, note: "When the event ends" },
    ...(event.event.format !== "online" ? [{ label: "Check-in opens", at: schedule.checkInOpensAt, note: "Not set" }] : []),
    { label: "Event starts", at: event.startsAt },
    { label: "Event ends", at: event.endsAt },
    { label: "Results announced", at: schedule.resultsAt, note: "Not set" },
  ];
  const nowIso = new Date().toISOString();
  const nextMilestone = milestones.filter((m) => m.at && m.at > nowIso).sort((a, b) => a.at!.localeCompare(b.at!))[0];

  const days = useMemo(() => {
    const groups = new Map<string, AgendaItem[]>();
    for (const item of schedule.agenda) {
      const day = formatInZone(item.startsAt, zone, { weekday: "long", day: "numeric", month: "long" });
      groups.set(day, [...(groups.get(day) ?? []), item]);
    }
    return [...groups.entries()];
  }, [schedule.agenda, zone]);

  const saveAgenda = useMutation({
    mutationFn: (agenda: AgendaItem[]) =>
      api<{ contest: OrganizerEvent }>(`/api/v1/contests/${event.slug}`, {
        method: "PATCH",
        body: { event: { schedule: { ...schedule, agenda } } },
      }),
    onSuccess: ({ contest }) => {
      upsertEvent(queryClient, contest);
      notify("success", "Agenda saved.");
      setDialog(null);
    },
    onError: (err) => notify("error", errorMessage(err)),
  });

  function saveItem(item: AgendaItem) {
    const exists = schedule.agenda.some((a) => a.id === item.id);
    saveAgenda.mutate(exists ? schedule.agenda.map((a) => (a.id === item.id ? item : a)) : [...schedule.agenda, item]);
  }

  const suggested = () => buildAgendaFromPreset(event.event.kind, event.startsAt);

  return (
    <>
      <div className="grid gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
        <Panel className="h-fit">
          <PanelHeader
            title="Key dates"
            icon={<CalendarClock className="h-4 w-4 text-blue-700" />}
            description={`All times in ${zone.replace(/_/g, " ")}.`}
            actions={
              <Button size="sm" variant="outline" onClick={() => openEditor({ mode: "edit", slug: event.slug, step: "schedule" })}>
                <Pencil className="h-3.5 w-3.5" />
                Edit dates
              </Button>
            }
          />
          <ol className="px-5 py-4">
            {milestones.map((m, index) => {
              const past = Boolean(m.at && m.at <= nowIso);
              const next = m === nextMilestone;
              return (
                <li key={m.label} className="relative flex gap-3 pb-4 last:pb-0">
                  {index < milestones.length - 1 && <span className="absolute left-[5px] top-3 h-full w-px bg-zinc-200" aria-hidden />}
                  <span
                    className={cn(
                      "relative mt-1 h-[11px] w-[11px] shrink-0 rounded-full border-2",
                      next ? "border-blue-600 bg-blue-600" : past ? "border-zinc-500 bg-zinc-500" : "border-zinc-300 bg-white"
                    )}
                    aria-hidden
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-sm font-medium text-zinc-950">
                      {m.label}
                      {next && <Badge tone="blue">Next</Badge>}
                    </div>
                    <div className="text-xs text-zinc-600">{m.at ? formatInZone(m.at, zone, { dateStyle: "full", timeStyle: "short" }) : m.note}</div>
                  </div>
                </li>
              );
            })}
          </ol>
          <div className="border-t border-zinc-200 px-5 py-3 text-xs text-zinc-600">
            Runs for {formatDuration(event.startsAt, event.endsAt)}.
          </div>
        </Panel>

        <Panel>
          <PanelHeader
            title={`Agenda (${schedule.agenda.length})`}
            description="Sessions, breaks and ceremonies. Attendees see this on the event page."
            actions={
              <>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => downloadText(`${event.slug}.ics`, buildIcs(event), "text/calendar")}
                >
                  <Download className="h-3.5 w-3.5" />
                  Calendar file
                </Button>
                {schedule.agenda.length > 0 && (
                  <Button size="sm" variant="outline" onClick={() => setDialog({ kind: "replace" })}>
                    <Wand2 className="h-3.5 w-3.5" />
                    Reset to suggested
                  </Button>
                )}
                <Button size="sm" onClick={() => setDialog({ kind: "item" })}>
                  <Plus className="h-3.5 w-3.5" />
                  Add item
                </Button>
              </>
            }
          />

          {issues.filter((i) => !i.field.startsWith("agenda.")).length > 0 && (
            <ul className="space-y-1 border-b border-zinc-200 bg-amber-50 px-5 py-3 text-xs text-zinc-800">
              {issues
                .filter((i) => !i.field.startsWith("agenda."))
                .map((issue) => (
                  <li key={issue.field + issue.message}>{issue.message}</li>
                ))}
            </ul>
          )}

          {schedule.agenda.length === 0 ? (
            <EmptyState
              icon={<CalendarClock className="h-7 w-7" />}
              title="No agenda yet"
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  <Button size="sm" variant="outline" disabled={saveAgenda.isPending} onClick={() => saveAgenda.mutate(suggested())}>
                    <Wand2 className="h-3.5 w-3.5" />
                    Use the suggested {eventKindLabel(event.event.kind).toLowerCase()} agenda
                  </Button>
                  <Button size="sm" onClick={() => setDialog({ kind: "item" })}>
                    <Plus className="h-3.5 w-3.5" />
                    Add item
                  </Button>
                </div>
              }
            >
              Tell attendees what happens when: check-in, opening, sessions, breaks, judging and awards.
            </EmptyState>
          ) : (
            <div className="divide-y divide-zinc-200">
              {days.map(([day, items]) => (
                <section key={day} className="px-5 py-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-600">{day}</h3>
                  <ul className="mt-2 space-y-2">
                    {items.map((item) => {
                      const warning = issueByItem.get(item.id);
                      return (
                        <li key={item.id} className="flex items-start gap-3 rounded-lg border border-zinc-200 px-3.5 py-2.5">
                          <div className="w-24 shrink-0 pt-0.5 text-xs tabular-nums text-zinc-700">
                            <div className="font-medium text-zinc-950">{formatInZone(item.startsAt, zone, { timeStyle: "short" })}</div>
                            {item.endsAt && <div>to {formatInZone(item.endsAt, zone, { timeStyle: "short" })}</div>}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-medium text-zinc-950">{item.title}</span>
                              <Badge tone="neutral">{humanize(item.kind)}</Badge>
                              {item.endsAt && <span className="text-xs text-zinc-500">{formatDuration(item.startsAt, item.endsAt)}</span>}
                            </div>
                            {(item.location || item.speaker) && (
                              <div className="mt-0.5 text-xs text-zinc-600">{[item.location, item.speaker].filter(Boolean).join(" · ")}</div>
                            )}
                            {item.description && <p className="mt-1 text-xs text-zinc-600">{item.description}</p>}
                            {warning && <p className="mt-1 text-xs text-amber-600">{warning}</p>}
                          </div>
                          <div className="flex shrink-0">
                            <IconButton label={`Edit ${item.title}`} onClick={() => setDialog({ kind: "item", item })}>
                              <Pencil className="h-4 w-4" />
                            </IconButton>
                            <IconButton
                              label={`Delete ${item.title}`}
                              className="text-red-600 hover:bg-red-50"
                              onClick={() => setDialog({ kind: "delete", item })}
                            >
                              <Trash2 className="h-4 w-4" />
                            </IconButton>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </Panel>
      </div>

      {dialog?.kind === "item" && (
        <AgendaItemDialog
          event={event}
          item={dialog.item}
          busy={saveAgenda.isPending}
          onClose={() => setDialog(null)}
          onSave={saveItem}
        />
      )}
      {dialog?.kind === "delete" && (
        <ConfirmDialog
          title={`Delete "${dialog.item.title}"?`}
          confirmLabel="Delete item"
          danger
          busy={saveAgenda.isPending}
          onClose={() => setDialog(null)}
          onConfirm={() => saveAgenda.mutate(schedule.agenda.filter((a) => a.id !== dialog.item.id))}
        >
          It is removed from the agenda attendees see.
        </ConfirmDialog>
      )}
      {dialog?.kind === "replace" && (
        <ConfirmDialog
          title="Replace the agenda?"
          confirmLabel="Replace agenda"
          danger
          busy={saveAgenda.isPending}
          onClose={() => setDialog(null)}
          onConfirm={() => saveAgenda.mutate(suggested())}
        >
          Your {schedule.agenda.length} agenda {schedule.agenda.length === 1 ? "item is" : "items are"} replaced with the
          suggested {eventKindLabel(event.event.kind).toLowerCase()} agenda, starting at the event start time.
        </ConfirmDialog>
      )}
    </>
  );
}

function AgendaItemDialog({
  event,
  item,
  busy,
  onClose,
  onSave,
}: {
  event: OrganizerEvent;
  item?: AgendaItem;
  busy: boolean;
  onClose: () => void;
  onSave: (item: AgendaItem) => void;
}) {
  const zone = event.timezone ?? "UTC";
  // A new item starts where the last one ended, so a run of sessions is quick to enter.
  const lastEnd = event.event.schedule.agenda.reduce<string>((latest, a) => {
    const end = a.endsAt ?? a.startsAt;
    return end > latest ? end : latest;
  }, event.startsAt);
  const [form, setForm] = useState<AgendaItem>(
    () =>
      item ?? {
        id: `ag_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
        title: "",
        kind: "talk",
        startsAt: lastEnd,
        endsAt: new Date(Date.parse(lastEnd) + 3_600_000).toISOString(),
      }
  );
  const [formError, setFormError] = useState<string | null>(null);
  const set = <K extends keyof AgendaItem>(key: K, value: AgendaItem[K]) => setForm((f) => ({ ...f, [key]: value }));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (form.title.trim().length < 2) return setFormError("Give the item a title.");
    if (!form.startsAt) return setFormError("Choose when it starts.");
    if (form.endsAt && form.endsAt <= form.startsAt) return setFormError("It must end after it starts.");
    setFormError(null);
    onSave({ ...form, title: form.title.trim() });
  }

  return (
    <Dialog
      title={item ? "Edit agenda item" : "Add agenda item"}
      description={`Times are in ${zone.replace(/_/g, " ")}.`}
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Close
          </Button>
          <Button type="submit" form="agenda-form" disabled={busy}>
            {busy && <Spinner className="h-3.5 w-3.5" />}
            {item ? "Save changes" : "Add item"}
          </Button>
        </>
      }
    >
      <form id="agenda-form" onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        {formError && (
          <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-zinc-800 sm:col-span-2">
            {formError}
          </p>
        )}
        <Field label="Title" required className="sm:col-span-2">
          <Input value={form.title} maxLength={160} onChange={(e) => set("title", e.target.value)} placeholder="Opening ceremony" data-autofocus />
        </Field>
        <Field label="Starts" required>
          <ZonedDateTimeInput value={form.startsAt} onChange={(iso) => iso && set("startsAt", iso)} timeZone={zone} />
        </Field>
        <Field label="Ends" hint="Optional.">
          <ZonedDateTimeInput value={form.endsAt} onChange={(iso) => set("endsAt", iso)} timeZone={zone} />
        </Field>
        <Field label="Kind">
          <Select value={form.kind} onChange={(e) => set("kind", e.target.value as AgendaKind)}>
            {AGENDA_KINDS.map((kind) => (
              <option key={kind} value={kind}>
                {humanize(kind)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Room or track">
          <Input value={form.location ?? ""} maxLength={160} onChange={(e) => set("location", e.target.value)} placeholder="Main hall" />
        </Field>
        <Field label="Speaker or host" className="sm:col-span-2">
          <Input value={form.speaker ?? ""} maxLength={160} onChange={(e) => set("speaker", e.target.value)} />
        </Field>
        <Field label="Details" className="sm:col-span-2">
          <Textarea rows={3} maxLength={1000} value={form.description ?? ""} onChange={(e) => set("description", e.target.value)} />
        </Field>
      </form>
    </Dialog>
  );
}
