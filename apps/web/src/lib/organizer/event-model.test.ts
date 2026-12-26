import { describe, expect, it } from "vitest";
import {
  EVENT_KINDS,
  EVENT_KIND_PRESETS,
  allotPrizesFromRanking,
  buildAgendaFromPreset,
  computeEventPhase,
  emptyEventDetails,
  evaluateRegistrationGate,
  filterRegistrations,
  formatDuration,
  isoToZonedInput,
  makeTicketCode,
  normalizeEventDetails,
  parseAttendeeImport,
  parseCsv,
  registrationsToCsv,
  shiftEventDates,
  slugify,
  summarizePrizes,
  summarizeRegistrations,
  toPublicEventDetails,
  validatePrizes,
  validateSchedule,
  zonedInputToIso,
  type EventPrizes,
  type EventRegistration,
} from "./event-model";

const START = "2026-03-14T04:00:00.000Z";
const END = "2026-03-15T12:00:00.000Z";

function registration(overrides: Partial<EventRegistration> = {}): EventRegistration {
  return {
    id: "r1",
    contestSlug: "spring-hack",
    fullName: "Asha Rao",
    role: "participant",
    status: "confirmed",
    feeStatus: "not_required",
    source: "manual",
    ticketCode: "ABCD-EFGH",
    createdAt: START,
    updatedAt: START,
    ...overrides,
  };
}

describe("event kinds", () => {
  it("has a preset for every kind, with an agenda that starts at the event start", () => {
    for (const kind of EVENT_KINDS) {
      const preset = EVENT_KIND_PRESETS[kind];
      expect(preset.kind).toBe(kind);
      expect(preset.maxTeamSize).toBeGreaterThanOrEqual(preset.minTeamSize);
      const agenda = buildAgendaFromPreset(kind, START);
      expect(agenda.length).toBeGreaterThan(0);
      expect(agenda[0]!.startsAt).toBe(START);
      expect(new Set(agenda.map((a) => a.id)).size).toBe(agenda.length);
    }
  });

  it("slugifies titles with accents and punctuation", () => {
    expect(slugify("  Café Hack — Spring '26!  ")).toBe("cafe-hack-spring-26");
  });
});

describe("normalizeEventDetails", () => {
  it("returns safe defaults for missing or malformed input", () => {
    expect(normalizeEventDetails(null)).toEqual(emptyEventDetails("contest"));
    expect(normalizeEventDetails("nope").kind).toBe("contest");
    const odd = normalizeEventDetails({ kind: "rave", format: "moon", capacity: -4, venue: [] });
    expect(odd.kind).toBe("contest");
    expect(odd.format).toBe("online");
    expect(odd.capacity).toBe(1);
  });

  it("drops unsafe links, orphan awards and agenda rows without a start", () => {
    const event = normalizeEventDetails({
      kind: "hackathon",
      format: "offline",
      venue: { name: "  Hall A ", mapUrl: "javascript:alert(1)", onlineUrl: "https://meet.example/x" },
      schedule: {
        agenda: [
          { title: "Later", startsAt: "2026-03-14T09:00:00Z", kind: "talk" },
          { title: "No start" },
          { title: "Earlier", startsAt: "2026-03-14T05:00:00Z", endsAt: "2026-03-14T04:00:00Z" },
        ],
      },
      prizes: {
        currency: "usd",
        tiers: [{ id: "t1", label: "Winner", amount: 500.129, winners: 2 }],
        awards: [
          { tierId: "t1", recipientKey: "asha", status: "paid", paidAt: "2026-03-16T00:00:00Z" },
          { tierId: "missing", recipientKey: "ghost" },
        ],
      },
    });
    expect(event.venue).toMatchObject({ name: "Hall A", onlineUrl: "https://meet.example/x" });
    expect(event.venue.mapUrl).toBeUndefined();
    expect(event.schedule.agenda.map((a) => a.title)).toEqual(["Earlier", "Later"]);
    expect(event.schedule.agenda[0]!.endsAt).toBeUndefined();
    expect(event.prizes.currency).toBe("USD");
    expect(event.prizes.tiers[0]!.amount).toBe(500.13);
    expect(event.prizes.awards).toHaveLength(1);
    expect(event.prizes.awards[0]!.recipientLabel).toBe("asha");
  });

  it("hides organiser-only details from the public view", () => {
    const event = normalizeEventDetails({
      internalNotes: "budget approved by finance",
      prizes: {
        tiers: [{ id: "t1", label: "Winner", amount: 100, winners: 4 }],
        awards: [
          { tierId: "t1", recipientKey: "asha", payoutReference: "UTR123", note: "bank", status: "paid" },
          { tierId: "t1", recipientKey: "ravi", status: "withheld" },
          { tierId: "t1", recipientType: "attendee", recipientKey: "reg-9", recipientLabel: "Meera", status: "approved" },
          { tierId: "t1", recipientKey: "kabir", status: "pending" },
        ],
      },
    });
    const pub = toPublicEventDetails(event);
    expect(pub.internalNotes).toBeUndefined();
    expect(pub.prizes.awards.map((a) => a.recipientLabel)).toEqual(["asha", "Meera"]);
    expect(pub.prizes.awards[0]!.payoutReference).toBeUndefined();
    expect(pub.prizes.awards[0]!.note).toBeUndefined();
    expect(pub.prizes.awards[1]!.recipientKey).toBe("");
  });
});

describe("schedule", () => {
  const base = { status: "published", startsAt: START, endsAt: END };

  it("derives the phase from status, dates and the registration window", () => {
    const event = {
      schedule: {
        registrationOpensAt: "2026-03-01T00:00:00.000Z",
        registrationClosesAt: "2026-03-10T00:00:00.000Z",
        agenda: [],
      },
    };
    expect(computeEventPhase({ ...base, status: "draft" }, START)).toBe("draft");
    expect(computeEventPhase({ ...base, event }, "2026-02-20T00:00:00.000Z")).toBe("scheduled");
    expect(computeEventPhase({ ...base, event }, "2026-03-05T00:00:00.000Z")).toBe("registration_open");
    expect(computeEventPhase({ ...base, event }, "2026-03-12T00:00:00.000Z")).toBe("registration_closed");
    expect(computeEventPhase({ ...base, event }, "2026-03-14T08:00:00.000Z")).toBe("live");
    expect(computeEventPhase({ ...base, event }, "2026-03-16T00:00:00.000Z")).toBe("ended");
    expect(computeEventPhase(base, "2026-03-01T00:00:00.000Z")).toBe("registration_open");
  });

  it("reports impossible dates as errors and odd ones as warnings", () => {
    expect(validateSchedule({ startsAt: END, endsAt: START })[0]).toMatchObject({
      field: "endsAt",
      level: "error",
    });
    const issues = validateSchedule({
      startsAt: START,
      endsAt: END,
      schedule: {
        registrationOpensAt: "2026-03-10T00:00:00.000Z",
        registrationClosesAt: "2026-03-09T00:00:00.000Z",
        resultsAt: "2026-03-14T10:00:00.000Z",
        agenda: [
          { id: "a", title: "Keynote", kind: "talk", startsAt: START, endsAt: "2026-03-14T06:00:00.000Z" },
          { id: "b", title: "Panel", kind: "talk", startsAt: "2026-03-14T05:00:00.000Z" },
          { id: "c", title: "Afterparty", kind: "networking", startsAt: "2026-03-20T05:00:00.000Z" },
        ],
      },
    });
    const byField = Object.fromEntries(issues.map((i) => [i.field, i.level]));
    expect(byField.registrationClosesAt).toBe("error");
    expect(byField.resultsAt).toBe("warning");
    expect(byField["agenda.b"]).toBe("warning");
    expect(byField["agenda.c"]).toBe("warning");
    expect(validateSchedule({ startsAt: START, endsAt: END })).toEqual([]);
  });

  it("does not flag overlapping agenda items that are in different rooms", () => {
    const issues = validateSchedule({
      startsAt: START,
      endsAt: END,
      schedule: {
        agenda: [
          { id: "a", title: "Track A", kind: "talk", startsAt: START, endsAt: "2026-03-14T06:00:00.000Z", location: "Hall 1" },
          { id: "b", title: "Track B", kind: "talk", startsAt: "2026-03-14T05:00:00.000Z", location: "Hall 2" },
        ],
      },
    });
    expect(issues).toEqual([]);
  });

  it("shifts every date together when an event is duplicated", () => {
    const event = normalizeEventDetails({
      schedule: {
        registrationClosesAt: "2026-03-10T00:00:00.000Z",
        agenda: [{ id: "a", title: "Kickoff", startsAt: START, endsAt: "2026-03-14T05:00:00.000Z" }],
      },
    });
    const week = 7 * 86_400_000;
    const shifted = shiftEventDates(event, week);
    expect(shifted.schedule.registrationClosesAt).toBe("2026-03-17T00:00:00.000Z");
    expect(shifted.schedule.agenda[0]).toMatchObject({
      startsAt: "2026-03-21T04:00:00.000Z",
      endsAt: "2026-03-21T05:00:00.000Z",
    });
    expect(shifted.schedule.resultsAt).toBeUndefined();
  });

  it("formats durations compactly", () => {
    expect(formatDuration(START, "2026-03-14T06:30:00.000Z")).toBe("2h 30m");
    expect(formatDuration(START, END)).toBe("1d 8h");
    expect(formatDuration(END, START)).toBe("");
  });
});

describe("time zones", () => {
  it("reads a wall-clock time in the event's zone", () => {
    expect(zonedInputToIso("2026-03-14T09:30", "Asia/Kolkata")).toBe("2026-03-14T04:00:00.000Z");
    expect(zonedInputToIso("2026-03-14T09:30", "UTC")).toBe("2026-03-14T09:30:00.000Z");
    expect(zonedInputToIso("2026-01-15T09:00", "America/New_York")).toBe("2026-01-15T14:00:00.000Z");
    expect(zonedInputToIso("2026-07-15T09:00", "America/New_York")).toBe("2026-07-15T13:00:00.000Z");
    expect(zonedInputToIso("not a date", "UTC")).toBe("");
  });

  it("round-trips through the input format, including across a clock change", () => {
    for (const zone of ["Asia/Kolkata", "America/Los_Angeles", "Europe/London", "Australia/Lord_Howe"]) {
      for (const wall of ["2026-03-08T09:15", "2026-11-01T23:45", "2026-06-30T00:00"]) {
        expect(isoToZonedInput(zonedInputToIso(wall, zone), zone)).toBe(wall);
      }
    }
    expect(isoToZonedInput(undefined, "UTC")).toBe("");
  });

  it("falls back to UTC for an unknown zone", () => {
    expect(zonedInputToIso("2026-03-14T09:30", "Mars/Olympus")).toBe("2026-03-14T09:30:00.000Z");
  });
});

describe("prizes", () => {
  const prizes: EventPrizes = {
    currency: "INR",
    tiers: [
      { id: "gold", label: "Winner", kind: "cash", amount: 50000, winners: 1, rankFrom: 1 },
      { id: "silver", label: "Runner-up", kind: "cash", amount: 25000, winners: 2, rankFrom: 2 },
      { id: "swag", label: "Best design", kind: "swag", amount: 0, winners: 1 },
    ],
    awards: [
      {
        id: "a1",
        tierId: "gold",
        recipientType: "participant",
        recipientKey: "asha",
        recipientLabel: "Asha",
        amount: 50000,
        status: "paid",
        allottedAt: END,
        paidAt: END,
      },
    ],
  };

  it("totals the pool, what is allotted and what is paid", () => {
    const summary = summarizePrizes(prizes);
    expect(summary.pool).toBe(100000);
    expect(summary.allotted).toBe(50000);
    expect(summary.paid).toBe(50000);
    expect(summary.outstanding).toBe(0);
    expect(summary.unallotted).toBe(50000);
    expect(summary.totalSlots).toBe(4);
    expect(summary.filledSlots).toBe(1);
    expect(summary.tiers.find((t) => t.tierId === "silver")!.remainingSlots).toBe(2);
  });

  it("does not count a withheld award as money owed, but keeps its slot", () => {
    const summary = summarizePrizes({
      ...prizes,
      awards: [{ ...prizes.awards[0]!, status: "withheld", paidAt: undefined }],
    });
    expect(summary.allotted).toBe(0);
    expect(summary.filledSlots).toBe(1);
  });

  it("fills empty slots from the ranking without touching existing awards", () => {
    let n = 0;
    const awards = allotPrizesFromRanking(
      prizes,
      ["asha", "ravi", "meera", "kabir", "zoya"].map((u) => ({
        recipientType: "participant" as const,
        recipientKey: u,
        recipientLabel: u,
      })),
      END,
      () => `new_${++n}`
    );
    expect(awards[0]).toEqual(prizes.awards[0]);
    expect(awards.slice(1).map((a) => [a.tierId, a.recipientKey, a.amount, a.status])).toEqual([
      ["silver", "ravi", 25000, "pending"],
      ["silver", "meera", 25000, "pending"],
      ["swag", "kabir", 0, "pending"],
    ]);
    expect(validatePrizes({ ...prizes, awards })).toEqual([]);
  });

  it("rejects more winners than slots, overspending and duplicates", () => {
    const extra = { ...prizes.awards[0]!, id: "a2", recipientKey: "ravi", recipientLabel: "Ravi" };
    expect(validatePrizes({ ...prizes, awards: [...prizes.awards, extra] })[0]).toContain("only 1 slot");
    const dupe = { ...prizes.awards[0]!, id: "a3", tierId: "silver", amount: 1 };
    expect(
      validatePrizes({ ...prizes, awards: [dupe, { ...dupe, id: "a4", recipientKey: "ASHA" }] })
    ).toContain("Asha is allotted the same prize twice.");
    expect(
      validatePrizes({ ...prizes, awards: [{ ...prizes.awards[0]!, amount: 60000 }] })
    ).toContain('"Winner" allots more than its budget.');
  });
});

describe("registrations", () => {
  const open = { status: "published", startsAt: START, endsAt: END };
  const before = "2026-03-01T00:00:00.000Z";

  it("confirms, queues or rejects a self-registration", () => {
    expect(evaluateRegistrationGate(open, 0, before).outcome).toBe("confirmed");
    expect(evaluateRegistrationGate({ ...open, status: "paused" }, 0, before)).toMatchObject({
      outcome: "rejected",
      code: "CONTEST_NOT_OPEN",
    });
    expect(evaluateRegistrationGate(open, 0, "2026-04-01T00:00:00.000Z")).toMatchObject({
      code: "CONTEST_ENDED",
    });

    const event = normalizeEventDetails({
      capacity: 2,
      registrationMode: "approval",
      schedule: { registrationOpensAt: "2026-02-20T00:00:00Z", registrationClosesAt: "2026-03-10T00:00:00Z" },
    });
    expect(evaluateRegistrationGate({ ...open, event }, 0, "2026-02-01T00:00:00.000Z")).toMatchObject({
      code: "REGISTRATION_NOT_OPEN",
    });
    expect(evaluateRegistrationGate({ ...open, event }, 0, before).outcome).toBe("pending");
    expect(evaluateRegistrationGate({ ...open, event }, 2, before).outcome).toBe("waitlisted");
    expect(evaluateRegistrationGate({ ...open, event }, 0, "2026-03-11T00:00:00.000Z")).toMatchObject({
      code: "REGISTRATION_CLOSED",
    });
    expect(
      evaluateRegistrationGate({ ...open, event: { ...event, registrationMode: "invite" } }, 0, before)
    ).toMatchObject({ code: "REGISTRATION_INVITE_ONLY" });
  });

  it("counts seats, check-ins and unpaid fees", () => {
    const stats = summarizeRegistrations(
      [
        registration({ checkedInAt: START }),
        registration({ id: "r2", feeStatus: "pending" }),
        registration({ id: "r3", status: "waitlisted" }),
        registration({ id: "r4", status: "cancelled", feeStatus: "pending", checkedInAt: START }),
        registration({ id: "r5", status: "pending" }),
      ],
      3
    );
    expect(stats).toMatchObject({
      total: 5,
      confirmed: 2,
      pending: 1,
      waitlisted: 1,
      cancelled: 1,
      checkedIn: 1,
      feesPending: 1,
      seatsLeft: 1,
    });
    expect(summarizeRegistrations([]).seatsLeft).toBeUndefined();
  });

  it("filters by text, status, role and check-in", () => {
    const rows = [
      registration({ id: "r1", fullName: "Asha Rao", email: "asha@example.com", checkedInAt: START }),
      registration({ id: "r2", fullName: "Ravi Menon", organization: "IIT Madras", role: "mentor" }),
      registration({ id: "r3", fullName: "Zoya Khan", status: "waitlisted", ticketCode: "ZZZZ-9999" }),
    ];
    const ids = (f: Parameters<typeof filterRegistrations>[1]) => filterRegistrations(rows, f).map((r) => r.id);
    expect(ids({ q: "iit" })).toEqual(["r2"]);
    expect(ids({ q: "zzzz" })).toEqual(["r3"]);
    expect(ids({ status: "checked_in" })).toEqual(["r1"]);
    expect(ids({ status: "not_checked_in" })).toEqual(["r2"]);
    expect(ids({ status: "waitlisted" })).toEqual(["r3"]);
    expect(ids({ role: "mentor", status: "all" })).toEqual(["r2"]);
    expect(ids({})).toEqual(["r1", "r2", "r3"]);
  });

  it("makes readable ticket codes with no look-alike characters", () => {
    const code = makeTicketCode(new Uint8Array([0, 1, 2, 3, 250, 251, 252, 253]));
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);
    expect(code).not.toMatch(/[IOL01]/);
  });
});

describe("csv", () => {
  it("parses quoted cells, doubled quotes, CRLF and blank lines", () => {
    expect(parseCsv('a,"b, c","say ""hi"""\r\n\r\n1,2,3\n')).toEqual([
      ["a", "b, c", 'say "hi"'],
      ["1", "2", "3"],
    ]);
  });

  it("imports attendees using the header row, skipping bad rows", () => {
    const { attendees, skipped } = parseAttendeeImport(
      [
        "Name,Email,College,Team,Role,Mobile",
        'Asha Rao,ASHA@Example.com,"IIT, Madras",Byte Me,mentor,+91 90000 00000',
        ",ravi@example.com,,,wizard,",
        "Broken Email,not-an-email,,,,",
        ",,,,,",
      ].join("\n")
    );
    expect(skipped).toBe(1);
    expect(attendees).toEqual([
      {
        fullName: "Asha Rao",
        email: "asha@example.com",
        phone: "+91 90000 00000",
        organization: "IIT, Madras",
        teamName: "Byte Me",
        role: "mentor",
        notes: undefined,
      },
      {
        fullName: "ravi",
        email: "ravi@example.com",
        phone: undefined,
        organization: undefined,
        teamName: undefined,
        role: undefined,
        notes: undefined,
      },
    ]);
  });

  it("imports headerless and tab-separated rows by position", () => {
    const { attendees } = parseAttendeeImport("Meera Iyer\tmeera@example.com\t98765\tAcme\tRed");
    expect(attendees[0]).toMatchObject({
      fullName: "Meera Iyer",
      email: "meera@example.com",
      phone: "98765",
      organization: "Acme",
      teamName: "Red",
    });
  });

  it("exports registrations and neutralises spreadsheet formulas", () => {
    const csv = registrationsToCsv([
      registration({ fullName: "=HYPERLINK(\"http://x\")", notes: "likes, commas" }),
    ]);
    const [header, row] = parseCsv(csv);
    expect(header![1]).toBe("Full name");
    expect(row![1]).toBe("'=HYPERLINK(\"http://x\")");
    expect(row![13]).toBe("likes, commas");
  });
});
