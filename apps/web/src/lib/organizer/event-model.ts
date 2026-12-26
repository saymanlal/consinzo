/**
 * Shared event model for the organiser portal.
 *
 * Everything here is pure (no Node or browser APIs), so the same rules run in route handlers,
 * in the dashboard, and in tests.
 */

export const EVENT_KINDS = [
  "contest",
  "hackathon",
  "ctf",
  "audit_contest",
  "bounty_sprint",
  "quiz",
  "workshop",
  "bootcamp",
  "meetup",
  "conference",
] as const;
export type EventKind = (typeof EVENT_KINDS)[number];

export const EVENT_FORMATS = ["online", "offline", "hybrid"] as const;
export type EventFormat = (typeof EVENT_FORMATS)[number];

export const REGISTRATION_MODES = ["open", "approval", "invite"] as const;
export type RegistrationMode = (typeof REGISTRATION_MODES)[number];

export const REGISTRATION_STATUSES = ["pending", "confirmed", "waitlisted", "cancelled"] as const;
export type RegistrationStatus = (typeof REGISTRATION_STATUSES)[number];

export const ATTENDEE_ROLES = [
  "participant",
  "mentor",
  "judge",
  "speaker",
  "volunteer",
  "sponsor",
  "guest",
] as const;
export type AttendeeRole = (typeof ATTENDEE_ROLES)[number];

export const FEE_STATUSES = ["not_required", "pending", "paid", "waived", "refunded"] as const;
export type FeeStatus = (typeof FEE_STATUSES)[number];

export const REGISTRATION_SOURCES = ["platform", "manual", "import", "walk_in"] as const;
export type RegistrationSource = (typeof REGISTRATION_SOURCES)[number];

export const PRIZE_KINDS = ["cash", "token", "credits", "swag", "certificate", "other"] as const;
export type PrizeKind = (typeof PRIZE_KINDS)[number];

export const PRIZE_AWARD_STATUSES = ["pending", "approved", "paid", "withheld"] as const;
export type PrizeAwardStatus = (typeof PRIZE_AWARD_STATUSES)[number];

export const PRIZE_RECIPIENT_TYPES = ["participant", "team", "attendee"] as const;
export type PrizeRecipientType = (typeof PRIZE_RECIPIENT_TYPES)[number];

export const AGENDA_KINDS = [
  "ceremony",
  "talk",
  "workshop",
  "hacking",
  "judging",
  "break",
  "networking",
  "other",
] as const;
export type AgendaKind = (typeof AGENDA_KINDS)[number];

export const PRIZE_CURRENCIES = ["INR", "USD", "EUR", "GBP", "USDC", "USDT", "ETH", "SOL", "POINTS"] as const;

export interface EventVenue {
  name?: string;
  addressLine?: string;
  city?: string;
  region?: string;
  country?: string;
  room?: string;
  mapUrl?: string;
  /** Stream or meeting link for online and hybrid events. */
  onlineUrl?: string;
  /** What attendees should bring or do on arrival. */
  arrivalNotes?: string;
}

export interface AgendaItem {
  id: string;
  title: string;
  kind: AgendaKind;
  startsAt: string;
  endsAt?: string;
  location?: string;
  speaker?: string;
  description?: string;
}

export interface EventSchedule {
  registrationOpensAt?: string;
  registrationClosesAt?: string;
  checkInOpensAt?: string;
  resultsAt?: string;
  agenda: AgendaItem[];
}

export interface PrizeTier {
  id: string;
  label: string;
  kind: PrizeKind;
  /** Value of one prize in this tier, in the pool currency. Zero for non-monetary prizes. */
  amount: number;
  /** How many winners this tier has. */
  winners: number;
  /** First leaderboard rank this tier covers, when the tier is decided by rank. */
  rankFrom?: number;
  description?: string;
}

export interface PrizeAward {
  id: string;
  tierId: string;
  recipientType: PrizeRecipientType;
  /** Username, team name, or attendee registration id. */
  recipientKey: string;
  recipientLabel: string;
  amount: number;
  status: PrizeAwardStatus;
  payoutMethod?: string;
  payoutReference?: string;
  note?: string;
  allottedAt: string;
  paidAt?: string;
}

export interface EventPrizes {
  currency: string;
  description?: string;
  tiers: PrizeTier[];
  awards: PrizeAward[];
}

export interface EventDetails {
  kind: EventKind;
  format: EventFormat;
  registrationMode: RegistrationMode;
  /** Maximum confirmed attendees. Undefined means unlimited. */
  capacity?: number;
  /** Entry fee per attendee in the prize currency. Zero or undefined means free. */
  entryFee?: number;
  venue: EventVenue;
  schedule: EventSchedule;
  prizes: EventPrizes;
  /** Private to organisers. Never returned by public endpoints. */
  internalNotes?: string;
}

export interface EventRegistration {
  id: string;
  contestSlug: string;
  /** Set when the attendee has a platform account. */
  userId?: string;
  username?: string;
  fullName: string;
  email?: string;
  phone?: string;
  organization?: string;
  teamName?: string;
  role: AttendeeRole;
  status: RegistrationStatus;
  feeStatus: FeeStatus;
  source: RegistrationSource;
  ticketCode: string;
  checkedInAt?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface EventKindPreset {
  kind: EventKind;
  label: string;
  summary: string;
  /** Scored kinds need at least one challenge; others can run without any. */
  requiresChallenges: boolean;
  defaultFormat: EventFormat;
  defaultDurationHours: number;
  minTeamSize: number;
  maxTeamSize: number;
  defaultCategory: "coding" | "security" | "university" | "sponsored";
  /** Agenda template, as offsets in minutes from the event start. */
  agendaTemplate: Array<{ title: string; kind: AgendaKind; offsetMinutes: number; durationMinutes: number }>;
}

export const EVENT_KIND_PRESETS: Record<EventKind, EventKindPreset> = {
  contest: {
    kind: "contest",
    label: "Coding contest",
    summary: "Timed, auto-scored challenges with a live leaderboard.",
    requiresChallenges: true,
    defaultFormat: "online",
    defaultDurationHours: 3,
    minTeamSize: 1,
    maxTeamSize: 1,
    defaultCategory: "coding",
    agendaTemplate: [
      { title: "Contest opens", kind: "ceremony", offsetMinutes: 0, durationMinutes: 10 },
      { title: "Solving window", kind: "hacking", offsetMinutes: 10, durationMinutes: 160 },
      { title: "Results", kind: "ceremony", offsetMinutes: 170, durationMinutes: 10 },
    ],
  },
  hackathon: {
    kind: "hackathon",
    label: "Hackathon",
    summary: "Teams build a project over one or more days, then demo to judges.",
    requiresChallenges: false,
    defaultFormat: "hybrid",
    defaultDurationHours: 36,
    minTeamSize: 2,
    maxTeamSize: 4,
    defaultCategory: "coding",
    agendaTemplate: [
      { title: "Check-in and team formation", kind: "networking", offsetMinutes: 0, durationMinutes: 60 },
      { title: "Opening ceremony", kind: "ceremony", offsetMinutes: 60, durationMinutes: 30 },
      { title: "Hacking begins", kind: "hacking", offsetMinutes: 90, durationMinutes: 1830 },
      { title: "Submissions close", kind: "other", offsetMinutes: 1920, durationMinutes: 15 },
      { title: "Demos and judging", kind: "judging", offsetMinutes: 1950, durationMinutes: 120 },
      { title: "Awards and closing", kind: "ceremony", offsetMinutes: 2100, durationMinutes: 60 },
    ],
  },
  ctf: {
    kind: "ctf",
    label: "Capture the flag",
    summary: "Security challenges solved for points, solo or in small teams.",
    requiresChallenges: true,
    defaultFormat: "online",
    defaultDurationHours: 24,
    minTeamSize: 1,
    maxTeamSize: 4,
    defaultCategory: "security",
    agendaTemplate: [
      { title: "Briefing and rules", kind: "ceremony", offsetMinutes: 0, durationMinutes: 20 },
      { title: "Flags open", kind: "hacking", offsetMinutes: 20, durationMinutes: 1400 },
      { title: "Scoreboard freeze and write-ups", kind: "judging", offsetMinutes: 1420, durationMinutes: 20 },
    ],
  },
  audit_contest: {
    kind: "audit_contest",
    label: "Audit competition",
    summary: "Reviewers hunt for vulnerabilities in a codebase and file findings.",
    requiresChallenges: true,
    defaultFormat: "online",
    defaultDurationHours: 168,
    minTeamSize: 1,
    maxTeamSize: 3,
    defaultCategory: "security",
    agendaTemplate: [
      { title: "Scope walkthrough", kind: "talk", offsetMinutes: 0, durationMinutes: 60 },
      { title: "Audit window", kind: "hacking", offsetMinutes: 60, durationMinutes: 9900 },
      { title: "Triage and judging", kind: "judging", offsetMinutes: 9960, durationMinutes: 120 },
    ],
  },
  bounty_sprint: {
    kind: "bounty_sprint",
    label: "Bounty sprint",
    summary: "A short window where each solved task pays a fixed reward.",
    requiresChallenges: true,
    defaultFormat: "online",
    defaultDurationHours: 72,
    minTeamSize: 1,
    maxTeamSize: 1,
    defaultCategory: "sponsored",
    agendaTemplate: [
      { title: "Bounties go live", kind: "ceremony", offsetMinutes: 0, durationMinutes: 15 },
      { title: "Sprint window", kind: "hacking", offsetMinutes: 15, durationMinutes: 4290 },
      { title: "Payout review", kind: "judging", offsetMinutes: 4305, durationMinutes: 15 },
    ],
  },
  quiz: {
    kind: "quiz",
    label: "Quiz",
    summary: "A short, single-sitting knowledge round.",
    requiresChallenges: false,
    defaultFormat: "online",
    defaultDurationHours: 1,
    minTeamSize: 1,
    maxTeamSize: 1,
    defaultCategory: "university",
    agendaTemplate: [
      { title: "Instructions", kind: "ceremony", offsetMinutes: 0, durationMinutes: 5 },
      { title: "Quiz round", kind: "other", offsetMinutes: 5, durationMinutes: 45 },
      { title: "Answers and results", kind: "ceremony", offsetMinutes: 50, durationMinutes: 10 },
    ],
  },
  workshop: {
    kind: "workshop",
    label: "Workshop",
    summary: "A guided, hands-on session led by an instructor.",
    requiresChallenges: false,
    defaultFormat: "offline",
    defaultDurationHours: 3,
    minTeamSize: 1,
    maxTeamSize: 1,
    defaultCategory: "coding",
    agendaTemplate: [
      { title: "Setup and introductions", kind: "networking", offsetMinutes: 0, durationMinutes: 20 },
      { title: "Guided session", kind: "workshop", offsetMinutes: 20, durationMinutes: 90 },
      { title: "Break", kind: "break", offsetMinutes: 110, durationMinutes: 15 },
      { title: "Hands-on exercise", kind: "workshop", offsetMinutes: 125, durationMinutes: 45 },
      { title: "Questions", kind: "talk", offsetMinutes: 170, durationMinutes: 10 },
    ],
  },
  bootcamp: {
    kind: "bootcamp",
    label: "Bootcamp",
    summary: "A multi-day cohort with daily sessions and practice.",
    requiresChallenges: false,
    defaultFormat: "hybrid",
    defaultDurationHours: 120,
    minTeamSize: 1,
    maxTeamSize: 1,
    defaultCategory: "university",
    agendaTemplate: [
      { title: "Orientation", kind: "ceremony", offsetMinutes: 0, durationMinutes: 60 },
      { title: "Day 1 session", kind: "workshop", offsetMinutes: 60, durationMinutes: 240 },
      { title: "Day 2 session", kind: "workshop", offsetMinutes: 1440, durationMinutes: 240 },
      { title: "Day 3 session", kind: "workshop", offsetMinutes: 2880, durationMinutes: 240 },
      { title: "Capstone review", kind: "judging", offsetMinutes: 5760, durationMinutes: 180 },
      { title: "Graduation", kind: "ceremony", offsetMinutes: 7080, durationMinutes: 60 },
    ],
  },
  meetup: {
    kind: "meetup",
    label: "Meetup",
    summary: "An informal in-person gathering with a few talks.",
    requiresChallenges: false,
    defaultFormat: "offline",
    defaultDurationHours: 3,
    minTeamSize: 1,
    maxTeamSize: 1,
    defaultCategory: "coding",
    agendaTemplate: [
      { title: "Doors open", kind: "networking", offsetMinutes: 0, durationMinutes: 30 },
      { title: "Talks", kind: "talk", offsetMinutes: 30, durationMinutes: 90 },
      { title: "Networking", kind: "networking", offsetMinutes: 120, durationMinutes: 60 },
    ],
  },
  conference: {
    kind: "conference",
    label: "Conference",
    summary: "A full programme of talks and tracks, usually ticketed.",
    requiresChallenges: false,
    defaultFormat: "offline",
    defaultDurationHours: 9,
    minTeamSize: 1,
    maxTeamSize: 1,
    defaultCategory: "sponsored",
    agendaTemplate: [
      { title: "Registration and badges", kind: "networking", offsetMinutes: 0, durationMinutes: 60 },
      { title: "Keynote", kind: "talk", offsetMinutes: 60, durationMinutes: 45 },
      { title: "Morning sessions", kind: "talk", offsetMinutes: 120, durationMinutes: 120 },
      { title: "Lunch", kind: "break", offsetMinutes: 240, durationMinutes: 60 },
      { title: "Afternoon sessions", kind: "talk", offsetMinutes: 300, durationMinutes: 180 },
      { title: "Closing remarks", kind: "ceremony", offsetMinutes: 495, durationMinutes: 30 },
    ],
  },
};

export function eventKindLabel(kind: EventKind | undefined): string {
  return EVENT_KIND_PRESETS[kind ?? "contest"]?.label ?? "Coding contest";
}

const HUMAN_LABELS: Record<string, string> = {
  online: "Online",
  offline: "In person",
  hybrid: "Hybrid",
  open: "Open to all",
  approval: "Approval required",
  invite: "Invite only",
  not_required: "No fee",
  walk_in: "Walk-in",
  audit_contest: "Audit competition",
  bounty_sprint: "Bounty sprint",
};

/** Turns a stored enum value into a label for the UI. */
export function humanize(value: string | undefined | null): string {
  if (!value) return "";
  const known = HUMAN_LABELS[value];
  if (known) return known;
  const spaced = value.replace(/[_-]+/g, " ");
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function cleanText(value: unknown, max: number): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, max) : undefined;
}

function cleanIso(value: unknown): string | undefined {
  if (typeof value !== "string" || !value) return undefined;
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? new Date(ms).toISOString() : undefined;
}

function cleanNumber(value: unknown, min: number, max: number): number | undefined {
  const n = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value) : NaN;
  if (!Number.isFinite(n)) return undefined;
  return Math.min(max, Math.max(min, n));
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
}

function cleanId(value: unknown, prefix: string, index: number): string {
  if (typeof value === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(value)) return value;
  return `${prefix}_${index + 1}_${Math.abs(hashString(`${prefix}:${index}:${String(value)}`)).toString(36)}`;
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h | 0;
}

export function emptyEventDetails(kind: EventKind = "contest"): EventDetails {
  return {
    kind,
    format: EVENT_KIND_PRESETS[kind].defaultFormat,
    registrationMode: "open",
    venue: {},
    schedule: { agenda: [] },
    prizes: { currency: "INR", tiers: [], awards: [] },
  };
}

type Loose = Record<string, unknown>;

function asObject(value: unknown): Loose {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Loose) : {};
}

function normalizeAgenda(raw: unknown): AgendaItem[] {
  if (!Array.isArray(raw)) return [];
  const items: AgendaItem[] = [];
  raw.slice(0, 200).forEach((entry, index) => {
    const item = asObject(entry);
    const title = cleanText(item.title, 160);
    const startsAt = cleanIso(item.startsAt);
    if (!title || !startsAt) return;
    const endsAt = cleanIso(item.endsAt);
    items.push({
      id: cleanId(item.id, "ag", index),
      title,
      kind: oneOf(item.kind, AGENDA_KINDS, "other"),
      startsAt,
      endsAt: endsAt && endsAt > startsAt ? endsAt : undefined,
      location: cleanText(item.location, 160),
      speaker: cleanText(item.speaker, 160),
      description: cleanText(item.description, 1000),
    });
  });
  return items.sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}

function normalizePrizes(raw: unknown): EventPrizes {
  const source = asObject(raw);
  const tiers: PrizeTier[] = [];
  if (Array.isArray(source.tiers)) {
    source.tiers.slice(0, 50).forEach((entry, index) => {
      const tier = asObject(entry);
      const label = cleanText(tier.label, 80);
      if (!label) return;
      tiers.push({
        id: cleanId(tier.id, "tier", index),
        label,
        kind: oneOf(tier.kind, PRIZE_KINDS, "cash"),
        amount: roundMoney(cleanNumber(tier.amount, 0, 1_000_000_000) ?? 0),
        winners: Math.round(cleanNumber(tier.winners, 1, 1000) ?? 1),
        rankFrom: tier.rankFrom === undefined || tier.rankFrom === null
          ? undefined
          : Math.round(cleanNumber(tier.rankFrom, 1, 100000) ?? 1),
        description: cleanText(tier.description, 500),
      });
    });
  }

  const tierIds = new Set(tiers.map((t) => t.id));
  const awards: PrizeAward[] = [];
  if (Array.isArray(source.awards)) {
    source.awards.slice(0, 1000).forEach((entry, index) => {
      const award = asObject(entry);
      const tierId = typeof award.tierId === "string" ? award.tierId : "";
      const recipientKey = cleanText(award.recipientKey, 120);
      if (!tierIds.has(tierId) || !recipientKey) return;
      const status = oneOf(award.status, PRIZE_AWARD_STATUSES, "pending");
      awards.push({
        id: cleanId(award.id, "award", index),
        tierId,
        recipientType: oneOf(award.recipientType, PRIZE_RECIPIENT_TYPES, "participant"),
        recipientKey,
        recipientLabel: cleanText(award.recipientLabel, 160) ?? recipientKey,
        amount: roundMoney(cleanNumber(award.amount, 0, 1_000_000_000) ?? 0),
        status,
        payoutMethod: cleanText(award.payoutMethod, 80),
        payoutReference: cleanText(award.payoutReference, 160),
        note: cleanText(award.note, 500),
        allottedAt: cleanIso(award.allottedAt) ?? new Date(0).toISOString(),
        paidAt: status === "paid" ? cleanIso(award.paidAt) : undefined,
      });
    });
  }

  return {
    currency: cleanText(source.currency, 12)?.toUpperCase() ?? "INR",
    description: cleanText(source.description, 2000),
    tiers,
    awards,
  };
}

/** Accepts anything stored or posted and returns a complete, bounded event record. */
export function normalizeEventDetails(raw: unknown): EventDetails {
  const source = asObject(raw);
  const venue = asObject(source.venue);
  const schedule = asObject(source.schedule);
  const capacity = cleanNumber(source.capacity, 1, 1_000_000);
  const entryFee = cleanNumber(source.entryFee, 0, 1_000_000_000);
  return {
    kind: oneOf(source.kind, EVENT_KINDS, "contest"),
    format: oneOf(source.format, EVENT_FORMATS, "online"),
    registrationMode: oneOf(source.registrationMode, REGISTRATION_MODES, "open"),
    capacity: capacity === undefined ? undefined : Math.round(capacity),
    entryFee: entryFee ? roundMoney(entryFee) : undefined,
    venue: {
      name: cleanText(venue.name, 160),
      addressLine: cleanText(venue.addressLine, 240),
      city: cleanText(venue.city, 120),
      region: cleanText(venue.region, 120),
      country: cleanText(venue.country, 120),
      room: cleanText(venue.room, 120),
      mapUrl: cleanUrl(venue.mapUrl),
      onlineUrl: cleanUrl(venue.onlineUrl),
      arrivalNotes: cleanText(venue.arrivalNotes, 1000),
    },
    schedule: {
      registrationOpensAt: cleanIso(schedule.registrationOpensAt),
      registrationClosesAt: cleanIso(schedule.registrationClosesAt),
      checkInOpensAt: cleanIso(schedule.checkInOpensAt),
      resultsAt: cleanIso(schedule.resultsAt),
      agenda: normalizeAgenda(schedule.agenda),
    },
    prizes: normalizePrizes(source.prizes),
    internalNotes: cleanText(source.internalNotes, 4000),
  };
}

function cleanUrl(value: unknown): string | undefined {
  const text = cleanText(value, 500);
  if (!text) return undefined;
  return /^https?:\/\/[^\s]+$/i.test(text) ? text : undefined;
}

export function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * The public view of an event: organiser notes and payout details are removed, and only
 * winners the organiser has approved (or paid) are named.
 */
export function toPublicEventDetails(event: EventDetails): EventDetails {
  return {
    ...event,
    internalNotes: undefined,
    prizes: {
      ...event.prizes,
      awards: event.prizes.awards
        .filter((a) => a.status === "approved" || a.status === "paid")
        .map((a) => ({
          ...a,
          payoutMethod: undefined,
          payoutReference: undefined,
          note: undefined,
          // An attendee id is an internal key; the label is what the public sees.
          recipientKey: a.recipientType === "attendee" ? "" : a.recipientKey,
        })),
    },
  };
}

// ---------------------------------------------------------------------------
// Schedule
// ---------------------------------------------------------------------------

export type EventPhase =
  | "draft"
  | "cancelled"
  | "archived"
  | "paused"
  | "scheduled"
  | "registration_open"
  | "registration_closed"
  | "live"
  | "ended";

export interface PhaseInput {
  status?: string;
  startsAt: string;
  endsAt: string;
  event?: Pick<EventDetails, "schedule"> | null;
}

export function registrationWindow(input: PhaseInput): { opensAt?: string; closesAt: string } {
  const schedule = input.event?.schedule;
  return {
    opensAt: schedule?.registrationOpensAt,
    // Registration stays open until the event ends unless the organiser closes it earlier.
    closesAt: schedule?.registrationClosesAt ?? input.endsAt,
  };
}

export function computeEventPhase(input: PhaseInput, nowIso: string): EventPhase {
  const status = input.status ?? "published";
  if (status === "draft" || status === "cancelled" || status === "archived" || status === "paused") {
    return status;
  }
  if (nowIso > input.endsAt) return "ended";
  if (nowIso >= input.startsAt) return "live";
  const { opensAt, closesAt } = registrationWindow(input);
  if (opensAt && nowIso < opensAt) return "scheduled";
  if (nowIso > closesAt) return "registration_closed";
  return "registration_open";
}

export interface ScheduleIssue {
  field: string;
  level: "error" | "warning";
  message: string;
}

export function validateSchedule(input: {
  startsAt: string;
  endsAt: string;
  schedule?: EventSchedule;
}): ScheduleIssue[] {
  const issues: ScheduleIssue[] = [];
  const { startsAt, endsAt } = input;
  const schedule = input.schedule ?? { agenda: [] };

  if (!Number.isFinite(Date.parse(startsAt))) {
    issues.push({ field: "startsAt", level: "error", message: "Set a start date and time." });
  }
  if (!Number.isFinite(Date.parse(endsAt))) {
    issues.push({ field: "endsAt", level: "error", message: "Set an end date and time." });
  }
  if (issues.length > 0) return issues;

  if (endsAt <= startsAt) {
    issues.push({ field: "endsAt", level: "error", message: "The event must end after it starts." });
  }
  const { registrationOpensAt: opens, registrationClosesAt: closes, checkInOpensAt, resultsAt } = schedule;
  if (opens && closes && closes <= opens) {
    issues.push({
      field: "registrationClosesAt",
      level: "error",
      message: "Registration must close after it opens.",
    });
  }
  if (closes && closes > endsAt) {
    issues.push({
      field: "registrationClosesAt",
      level: "error",
      message: "Registration cannot close after the event ends.",
    });
  }
  if (opens && opens >= endsAt) {
    issues.push({
      field: "registrationOpensAt",
      level: "error",
      message: "Registration must open before the event ends.",
    });
  }
  if (checkInOpensAt && checkInOpensAt > endsAt) {
    issues.push({
      field: "checkInOpensAt",
      level: "error",
      message: "Check-in cannot open after the event ends.",
    });
  }
  if (resultsAt && resultsAt < startsAt) {
    issues.push({
      field: "resultsAt",
      level: "error",
      message: "Results cannot be announced before the event starts.",
    });
  }
  if (resultsAt && resultsAt < endsAt) {
    issues.push({
      field: "resultsAt",
      level: "warning",
      message: "Results are scheduled before the event ends.",
    });
  }

  const agenda = [...schedule.agenda].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  agenda.forEach((item, index) => {
    if (item.endsAt && item.endsAt <= item.startsAt) {
      issues.push({
        field: `agenda.${item.id}`,
        level: "error",
        message: `"${item.title}" must end after it starts.`,
      });
    }
    if (item.startsAt < startsAt || item.startsAt > endsAt) {
      issues.push({
        field: `agenda.${item.id}`,
        level: "warning",
        message: `"${item.title}" falls outside the event dates.`,
      });
    }
    const next = agenda[index + 1];
    if (next && item.endsAt && next.startsAt < item.endsAt && sameTrack(item, next)) {
      issues.push({
        field: `agenda.${next.id}`,
        level: "warning",
        message: `"${next.title}" overlaps "${item.title}".`,
      });
    }
  });

  return issues;
}

function sameTrack(a: AgendaItem, b: AgendaItem): boolean {
  return (a.location ?? "").toLowerCase() === (b.location ?? "").toLowerCase();
}

/** Builds an agenda from a kind's template, starting at the event's start time. */
export function buildAgendaFromPreset(kind: EventKind, startsAtIso: string): AgendaItem[] {
  const startMs = Date.parse(startsAtIso);
  if (!Number.isFinite(startMs)) return [];
  return EVENT_KIND_PRESETS[kind].agendaTemplate.map((entry, index) => ({
    id: `ag_${kind}_${index + 1}`,
    title: entry.title,
    kind: entry.kind,
    startsAt: new Date(startMs + entry.offsetMinutes * 60_000).toISOString(),
    endsAt: new Date(startMs + (entry.offsetMinutes + entry.durationMinutes) * 60_000).toISOString(),
  }));
}

/** Moves every date in an event by the same amount, used when duplicating an event. */
export function shiftEventDates(event: EventDetails, deltaMs: number): EventDetails {
  const shift = (iso?: string) => (iso ? new Date(Date.parse(iso) + deltaMs).toISOString() : undefined);
  return {
    ...event,
    schedule: {
      registrationOpensAt: shift(event.schedule.registrationOpensAt),
      registrationClosesAt: shift(event.schedule.registrationClosesAt),
      checkInOpensAt: shift(event.schedule.checkInOpensAt),
      resultsAt: shift(event.schedule.resultsAt),
      agenda: event.schedule.agenda.map((item) => ({
        ...item,
        startsAt: shift(item.startsAt)!,
        endsAt: shift(item.endsAt),
      })),
    },
  };
}

// ---------------------------------------------------------------------------
// Time zones
// ---------------------------------------------------------------------------

export function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
}

function zoneOffsetMs(utcMs: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(utcMs));
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return asUtc - Math.floor(utcMs / 1000) * 1000;
}

/**
 * Reads a `datetime-local` value ("2026-03-14T09:30") as wall-clock time in `timeZone` and
 * returns the matching instant. Returns an empty string when the value is not a date.
 */
export function zonedInputToIso(value: string, timeZone: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value);
  if (!match) return "";
  const [, y, mo, d, h, mi] = match;
  const wallAsUtc = Date.UTC(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi));
  const zone = isValidTimeZone(timeZone) ? timeZone : "UTC";
  // Two passes settle the offset on either side of a daylight-saving change.
  let utcMs = wallAsUtc - zoneOffsetMs(wallAsUtc, zone);
  utcMs = wallAsUtc - zoneOffsetMs(utcMs, zone);
  return new Date(utcMs).toISOString();
}

/** The reverse of `zonedInputToIso`: an instant as a `datetime-local` value in `timeZone`. */
export function isoToZonedInput(iso: string | undefined, timeZone: string): string {
  if (!iso) return "";
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return "";
  const zone = isValidTimeZone(timeZone) ? timeZone : "UTC";
  return new Date(ms + zoneOffsetMs(ms, zone)).toISOString().slice(0, 16);
}

export function formatInZone(
  iso: string | undefined,
  timeZone: string,
  options: Intl.DateTimeFormatOptions = { dateStyle: "medium", timeStyle: "short" }
): string {
  if (!iso) return "";
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return "";
  const zone = isValidTimeZone(timeZone) ? timeZone : "UTC";
  return new Intl.DateTimeFormat("en-GB", { ...options, timeZone: zone }).format(new Date(ms));
}

export function formatDuration(startIso: string, endIso: string): string {
  const minutes = Math.round((Date.parse(endIso) - Date.parse(startIso)) / 60_000);
  if (!Number.isFinite(minutes) || minutes <= 0) return "";
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const mins = minutes % 60;
  const parts: string[] = [];
  if (days) parts.push(`${days}d`);
  if (hours) parts.push(`${hours}h`);
  if (mins && !days) parts.push(`${mins}m`);
  return parts.join(" ");
}

// ---------------------------------------------------------------------------
// Prizes
// ---------------------------------------------------------------------------

export interface PrizeTierSummary {
  tierId: string;
  slots: number;
  allotted: number;
  remainingSlots: number;
  budget: number;
  allottedAmount: number;
  paidAmount: number;
}

export interface PrizeSummary {
  currency: string;
  pool: number;
  allotted: number;
  paid: number;
  outstanding: number;
  unallotted: number;
  totalSlots: number;
  filledSlots: number;
  tiers: PrizeTierSummary[];
}

/** Withheld awards keep their slot but are not money the organiser owes. */
export function summarizePrizes(prizes: EventPrizes): PrizeSummary {
  const tiers = prizes.tiers.map((tier): PrizeTierSummary => {
    const awards = prizes.awards.filter((a) => a.tierId === tier.id);
    const counted = awards.filter((a) => a.status !== "withheld");
    return {
      tierId: tier.id,
      slots: tier.winners,
      allotted: awards.length,
      remainingSlots: Math.max(0, tier.winners - awards.length),
      budget: roundMoney(tier.amount * tier.winners),
      allottedAmount: roundMoney(counted.reduce((sum, a) => sum + a.amount, 0)),
      paidAmount: roundMoney(
        counted.filter((a) => a.status === "paid").reduce((sum, a) => sum + a.amount, 0)
      ),
    };
  });
  const pool = roundMoney(tiers.reduce((sum, t) => sum + t.budget, 0));
  const allotted = roundMoney(tiers.reduce((sum, t) => sum + t.allottedAmount, 0));
  const paid = roundMoney(tiers.reduce((sum, t) => sum + t.paidAmount, 0));
  return {
    currency: prizes.currency,
    pool,
    allotted,
    paid,
    outstanding: roundMoney(allotted - paid),
    unallotted: roundMoney(Math.max(0, pool - allotted)),
    totalSlots: tiers.reduce((sum, t) => sum + t.slots, 0),
    filledSlots: tiers.reduce((sum, t) => sum + t.allotted, 0),
    tiers,
  };
}

export function validatePrizes(prizes: EventPrizes): string[] {
  const problems: string[] = [];
  const summary = summarizePrizes(prizes);
  const seen = new Set<string>();
  for (const tier of prizes.tiers) {
    const info = summary.tiers.find((t) => t.tierId === tier.id)!;
    if (info.allotted > tier.winners) {
      problems.push(
        `"${tier.label}" has ${info.allotted} winners allotted but only ${tier.winners} ${tier.winners === 1 ? "slot" : "slots"}.`
      );
    }
    if (info.allottedAmount > info.budget + 0.001) {
      problems.push(`"${tier.label}" allots more than its budget.`);
    }
  }
  for (const award of prizes.awards) {
    const key = `${award.tierId}:${award.recipientType}:${award.recipientKey.toLowerCase()}`;
    if (seen.has(key)) {
      problems.push(`${award.recipientLabel} is allotted the same prize twice.`);
    }
    seen.add(key);
  }
  return problems;
}

export interface RankedRecipient {
  recipientType: PrizeRecipientType;
  recipientKey: string;
  recipientLabel: string;
}

/**
 * Fills empty prize slots from a ranked list, best first. Tiers are taken in rank order;
 * anyone who already holds a prize is skipped, and existing awards are never changed.
 */
export function allotPrizesFromRanking(
  prizes: EventPrizes,
  ranked: RankedRecipient[],
  nowIso: string,
  makeId: () => string
): PrizeAward[] {
  const awards = [...prizes.awards];
  const holder = (r: RankedRecipient) => `${r.recipientType}:${r.recipientKey.toLowerCase()}`;
  const taken = new Set(awards.map((a) => `${a.recipientType}:${a.recipientKey.toLowerCase()}`));
  const queue = ranked.filter((r) => !taken.has(holder(r)));

  const tiers = [...prizes.tiers]
    .map((tier, index) => ({ tier, index }))
    .sort((a, b) => (a.tier.rankFrom ?? a.index + 1) - (b.tier.rankFrom ?? b.index + 1) || a.index - b.index);

  for (const { tier } of tiers) {
    let open = tier.winners - awards.filter((a) => a.tierId === tier.id).length;
    while (open > 0 && queue.length > 0) {
      const next = queue.shift()!;
      awards.push({
        id: makeId(),
        tierId: tier.id,
        recipientType: next.recipientType,
        recipientKey: next.recipientKey,
        recipientLabel: next.recipientLabel,
        amount: tier.amount,
        status: "pending",
        allottedAt: nowIso,
      });
      open -= 1;
    }
  }
  return awards;
}

export function formatMoney(amount: number, currency: string): string {
  const code = currency.toUpperCase();
  const isFiat = ["INR", "USD", "EUR", "GBP"].includes(code);
  if (isFiat) {
    try {
      return new Intl.NumberFormat(code === "INR" ? "en-IN" : "en-US", {
        style: "currency",
        currency: code,
        maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
      }).format(amount);
    } catch {
      // Fall through to the plain format.
    }
  }
  return `${new Intl.NumberFormat("en-US", { maximumFractionDigits: 4 }).format(amount)} ${code}`;
}

// ---------------------------------------------------------------------------
// Registrations
// ---------------------------------------------------------------------------

export interface RegistrationStats {
  total: number;
  confirmed: number;
  pending: number;
  waitlisted: number;
  cancelled: number;
  checkedIn: number;
  feesPending: number;
  capacity?: number;
  seatsLeft?: number;
}

export function summarizeRegistrations(
  rows: Array<Pick<EventRegistration, "status" | "checkedInAt" | "feeStatus">>,
  capacity?: number
): RegistrationStats {
  const stats: RegistrationStats = {
    total: rows.length,
    confirmed: 0,
    pending: 0,
    waitlisted: 0,
    cancelled: 0,
    checkedIn: 0,
    feesPending: 0,
    capacity,
  };
  for (const row of rows) {
    stats[row.status] += 1;
    if (row.checkedInAt && row.status === "confirmed") stats.checkedIn += 1;
    if (row.feeStatus === "pending" && row.status !== "cancelled") stats.feesPending += 1;
  }
  if (capacity !== undefined) stats.seatsLeft = Math.max(0, capacity - stats.confirmed);
  return stats;
}

export type RegistrationGate =
  | { outcome: "confirmed" }
  | { outcome: "pending"; reason: string }
  | { outcome: "waitlisted"; reason: string }
  | { outcome: "rejected"; code: string; reason: string };

/** Decides what happens when someone tries to register themselves right now. */
export function evaluateRegistrationGate(
  input: PhaseInput & { event?: EventDetails | null },
  confirmedCount: number,
  nowIso: string
): RegistrationGate {
  const status = input.status ?? "published";
  if (status !== "published") {
    return { outcome: "rejected", code: "CONTEST_NOT_OPEN", reason: "Registration is closed for this event." };
  }
  if (nowIso > input.endsAt) {
    return { outcome: "rejected", code: "CONTEST_ENDED", reason: "This event has already ended." };
  }
  const event = input.event;
  if (!event) return { outcome: "confirmed" };

  if (event.registrationMode === "invite") {
    return {
      outcome: "rejected",
      code: "REGISTRATION_INVITE_ONLY",
      reason: "This event is invite only. Ask the organiser to add you.",
    };
  }
  const { opensAt, closesAt } = registrationWindow(input);
  if (opensAt && nowIso < opensAt) {
    return {
      outcome: "rejected",
      code: "REGISTRATION_NOT_OPEN",
      reason: "Registration has not opened yet.",
    };
  }
  if (nowIso > closesAt) {
    return { outcome: "rejected", code: "REGISTRATION_CLOSED", reason: "Registration has closed." };
  }
  if (event.capacity !== undefined && confirmedCount >= event.capacity) {
    return { outcome: "waitlisted", reason: "The event is full. You are on the waitlist." };
  }
  if (event.registrationMode === "approval") {
    return { outcome: "pending", reason: "Your registration is waiting for the organiser's approval." };
  }
  return { outcome: "confirmed" };
}

const TICKET_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/** A short code an attendee can read out at the door. `randomBytes` must hold 8 bytes. */
export function makeTicketCode(randomBytes: Uint8Array): string {
  let code = "";
  for (let i = 0; i < 8; i++) {
    code += TICKET_ALPHABET[(randomBytes[i] ?? 0) % TICKET_ALPHABET.length];
  }
  return `${code.slice(0, 4)}-${code.slice(4)}`;
}

export interface RegistrationFilter {
  q?: string;
  status?: RegistrationStatus | "checked_in" | "not_checked_in" | "all";
  role?: AttendeeRole | "all";
  source?: RegistrationSource | "all";
}

export function filterRegistrations<T extends EventRegistration>(rows: T[], filter: RegistrationFilter): T[] {
  const q = filter.q?.trim().toLowerCase() ?? "";
  return rows.filter((row) => {
    if (filter.status && filter.status !== "all") {
      if (filter.status === "checked_in") {
        if (!row.checkedInAt) return false;
      } else if (filter.status === "not_checked_in") {
        if (row.checkedInAt || row.status !== "confirmed") return false;
      } else if (row.status !== filter.status) {
        return false;
      }
    }
    if (filter.role && filter.role !== "all" && row.role !== filter.role) return false;
    if (filter.source && filter.source !== "all" && row.source !== filter.source) return false;
    if (!q) return true;
    return [row.fullName, row.email, row.phone, row.organization, row.teamName, row.username, row.ticketCode]
      .filter(Boolean)
      .some((field) => String(field).toLowerCase().includes(q));
  });
}

// ---------------------------------------------------------------------------
// CSV
// ---------------------------------------------------------------------------

function csvCell(value: unknown): string {
  let text = value === undefined || value === null ? "" : String(value);
  // Stop spreadsheet apps from running a cell as a formula.
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv(headers: string[], rows: unknown[][]): string {
  return [headers, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
}

export function registrationsToCsv(rows: EventRegistration[]): string {
  return toCsv(
    [
      "Ticket",
      "Full name",
      "Email",
      "Phone",
      "Organization",
      "Team",
      "Role",
      "Status",
      "Fee",
      "Source",
      "Username",
      "Checked in at",
      "Registered at",
      "Notes",
    ],
    rows.map((r) => [
      r.ticketCode,
      r.fullName,
      r.email,
      r.phone,
      r.organization,
      r.teamName,
      r.role,
      r.status,
      r.feeStatus,
      r.source,
      r.username,
      r.checkedInAt,
      r.createdAt,
      r.notes,
    ])
  );
}

/** Splits CSV text into rows of cells. Handles quoted cells, doubled quotes and CRLF. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const input = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < input.length; i++) {
    const ch = input[i]!;
    if (quoted) {
      if (ch === '"') {
        if (input[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          quoted = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }
    if (ch === '"' && cell === "") {
      quoted = true;
    } else if (ch === "," || ch === "\t") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && input[i + 1] === "\n") i++;
      row.push(cell);
      cell = "";
      if (row.some((c) => c.trim() !== "")) rows.push(row);
      row = [];
    } else {
      cell += ch;
    }
  }
  row.push(cell);
  if (row.some((c) => c.trim() !== "")) rows.push(row);
  return rows;
}

export interface ImportedAttendee {
  fullName: string;
  email?: string;
  phone?: string;
  organization?: string;
  teamName?: string;
  role?: AttendeeRole;
  notes?: string;
}

const IMPORT_COLUMNS: Record<keyof ImportedAttendee, string[]> = {
  fullName: ["full name", "fullname", "name", "attendee", "participant"],
  email: ["email", "e-mail", "email address", "mail"],
  phone: ["phone", "mobile", "phone number", "contact", "whatsapp"],
  organization: ["organization", "organisation", "college", "company", "institute", "university", "school"],
  teamName: ["team", "team name", "teamname"],
  role: ["role", "type", "category"],
  notes: ["notes", "note", "remarks", "comment", "comments"],
};

/**
 * Reads pasted CSV or tab-separated text into attendees. A header row is used when the
 * first row names a known column; otherwise columns are read as name, email, phone,
 * organization, team.
 */
export function parseAttendeeImport(text: string): { attendees: ImportedAttendee[]; skipped: number } {
  const rows = parseCsv(text);
  if (rows.length === 0) return { attendees: [], skipped: 0 };

  const header = rows[0]!.map((h) => h.trim().toLowerCase());
  const mapping = new Map<keyof ImportedAttendee, number>();
  (Object.keys(IMPORT_COLUMNS) as Array<keyof ImportedAttendee>).forEach((key) => {
    const index = header.findIndex((h) => IMPORT_COLUMNS[key].includes(h));
    if (index !== -1) mapping.set(key, index);
  });
  const hasHeader = mapping.has("fullName") || mapping.has("email");
  if (!hasHeader) {
    (["fullName", "email", "phone", "organization", "teamName"] as const).forEach((key, index) =>
      mapping.set(key, index)
    );
  }

  const attendees: ImportedAttendee[] = [];
  let skipped = 0;
  for (const row of hasHeader ? rows.slice(1) : rows) {
    const read = (key: keyof ImportedAttendee) => {
      const index = mapping.get(key);
      return index === undefined ? "" : (row[index] ?? "").trim();
    };
    const email = read("email").toLowerCase();
    const fullName = read("fullName") || (email ? email.split("@")[0]! : "");
    if (!fullName || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
      skipped += 1;
      continue;
    }
    const role = read("role").toLowerCase();
    attendees.push({
      fullName: fullName.slice(0, 120),
      email: email || undefined,
      phone: read("phone").slice(0, 32) || undefined,
      organization: read("organization").slice(0, 160) || undefined,
      teamName: read("teamName").slice(0, 80) || undefined,
      role: (ATTENDEE_ROLES as readonly string[]).includes(role) ? (role as AttendeeRole) : undefined,
      notes: read("notes").slice(0, 500) || undefined,
    });
  }
  return { attendees, skipped };
}
