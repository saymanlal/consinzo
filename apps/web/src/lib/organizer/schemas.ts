import { z } from "zod";
import {
  ATTENDEE_ROLES,
  FEE_STATUSES,
  REGISTRATION_SOURCES,
  REGISTRATION_STATUSES,
} from "./event-model";
import { BULK_ACTIONS } from "./events";

const isoDate = z.string().refine((value) => Number.isFinite(Date.parse(value)), "Enter a valid date and time.");

const FairPlaySchema = z
  .object({
    plagiarismCheckEnabled: z.boolean(),
    similarityThreshold: z.number().int().min(50).max(99),
    lockSolutionsDuringContest: z.boolean(),
    blockCopyPaste: z.boolean(),
    freezeMinutesBeforeEnd: z.number().int().min(0).max(720),
  })
  .partial();

/**
 * Event details are bounded and cleaned by `normalizeEventDetails`, so the request only
 * has to be an object of a sane size.
 */
const EventDetailsSchema = z
  .record(z.unknown())
  .refine((value) => JSON.stringify(value).length <= 200_000, "Event details are too large.");

const EventFields = {
  title: z.string().trim().min(4).max(120),
  description: z.string().trim().min(10).max(4000),
  contestType: z.enum(["coding", "security", "university", "sponsored"]),
  visibility: z.enum(["public", "private"]),
  organizationName: z.string().trim().max(100),
  timezone: z.string().min(2).max(60),
  minTeamSize: z.number().int().min(1).max(20),
  maxTeamSize: z.number().int().min(1).max(20),
  eligibility: z.string().max(500),
  rules: z.string().max(8000),
  scoringMethod: z.enum(["points", "icpc-penalty"]),
  fairPlay: FairPlaySchema,
  startsAt: isoDate,
  endsAt: isoDate,
  challengeSlugs: z.array(z.string().regex(/^[a-z0-9-]+$/)).max(200),
  event: EventDetailsSchema,
};

export const CreateEventSchema = z.object({
  slug: z
    .string()
    .min(3)
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and single hyphens."),
  title: EventFields.title,
  description: EventFields.description,
  contestType: EventFields.contestType,
  visibility: EventFields.visibility.default("public"),
  status: z.enum(["draft", "published"]).default("published"),
  organizationName: EventFields.organizationName.optional(),
  timezone: EventFields.timezone.optional(),
  minTeamSize: EventFields.minTeamSize.optional(),
  maxTeamSize: EventFields.maxTeamSize.optional(),
  eligibility: EventFields.eligibility.optional(),
  rules: EventFields.rules.optional(),
  scoringMethod: EventFields.scoringMethod.optional(),
  fairPlay: EventFields.fairPlay.optional(),
  startsAt: EventFields.startsAt,
  endsAt: EventFields.endsAt,
  challengeSlugs: EventFields.challengeSlugs.default([]),
  event: EventFields.event.optional(),
});

export const UpdateEventSchema = z
  .object({
    ...EventFields,
    status: z.enum(["draft", "published", "paused", "cancelled", "archived"]),
    /** Kept for older clients: posts an announcement alongside the update. */
    announcement: z.object({
      title: z.string().trim().min(3).max(120),
      body: z.string().trim().min(5).max(2000),
    }),
  })
  .partial();

export const DuplicateEventSchema = z
  .object({
    title: z.string().trim().min(4).max(120),
    slug: z.string().trim().min(3).max(80),
    startsAt: isoDate,
  })
  .partial();

export const AnnouncementSchema = z.object({
  title: z.string().trim().min(3).max(120),
  body: z.string().trim().min(5).max(2000),
});

export const PrizesSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("save"), prizes: EventDetailsSchema }),
  z.object({ action: z.literal("allot"), basis: z.enum(["participant", "team"]).default("participant") }),
]);

const optionalText = (max: number) => z.string().trim().max(max).optional();

const RegistrationFields = {
  fullName: z.string().trim().min(2).max(120),
  email: z.union([z.string().trim().email().max(200), z.literal("")]).optional(),
  phone: optionalText(32),
  organization: optionalText(160),
  teamName: optionalText(80),
  role: z.enum(ATTENDEE_ROLES).optional(),
  status: z.enum(REGISTRATION_STATUSES).optional(),
  feeStatus: z.enum(FEE_STATUSES).optional(),
  notes: optionalText(500),
  checkedIn: z.boolean().optional(),
};

const ImportedAttendeeSchema = z.object({
  fullName: RegistrationFields.fullName,
  email: z.string().trim().email().max(200).optional(),
  phone: optionalText(32),
  organization: optionalText(160),
  teamName: optionalText(80),
  role: z.enum(ATTENDEE_ROLES).optional(),
  notes: optionalText(500),
});

export const RegistrationActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("create"),
    ...RegistrationFields,
    source: z.enum(REGISTRATION_SOURCES).optional(),
    username: optionalText(60),
  }),
  z.object({
    action: z.literal("import"),
    attendees: z.array(ImportedAttendeeSchema).min(1).max(2000),
  }),
  z.object({
    action: z.literal("bulk"),
    ids: z.array(z.string().min(1).max(80)).min(1).max(2000),
    operation: z.enum(BULK_ACTIONS),
  }),
  z.object({ action: z.literal("promote_waitlist") }),
]);

export const UpdateRegistrationSchema = z
  .object({ ...RegistrationFields, fullName: RegistrationFields.fullName.optional() })
  .refine((value) => Object.keys(value).length > 0, "Nothing to update.");

const STATUS_FILTERS = [...REGISTRATION_STATUSES, "checked_in", "not_checked_in", "all"] as const;

export const RegistrationQuerySchema = z.object({
  q: z.string().max(120).optional(),
  status: z.enum(STATUS_FILTERS).optional(),
  role: z.enum([...ATTENDEE_ROLES, "all"] as const).optional(),
  source: z.enum([...REGISTRATION_SOURCES, "all"] as const).optional(),
  page: z.coerce.number().int().min(1).max(100000).optional(),
  pageSize: z.coerce.number().int().min(1).max(200).optional(),
  format: z.enum(["json", "csv"]).optional(),
});
