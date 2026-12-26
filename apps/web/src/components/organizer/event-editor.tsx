"use client";

import React, { useDeferredValue, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Check, CircleAlert, Search } from "lucide-react";
import { Badge, Button, Input, Textarea, cn } from "@consinzo/ui";
import {
  EVENT_FORMATS,
  EVENT_KINDS,
  EVENT_KIND_PRESETS,
  REGISTRATION_MODES,
  buildAgendaFromPreset,
  formatDuration,
  formatInZone,
  humanize,
  isValidTimeZone,
  slugify,
  validateSchedule,
  type EventFormat,
  type EventKind,
  type EventVenue,
  type RegistrationMode,
} from "@/lib/organizer/event-model";
import { CHALLENGES_KEY, api, errorMessage, upsertEvent, type ChallengeOption, type OrganizerEvent } from "./api";
import { useOrganizer } from "./context";
import { Field, Panel, Select, Spinner, ZonedDateTimeInput } from "./ui";

const STEPS = [
  { id: "basics", label: "Basics" },
  { id: "format", label: "Format and venue" },
  { id: "schedule", label: "Schedule" },
  { id: "registration", label: "Registration" },
  { id: "challenges", label: "Challenges" },
  { id: "rules", label: "Rules" },
  { id: "review", label: "Review" },
] as const;
type StepId = (typeof STEPS)[number]["id"];

interface FormState {
  title: string;
  slug: string;
  organizationName: string;
  contestType: OrganizerEvent["contestType"];
  description: string;
  visibility: OrganizerEvent["visibility"];
  kind: EventKind;
  format: EventFormat;
  venue: EventVenue;
  timezone: string;
  startsAt: string;
  endsAt: string;
  registrationOpensAt?: string;
  registrationClosesAt?: string;
  checkInOpensAt?: string;
  resultsAt?: string;
  registrationMode: RegistrationMode;
  capacity: string;
  entryFee: string;
  minTeamSize: number;
  maxTeamSize: number;
  eligibility: string;
  challengeSlugs: string[];
  scoringMethod: NonNullable<OrganizerEvent["scoringMethod"]>;
  rules: string;
  plagiarismCheckEnabled: boolean;
  similarityThreshold: number;
  lockSolutionsDuringContest: boolean;
  blockCopyPaste: boolean;
  freezeMinutesBeforeEnd: number;
  internalNotes: string;
}

const DEFAULT_RULES =
  "All submissions are evaluated against hidden test suites inside the event window. Copying another entrant's code or viewing reference solutions during the event leads to disqualification.";

function browserTimeZone(): string {
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    // Some browsers still report the retired name for India.
    return zone === "Asia/Calcutta" ? "Asia/Kolkata" : zone;
  } catch {
    return "UTC";
  }
}

function timeZoneOptions(current: string): string[] {
  let zones: string[];
  try {
    zones = (Intl as unknown as { supportedValuesOf?: (key: string) => string[] }).supportedValuesOf?.("timeZone") ?? [];
  } catch {
    zones = [];
  }
  if (zones.length === 0) {
    zones = ["UTC", "Asia/Kolkata", "Asia/Singapore", "Asia/Dubai", "Europe/London", "Europe/Berlin", "America/New_York", "America/Los_Angeles"];
  }
  return [...new Set(["UTC", current, ...zones])].filter(isValidTimeZone);
}

function initialState(event: OrganizerEvent | undefined): FormState {
  if (event) {
    const fairPlay = event.fairPlay;
    return {
      title: event.title,
      slug: event.slug,
      organizationName: event.organizationName ?? "",
      contestType: event.contestType,
      description: event.description,
      visibility: event.visibility,
      kind: event.event.kind,
      format: event.event.format,
      venue: { ...event.event.venue },
      timezone: event.timezone ?? "UTC",
      startsAt: event.startsAt,
      endsAt: event.endsAt,
      registrationOpensAt: event.event.schedule.registrationOpensAt,
      registrationClosesAt: event.event.schedule.registrationClosesAt,
      checkInOpensAt: event.event.schedule.checkInOpensAt,
      resultsAt: event.event.schedule.resultsAt,
      registrationMode: event.event.registrationMode,
      capacity: event.event.capacity === undefined ? "" : String(event.event.capacity),
      entryFee: event.event.entryFee ? String(event.event.entryFee) : "",
      minTeamSize: event.minTeamSize ?? 1,
      maxTeamSize: event.maxTeamSize ?? 4,
      eligibility: event.eligibility ?? "",
      challengeSlugs: event.challengeSlugs,
      scoringMethod: event.scoringMethod ?? "points",
      rules: event.rules ?? "",
      plagiarismCheckEnabled: fairPlay?.plagiarismCheckEnabled ?? true,
      similarityThreshold: fairPlay?.similarityThreshold ?? 78,
      lockSolutionsDuringContest: fairPlay?.lockSolutionsDuringContest ?? true,
      blockCopyPaste: fairPlay?.blockCopyPaste ?? true,
      freezeMinutesBeforeEnd: fairPlay?.freezeMinutesBeforeEnd ?? 0,
      internalNotes: event.event.internalNotes ?? "",
    };
  }
  const preset = EVENT_KIND_PRESETS.contest;
  const start = new Date(Date.now() + 7 * 86_400_000);
  start.setMinutes(0, 0, 0);
  return {
    title: "",
    slug: "",
    organizationName: "",
    contestType: preset.defaultCategory,
    description: "",
    visibility: "public",
    kind: "contest",
    format: preset.defaultFormat,
    venue: {},
    timezone: browserTimeZone(),
    startsAt: start.toISOString(),
    endsAt: new Date(start.getTime() + preset.defaultDurationHours * 3_600_000).toISOString(),
    registrationMode: "open",
    capacity: "",
    entryFee: "",
    minTeamSize: preset.minTeamSize,
    maxTeamSize: preset.maxTeamSize,
    eligibility: "Open to all registered developers",
    challengeSlugs: [],
    scoringMethod: "points",
    rules: DEFAULT_RULES,
    plagiarismCheckEnabled: true,
    similarityThreshold: 78,
    lockSolutionsDuringContest: true,
    blockCopyPaste: true,
    freezeMinutesBeforeEnd: 0,
    internalNotes: "",
  };
}

function isUrl(value: string | undefined): boolean {
  return !value || /^https?:\/\/[^\s]+$/i.test(value.trim());
}

/** Problems per step. An empty list means the step is ready to publish. */
function findIssues(form: FormState): Record<StepId, string[]> {
  const preset = EVENT_KIND_PRESETS[form.kind];
  const issues: Record<StepId, string[]> = {
    basics: [],
    format: [],
    schedule: [],
    registration: [],
    challenges: [],
    rules: [],
    review: [],
  };
  if (form.title.trim().length < 4) issues.basics.push("Give the event a name of at least 4 characters.");
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug) || form.slug.length < 3) {
    issues.basics.push("The URL slug needs at least 3 lowercase letters or numbers, separated by single hyphens.");
  }
  if (form.description.trim().length < 10) issues.basics.push("Describe the event in at least 10 characters.");

  if (form.format !== "online" && !form.venue.name?.trim() && !form.venue.city?.trim() && !form.venue.addressLine?.trim()) {
    issues.format.push("An in-person event needs a venue name, address or city.");
  }
  if (!isUrl(form.venue.mapUrl)) issues.format.push("The map link must start with http:// or https://.");
  if (!isUrl(form.venue.onlineUrl)) issues.format.push("The online link must start with http:// or https://.");

  for (const issue of validateSchedule({
    startsAt: form.startsAt,
    endsAt: form.endsAt,
    schedule: {
      registrationOpensAt: form.registrationOpensAt,
      registrationClosesAt: form.registrationClosesAt,
      checkInOpensAt: form.checkInOpensAt,
      resultsAt: form.resultsAt,
      agenda: [],
    },
  })) {
    if (issue.level === "error") issues.schedule.push(issue.message);
  }

  if (form.capacity && !(Number(form.capacity) >= 1)) issues.registration.push("Capacity must be 1 or more, or left empty for no limit.");
  if (form.entryFee && !(Number(form.entryFee) >= 0)) issues.registration.push("The entry fee cannot be negative.");
  if (form.minTeamSize > form.maxTeamSize) issues.registration.push("Minimum team size cannot be larger than the maximum.");

  if (preset.requiresChallenges && form.challengeSlugs.length === 0) {
    issues.challenges.push(`A ${preset.label.toLowerCase()} needs at least one challenge.`);
  }
  return issues;
}

export function EventEditor({
  event,
  initialStep = "basics",
  onClose,
  onSaved,
}: {
  /** The event to edit. Leave out to create one. */
  event?: OrganizerEvent;
  /** The section to open on, for links such as "Edit dates". */
  initialStep?: StepId;
  onClose: () => void;
  onSaved: (event: OrganizerEvent, created: boolean) => void;
}) {
  const { notify } = useOrganizer();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<FormState>(() => initialState(event));
  const [step, setStep] = useState<StepId>(initialStep);
  const [slugEdited, setSlugEdited] = useState(Boolean(event));
  const [seedAgenda, setSeedAgenda] = useState(!event);
  const [showAllIssues, setShowAllIssues] = useState(false);

  const preset = EVENT_KIND_PRESETS[form.kind];
  const issues = useMemo(() => findIssues(form), [form]);
  const blockers = useMemo(() => Object.values(issues).flat(), [issues]);
  const zones = useMemo(() => timeZoneOptions(form.timezone), [form.timezone]);
  // Mirrors the server rule: scoring inputs are fixed once people are competing.
  const underway = Boolean(
    event &&
      (event.status ?? "published") === "published" &&
      Date.parse(event.startsAt) <= Date.now() &&
      event.participantCount > 0
  );

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));
  const setVenue = (key: keyof EventVenue, value: string) =>
    setForm((f) => ({ ...f, venue: { ...f.venue, [key]: value } }));

  function chooseKind(kind: EventKind) {
    const next = EVENT_KIND_PRESETS[kind];
    setForm((f) => {
      if (event) return { ...f, kind };
      // On a new event, picking a type fills in sensible defaults for it.
      return {
        ...f,
        kind,
        format: next.defaultFormat,
        contestType: next.defaultCategory,
        minTeamSize: next.minTeamSize,
        maxTeamSize: next.maxTeamSize,
        endsAt: new Date(Date.parse(f.startsAt) + next.defaultDurationHours * 3_600_000).toISOString(),
      };
    });
  }

  function changeStart(iso: string | undefined) {
    if (!iso) return;
    setForm((f) => {
      // Moving the start keeps the event the same length.
      const length = Date.parse(f.endsAt) - Date.parse(f.startsAt);
      return {
        ...f,
        startsAt: iso,
        endsAt: Number.isFinite(length) && length > 0 ? new Date(Date.parse(iso) + length).toISOString() : f.endsAt,
      };
    });
  }

  const save = useMutation({
    mutationFn: async (status: "draft" | "published" | undefined) => {
      const schedule = {
        ...(event?.event.schedule ?? { agenda: [] }),
        registrationOpensAt: form.registrationOpensAt ?? null,
        registrationClosesAt: form.registrationClosesAt ?? null,
        checkInOpensAt: form.checkInOpensAt ?? null,
        resultsAt: form.resultsAt ?? null,
      };
      if (!event && seedAgenda) schedule.agenda = buildAgendaFromPreset(form.kind, form.startsAt);
      const body = {
        title: form.title.trim(),
        description: form.description.trim(),
        contestType: form.contestType,
        visibility: form.visibility,
        organizationName: form.organizationName.trim(),
        timezone: form.timezone,
        minTeamSize: form.minTeamSize,
        maxTeamSize: form.maxTeamSize,
        eligibility: form.eligibility.trim(),
        rules: form.rules.trim(),
        scoringMethod: form.scoringMethod,
        fairPlay: {
          plagiarismCheckEnabled: form.plagiarismCheckEnabled,
          similarityThreshold: form.similarityThreshold,
          lockSolutionsDuringContest: form.lockSolutionsDuringContest,
          blockCopyPaste: form.blockCopyPaste,
          freezeMinutesBeforeEnd: form.freezeMinutesBeforeEnd,
        },
        startsAt: form.startsAt,
        endsAt: form.endsAt,
        challengeSlugs: form.challengeSlugs,
        event: {
          kind: form.kind,
          format: form.format,
          registrationMode: form.registrationMode,
          capacity: form.capacity ? Number(form.capacity) : null,
          entryFee: form.entryFee ? Number(form.entryFee) : null,
          venue: form.venue,
          schedule,
          internalNotes: form.internalNotes,
        },
      };
      if (event) {
        return api<{ contest: OrganizerEvent }>(`/api/v1/contests/${event.slug}`, {
          method: "PATCH",
          body: status && status !== event.status ? { ...body, status } : body,
        });
      }
      return api<{ contest: OrganizerEvent }>("/api/v1/contests", {
        method: "POST",
        body: { ...body, slug: form.slug, status: status ?? "draft" },
      });
    },
    onSuccess: ({ contest }) => {
      upsertEvent(queryClient, contest);
      notify(
        "success",
        event ? `Saved ${contest.title}.` : `Created ${contest.title} as ${contest.status === "draft" ? "a draft" : "published"}.`
      );
      onSaved(contest, !event);
    },
    onError: (err) => notify("error", errorMessage(err)),
  });

  function submit(status: "draft" | "published" | undefined) {
    const willBePublic = status === "published" || (status === undefined && event?.status === "published");
    // A draft only needs enough to be saved; publishing needs every step complete.
    const required = willBePublic ? blockers : [...issues.basics, ...issues.schedule.slice(0, 1)];
    if (required.length > 0) {
      setShowAllIssues(true);
      const firstBad = STEPS.find((s) => issues[s.id].length > 0);
      if (firstBad) setStep(firstBad.id);
      notify("error", required[0]!);
      return;
    }
    save.mutate(status);
  }

  const stepIndex = STEPS.findIndex((s) => s.id === step);
  const shownIssues = showAllIssues || step === "review" ? issues[step] : [];

  return (
    <Panel>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 px-5 py-4">
        <div className="flex min-w-0 items-center gap-3">
          <Button variant="ghost" size="sm" onClick={onClose}>
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </Button>
          <h2 className="truncate text-base font-semibold text-zinc-950">
            {event ? `Edit ${event.title}` : "New event"}
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {event ? (
            <>
              {event.status === "draft" && (
                <Button variant="outline" size="sm" disabled={save.isPending} onClick={() => submit("published")}>
                  Save and publish
                </Button>
              )}
              <Button size="sm" disabled={save.isPending} onClick={() => submit(undefined)}>
                {save.isPending && <Spinner className="h-3.5 w-3.5" />}
                Save changes
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" size="sm" disabled={save.isPending} onClick={() => submit("draft")}>
                Save as draft
              </Button>
              <Button size="sm" disabled={save.isPending} onClick={() => submit("published")}>
                {save.isPending && <Spinner className="h-3.5 w-3.5" />}
                Publish
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-[220px_minmax(0,1fr)]">
        <nav aria-label="Event sections" className="flex gap-1 overflow-x-auto border-b border-zinc-200 p-3 lg:flex-col lg:border-b-0 lg:border-r">
          {STEPS.map((s, index) => {
            const count = s.id === "review" ? blockers.length : issues[s.id].length;
            return (
              <button
                key={s.id}
                type="button"
                aria-current={step === s.id ? "step" : undefined}
                onClick={() => setStep(s.id)}
                className={cn(
                  "flex shrink-0 cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-left text-sm",
                  step === s.id ? "bg-zinc-100 font-medium text-zinc-950" : "text-zinc-600 hover:bg-zinc-50"
                )}
              >
                <span className="font-mono text-xs text-zinc-500">{index + 1}</span>
                <span className="flex-1 whitespace-nowrap">{s.label}</span>
                {count > 0 ? (
                  <CircleAlert className="h-3.5 w-3.5 text-amber-600" aria-label={`${count} to fix`} />
                ) : (
                  <Check className="h-3.5 w-3.5 text-emerald-600" aria-label="Complete" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="min-w-0 space-y-5 p-5">
          {underway && (
            <div className="rounded-md border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-zinc-800">
              This event is underway with participants. Its start time, challenges and scoring method are locked;
              everything else can still be edited.
            </div>
          )}
          {shownIssues.length > 0 && step !== "review" && (
            <ul className="space-y-1 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-zinc-800">
              {shownIssues.map((issue) => (
                <li key={issue}>{issue}</li>
              ))}
            </ul>
          )}

          {step === "basics" && (
            <div className="space-y-5">
              <fieldset>
                <legend className="mb-2 text-xs font-medium text-zinc-700">Event type</legend>
                <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                  {EVENT_KINDS.map((kind) => {
                    const p = EVENT_KIND_PRESETS[kind];
                    const active = form.kind === kind;
                    return (
                      <label
                        key={kind}
                        className={cn(
                          "cursor-pointer rounded-lg border px-3 py-2.5",
                          active ? "border-blue-600 bg-blue-50" : "border-zinc-200 hover:bg-zinc-50"
                        )}
                      >
                        <input
                          type="radio"
                          name="event-kind"
                          className="sr-only"
                          checked={active}
                          onChange={() => chooseKind(kind)}
                        />
                        <span className="block text-sm font-medium text-zinc-950">{p.label}</span>
                        <span className="mt-0.5 block text-xs text-zinc-600">{p.summary}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Event name" required>
                  <Input
                    value={form.title}
                    maxLength={120}
                    onChange={(e) => {
                      const title = e.target.value;
                      setForm((f) => ({ ...f, title, slug: slugEdited ? f.slug : slugify(title) }));
                    }}
                    placeholder="Spring Hack 2026"
                  />
                </Field>
                <Field
                  label="URL slug"
                  required
                  hint={event ? "The slug cannot change after the event is created." : "Used in links. Lowercase letters, numbers and hyphens."}
                >
                  <Input
                    value={form.slug}
                    disabled={Boolean(event)}
                    maxLength={80}
                    onChange={(e) => {
                      setSlugEdited(true);
                      set("slug", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"));
                    }}
                    placeholder="spring-hack-2026"
                    className="font-mono"
                  />
                </Field>
                <Field label="Organised by">
                  <Input
                    value={form.organizationName}
                    maxLength={100}
                    onChange={(e) => set("organizationName", e.target.value)}
                    placeholder="Your college, company or community"
                  />
                </Field>
                <Field label="Category">
                  <Select value={form.contestType} onChange={(e) => set("contestType", e.target.value as FormState["contestType"])}>
                    <option value="coding">Coding</option>
                    <option value="security">Security</option>
                    <option value="university">University</option>
                    <option value="sponsored">Sponsored</option>
                  </Select>
                </Field>
                <Field label="Description" required className="sm:col-span-2" hint={`${form.description.length} / 4000`}>
                  <Textarea
                    rows={4}
                    maxLength={4000}
                    value={form.description}
                    onChange={(e) => set("description", e.target.value)}
                    placeholder="What is this event, who is it for, and what will people do?"
                  />
                </Field>
                <Field label="Visibility" hint="Private events are shown with an invite-only label.">
                  <Select value={form.visibility} onChange={(e) => set("visibility", e.target.value as FormState["visibility"])}>
                    <option value="public">Public</option>
                    <option value="private">Private</option>
                  </Select>
                </Field>
              </div>
            </div>
          )}

          {step === "format" && (
            <div className="space-y-5">
              <fieldset>
                <legend className="mb-2 text-xs font-medium text-zinc-700">Where it happens</legend>
                <div className="flex flex-wrap gap-2">
                  {EVENT_FORMATS.map((format) => (
                    <label
                      key={format}
                      className={cn(
                        "cursor-pointer rounded-md border px-3.5 py-2 text-sm",
                        form.format === format ? "border-blue-600 bg-blue-50 font-medium text-zinc-950" : "border-zinc-200 text-zinc-700 hover:bg-zinc-50"
                      )}
                    >
                      <input
                        type="radio"
                        name="event-format"
                        className="sr-only"
                        checked={form.format === format}
                        onChange={() => set("format", format)}
                      />
                      {humanize(format)}
                    </label>
                  ))}
                </div>
              </fieldset>

              {form.format !== "online" && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Venue name" required>
                    <Input value={form.venue.name ?? ""} onChange={(e) => setVenue("name", e.target.value)} placeholder="Innovation Hall" />
                  </Field>
                  <Field label="Room or floor">
                    <Input value={form.venue.room ?? ""} onChange={(e) => setVenue("room", e.target.value)} placeholder="Auditorium 2, 3rd floor" />
                  </Field>
                  <Field label="Address" className="sm:col-span-2">
                    <Input value={form.venue.addressLine ?? ""} onChange={(e) => setVenue("addressLine", e.target.value)} placeholder="Street and area" />
                  </Field>
                  <Field label="City">
                    <Input value={form.venue.city ?? ""} onChange={(e) => setVenue("city", e.target.value)} />
                  </Field>
                  <Field label="State or region">
                    <Input value={form.venue.region ?? ""} onChange={(e) => setVenue("region", e.target.value)} />
                  </Field>
                  <Field label="Country">
                    <Input value={form.venue.country ?? ""} onChange={(e) => setVenue("country", e.target.value)} />
                  </Field>
                  <Field label="Map link" error={isUrl(form.venue.mapUrl) ? undefined : "Start the link with https://"}>
                    <Input
                      type="url"
                      value={form.venue.mapUrl ?? ""}
                      onChange={(e) => setVenue("mapUrl", e.target.value)}
                      placeholder="https://maps.google.com/..."
                    />
                  </Field>
                  <Field
                    label="Arrival notes"
                    className="sm:col-span-2"
                    hint="Shown to attendees: what to bring, which gate, parking, ID checks."
                  >
                    <Textarea rows={3} maxLength={1000} value={form.venue.arrivalNotes ?? ""} onChange={(e) => setVenue("arrivalNotes", e.target.value)} />
                  </Field>
                </div>
              )}

              {form.format !== "offline" && (
                <Field
                  label="Online link"
                  hint="Stream or meeting link for remote attendees. Leave empty if everything happens on Consinzo."
                  error={isUrl(form.venue.onlineUrl) ? undefined : "Start the link with https://"}
                >
                  <Input
                    type="url"
                    value={form.venue.onlineUrl ?? ""}
                    onChange={(e) => setVenue("onlineUrl", e.target.value)}
                    placeholder="https://meet.example.com/your-event"
                  />
                </Field>
              )}
            </div>
          )}

          {step === "schedule" && (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Time zone" hint="Every time on this page is in this zone.">
                  <Select value={form.timezone} onChange={(e) => set("timezone", e.target.value)}>
                    {zones.map((zone) => (
                      <option key={zone} value={zone}>
                        {zone.replace(/_/g, " ")}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Starts" required hint={underway ? "Locked while the event is underway." : undefined}>
                  <ZonedDateTimeInput value={form.startsAt} onChange={changeStart} timeZone={form.timezone} disabled={underway} />
                </Field>
                <Field label="Ends" required hint={formatDuration(form.startsAt, form.endsAt) ? `Runs for ${formatDuration(form.startsAt, form.endsAt)}` : undefined}>
                  <ZonedDateTimeInput
                    value={form.endsAt}
                    onChange={(iso) => iso && set("endsAt", iso)}
                    timeZone={form.timezone}
                  />
                </Field>
              </div>

              <div className="grid gap-4 border-t border-zinc-200 pt-5 sm:grid-cols-2">
                <Field label="Registration opens" hint="Leave empty to open as soon as the event is published.">
                  <ZonedDateTimeInput
                    value={form.registrationOpensAt}
                    onChange={(iso) => set("registrationOpensAt", iso)}
                    timeZone={form.timezone}
                  />
                </Field>
                <Field label="Registration closes" hint="Leave empty to keep it open until the event ends.">
                  <ZonedDateTimeInput
                    value={form.registrationClosesAt}
                    onChange={(iso) => set("registrationClosesAt", iso)}
                    timeZone={form.timezone}
                  />
                </Field>
                {form.format !== "online" && (
                  <Field label="Check-in opens" hint="When the registration desk starts admitting people.">
                    <ZonedDateTimeInput
                      value={form.checkInOpensAt}
                      onChange={(iso) => set("checkInOpensAt", iso)}
                      timeZone={form.timezone}
                    />
                  </Field>
                )}
                <Field label="Results announced" hint="When winners are published.">
                  <ZonedDateTimeInput value={form.resultsAt} onChange={(iso) => set("resultsAt", iso)} timeZone={form.timezone} />
                </Field>
              </div>

              {!event && (
                <label className="flex cursor-pointer items-start gap-2.5 rounded-md border border-zinc-200 px-3.5 py-3 text-sm text-zinc-800">
                  <input type="checkbox" className="mt-0.5" checked={seedAgenda} onChange={(e) => setSeedAgenda(e.target.checked)} />
                  <span>
                    Start with a suggested agenda for a {preset.label.toLowerCase()}
                    <span className="mt-0.5 block text-xs text-zinc-600">
                      {preset.agendaTemplate.map((a) => a.title).join(" → ")}. You can change it in the Schedule tab.
                    </span>
                  </span>
                </label>
              )}
            </div>
          )}

          {step === "registration" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Who can register">
                <Select value={form.registrationMode} onChange={(e) => set("registrationMode", e.target.value as RegistrationMode)}>
                  {REGISTRATION_MODES.map((mode) => (
                    <option key={mode} value={mode}>
                      {humanize(mode)}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field
                label="Capacity"
                hint="Maximum confirmed attendees. Extra sign-ups join the waitlist. Leave empty for no limit."
              >
                <Input type="number" min={1} inputMode="numeric" value={form.capacity} onChange={(e) => set("capacity", e.target.value)} placeholder="No limit" />
              </Field>
              <Field label="Entry fee" hint="Per attendee, in the prize currency. Leave empty if the event is free.">
                <Input type="number" min={0} step="any" inputMode="decimal" value={form.entryFee} onChange={(e) => set("entryFee", e.target.value)} placeholder="Free" />
              </Field>
              <Field label="Eligibility">
                <Input value={form.eligibility} maxLength={500} onChange={(e) => set("eligibility", e.target.value)} placeholder="Open to all registered developers" />
              </Field>
              <Field label="Minimum team size">
                <Input type="number" min={1} max={20} value={form.minTeamSize} onChange={(e) => set("minTeamSize", Math.max(1, Number(e.target.value) || 1))} />
              </Field>
              <Field label="Maximum team size" hint="Set both to 1 for a solo event.">
                <Input type="number" min={1} max={20} value={form.maxTeamSize} onChange={(e) => set("maxTeamSize", Math.max(1, Number(e.target.value) || 1))} />
              </Field>
            </div>
          )}

          {step === "challenges" && (
            <ChallengePicker
              selected={form.challengeSlugs}
              onChange={(slugs) => set("challengeSlugs", slugs)}
              required={preset.requiresChallenges}
              kindLabel={preset.label}
              locked={underway}
            />
          )}

          {step === "rules" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Scoring method" hint={underway ? "Locked while the event is underway." : undefined}>
                <Select value={form.scoringMethod} disabled={underway} onChange={(e) => set("scoringMethod", e.target.value as FormState["scoringMethod"])}>
                  <option value="points">Cumulative points</option>
                  <option value="icpc-penalty">ICPC-style: solved count, then time penalty</option>
                </Select>
              </Field>
              <Field label="Freeze leaderboard before the end" hint="Minutes. 0 keeps it live until the end.">
                <Input
                  type="number"
                  min={0}
                  max={720}
                  value={form.freezeMinutesBeforeEnd}
                  onChange={(e) => set("freezeMinutesBeforeEnd", Math.min(720, Math.max(0, Number(e.target.value) || 0)))}
                />
              </Field>
              <Field label={`Similarity threshold (${form.similarityThreshold}%)`} hint="Pairs of submissions at or above this are flagged for review.">
                <input
                  type="range"
                  min={50}
                  max={99}
                  value={form.similarityThreshold}
                  onChange={(e) => set("similarityThreshold", Number(e.target.value))}
                  className="h-9 w-full"
                />
              </Field>
              <div className="space-y-2 sm:col-span-2">
                {(
                  [
                    ["plagiarismCheckEnabled", "Scan submissions for copied code"],
                    ["lockSolutionsDuringContest", "Lock reference solutions for entrants while the event is live"],
                    ["blockCopyPaste", "Block copy, cut, paste and drag-drop in the editor while the event is live"],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="flex cursor-pointer items-center gap-2.5 rounded-md border border-zinc-200 px-3.5 py-2.5 text-sm text-zinc-800">
                    <input type="checkbox" checked={form[key]} onChange={(e) => set(key, e.target.checked)} />
                    {label}
                  </label>
                ))}
              </div>
              <Field label="Rules and code of conduct" className="sm:col-span-2" hint="Shown to participants.">
                <Textarea rows={6} maxLength={8000} value={form.rules} onChange={(e) => set("rules", e.target.value)} />
              </Field>
              <Field label="Internal notes" className="sm:col-span-2" hint="Only organisers see this. Budget, contacts, logistics.">
                <Textarea rows={3} maxLength={4000} value={form.internalNotes} onChange={(e) => set("internalNotes", e.target.value)} />
              </Field>
            </div>
          )}

          {step === "review" && (
            <div className="space-y-4">
              {blockers.length > 0 ? (
                <div className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3">
                  <p className="text-sm font-medium text-zinc-950">
                    {blockers.length} {blockers.length === 1 ? "thing" : "things"} to fix before publishing
                  </p>
                  <ul className="mt-2 space-y-1.5">
                    {STEPS.filter((s) => issues[s.id].length > 0).flatMap((s) =>
                      issues[s.id].map((issue) => (
                        <li key={`${s.id}-${issue}`} className="flex items-start justify-between gap-3 text-xs text-zinc-800">
                          <span>{issue}</span>
                          <button type="button" onClick={() => setStep(s.id)} className="shrink-0 cursor-pointer font-medium text-blue-700 hover:underline">
                            Fix in {s.label}
                          </button>
                        </li>
                      ))
                    )}
                  </ul>
                </div>
              ) : (
                <div className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-zinc-900">
                  <Check className="h-4 w-4 text-emerald-600" />
                  Everything needed to publish is filled in.
                </div>
              )}

              <dl className="grid gap-x-6 gap-y-3 rounded-md border border-zinc-200 px-4 py-4 text-sm sm:grid-cols-2">
                <ReviewRow label="Event">
                  {form.title || "Untitled"} <span className="font-mono text-xs text-zinc-500">/{form.slug || "no-slug"}</span>
                </ReviewRow>
                <ReviewRow label="Type">
                  {preset.label} · {humanize(form.format)} · {humanize(form.contestType)}
                </ReviewRow>
                <ReviewRow label="When">
                  {formatInZone(form.startsAt, form.timezone)} – {formatInZone(form.endsAt, form.timezone)} ({form.timezone})
                </ReviewRow>
                <ReviewRow label="Registration">
                  {humanize(form.registrationMode)} · {form.capacity ? `${form.capacity} seats` : "no limit"} ·{" "}
                  {form.entryFee ? `fee ${form.entryFee}` : "free"}
                </ReviewRow>
                {form.format !== "online" && (
                  <ReviewRow label="Venue">
                    {[form.venue.name, form.venue.room, form.venue.addressLine, form.venue.city, form.venue.country].filter(Boolean).join(", ") || "Not set"}
                  </ReviewRow>
                )}
                <ReviewRow label="Teams">
                  {form.maxTeamSize === 1 ? "Solo" : `${form.minTeamSize}–${form.maxTeamSize} per team`}
                </ReviewRow>
                <ReviewRow label="Challenges">{form.challengeSlugs.length}</ReviewRow>
                <ReviewRow label="Scoring">{form.scoringMethod === "points" ? "Cumulative points" : "ICPC-style"}</ReviewRow>
              </dl>
              <p className="text-xs text-zinc-600">
                Prizes, the detailed agenda and the attendee list are managed in their own tabs after the event is saved.
              </p>
            </div>
          )}

          <div className="flex justify-between border-t border-zinc-200 pt-4">
            <Button variant="outline" disabled={stepIndex === 0} onClick={() => setStep(STEPS[stepIndex - 1]!.id)}>
              Previous
            </Button>
            {stepIndex < STEPS.length - 1 && <Button onClick={() => setStep(STEPS[stepIndex + 1]!.id)}>Next</Button>}
          </div>
        </div>
      </div>
    </Panel>
  );
}

function ReviewRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-zinc-600">{label}</dt>
      <dd className="mt-0.5 break-words text-zinc-900">{children}</dd>
    </div>
  );
}

const VISIBLE_LIMIT = 60;

function ChallengePicker({
  selected,
  onChange,
  required,
  kindLabel,
  locked,
}: {
  selected: string[];
  onChange: (slugs: string[]) => void;
  required: boolean;
  kindLabel: string;
  locked: boolean;
}) {
  const [search, setSearch] = useState("");
  const [ecosystem, setEcosystem] = useState("all");
  const [difficulty, setDifficulty] = useState("all");
  const [onlySelected, setOnlySelected] = useState(false);
  const deferredSearch = useDeferredValue(search);

  // The catalogue only changes on deploy, so it is fetched once per session.
  const { data, isLoading, error } = useQuery({
    queryKey: CHALLENGES_KEY,
    queryFn: () => api<{ challenges: ChallengeOption[] }>("/api/v1/organizer/challenges"),
    staleTime: Infinity,
    gcTime: Infinity,
  });
  const challenges = useMemo(() => data?.challenges ?? [], [data]);
  const selectedSet = useMemo(() => new Set(selected), [selected]);
  const ecosystems = useMemo(() => [...new Set(challenges.map((c) => c.ecosystem))].sort(), [challenges]);
  const difficulties = useMemo(() => [...new Set(challenges.map((c) => c.difficulty))], [challenges]);
  const totalPoints = useMemo(
    () => challenges.reduce((sum, c) => sum + (selectedSet.has(c.slug) ? c.maxPoints : 0), 0),
    [challenges, selectedSet]
  );

  const matches = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    return challenges.filter((c) => {
      if (onlySelected && !selectedSet.has(c.slug)) return false;
      if (ecosystem !== "all" && c.ecosystem !== ecosystem) return false;
      if (difficulty !== "all" && c.difficulty !== difficulty) return false;
      return !q || c.slug.includes(q) || c.title.toLowerCase().includes(q);
    });
  }, [challenges, deferredSearch, ecosystem, difficulty, onlySelected, selectedSet]);

  function toggle(slug: string) {
    onChange(selectedSet.has(slug) ? selected.filter((s) => s !== slug) : [...selected, slug]);
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-zinc-800">
          <span className="font-semibold text-zinc-950">{selected.length}</span> selected ·{" "}
          <span className="tabular-nums">{totalPoints}</span> points available
          {!required && <span className="text-zinc-600"> · optional for a {kindLabel.toLowerCase()}</span>}
        </p>
        {selected.length > 0 && !locked && (
          <Button size="sm" variant="ghost" onClick={() => onChange([])}>
            Clear selection
          </Button>
        )}
      </div>
      {locked && <p className="text-xs text-amber-600">Challenges are locked while the event is underway.</p>}

      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto_auto]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-zinc-500" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search challenges" aria-label="Search challenges" className="pl-8" />
        </div>
        <Select value={ecosystem} onChange={(e) => setEcosystem(e.target.value)} aria-label="Filter by ecosystem">
          <option value="all">All ecosystems</option>
          {ecosystems.map((eco) => (
            <option key={eco} value={eco}>
              {eco}
            </option>
          ))}
        </Select>
        <Select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} aria-label="Filter by difficulty">
          <option value="all">All levels</option>
          {difficulties.map((d) => (
            <option key={d} value={d}>
              {humanize(d)}
            </option>
          ))}
        </Select>
        <label className="flex cursor-pointer items-center gap-2 whitespace-nowrap px-1 text-sm text-zinc-700">
          <input type="checkbox" checked={onlySelected} onChange={(e) => setOnlySelected(e.target.checked)} />
          Selected only
        </label>
      </div>

      {isLoading ? (
        <div className="h-48 animate-pulse rounded-md border border-zinc-200 bg-zinc-50" />
      ) : error ? (
        <p className="rounded-md border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-zinc-800">
          Could not load the challenge catalogue. {errorMessage(error)}
        </p>
      ) : matches.length === 0 ? (
        <p className="rounded-md border border-zinc-200 px-3.5 py-8 text-center text-sm text-zinc-600">
          No challenges match. Try a different search or filter.
        </p>
      ) : (
        <>
          <ul className="grid max-h-[26rem] gap-2 overflow-y-auto rounded-md border border-zinc-200 p-2 sm:grid-cols-2 xl:grid-cols-3">
            {matches.slice(0, VISIBLE_LIMIT).map((c) => {
              const checked = selectedSet.has(c.slug);
              return (
                <li key={c.slug}>
                  <label
                    className={cn(
                      "flex h-full cursor-pointer items-start gap-2.5 rounded-md border px-3 py-2",
                      checked ? "border-blue-600 bg-blue-50" : "border-zinc-200 hover:bg-zinc-50",
                      locked && "cursor-not-allowed opacity-70"
                    )}
                  >
                    <input type="checkbox" className="mt-1" checked={checked} disabled={locked} onChange={() => toggle(c.slug)} />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-zinc-950">{c.title}</span>
                      <span className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-zinc-600">
                        <Badge tone="neutral">{c.ecosystem}</Badge>
                        <span>{humanize(c.difficulty)}</span>
                        <span className="tabular-nums">{c.maxPoints} pts</span>
                      </span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
          {matches.length > VISIBLE_LIMIT && (
            <p className="text-xs text-zinc-600">
              Showing {VISIBLE_LIMIT} of {matches.length}. Search or filter to narrow the list.
            </p>
          )}
        </>
      )}
    </div>
  );
}
