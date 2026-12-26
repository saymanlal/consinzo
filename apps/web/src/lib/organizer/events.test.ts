import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { getContestDetailsAndStandings, listContestsWithCounts, registerUserForContest } from "../data-adapter";
import { readDb, writeDb, type StoredUser } from "../store";
import { toPublicContest } from "./contest-row";
import {
  allotPrizesFromStandings,
  bulkUpdateRegistrations,
  createAnnouncement,
  createEvent,
  createRegistration,
  deleteAnnouncement,
  deleteEvent,
  deleteRegistration,
  duplicateEvent,
  getOrganizerOverview,
  importRegistrations,
  listEventRegistrations,
  promoteWaitlist,
  saveEventPrizes,
  updateAnnouncement,
  updateEvent,
  updateRegistration,
  type EventInput,
  type OrganizerActor,
} from "./events";

const originalDataDir = process.env.CONSINZO_DATA_DIR;
let dataDir = "";

const ORGANIZER: OrganizerActor = { id: "org-1", isPlatformAdmin: false };
const OTHER_ORGANIZER: OrganizerActor = { id: "org-2", isPlatformAdmin: false };
const ADMIN: OrganizerActor = { id: "admin-1", isPlatformAdmin: true };

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

function user(id: string, username: string, roles: StoredUser["roles"]): StoredUser {
  return {
    id,
    username,
    email: `${username}@consinzo.test`,
    displayName: username.replace(/_/g, " "),
    bio: "",
    githubUrl: "",
    websiteUrl: "",
    roles,
    passwordHash: "hash",
    totalPoints: 0,
    challengesCompleted: 0,
    securityMissionsCompleted: 0,
    createdAt: new Date().toISOString(),
  };
}

beforeEach(() => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "consinzo-organizer-"));
  process.env.CONSINZO_DATA_DIR = dataDir;
  const db = readDb();
  db.users.push(
    user("org-1", "organizer_one", ["competition_organizer"]),
    user("org-2", "organizer_two", ["competition_organizer"]),
    user("admin-1", "admin_one", ["platform_admin"]),
    user("u-alice", "alice", ["developer"]),
    user("u-bob", "bob", ["developer"]),
    user("u-cara", "cara", ["developer"])
  );
  writeDb(db);
});

afterEach(() => {
  if (originalDataDir === undefined) delete process.env.CONSINZO_DATA_DIR;
  else process.env.CONSINZO_DATA_DIR = originalDataDir;
  fs.rmSync(dataDir, { recursive: true, force: true });
});

function hackathon(overrides: Partial<EventInput> = {}): EventInput {
  const start = Date.now() + 10 * DAY;
  return {
    slug: "spring-hack",
    title: "Spring Hack 2026",
    description: "A weekend hackathon for student builders.",
    contestType: "university",
    visibility: "public",
    status: "published",
    timezone: "Asia/Kolkata",
    minTeamSize: 2,
    maxTeamSize: 4,
    startsAt: new Date(start).toISOString(),
    endsAt: new Date(start + 36 * HOUR).toISOString(),
    challengeSlugs: [],
    event: {
      kind: "hackathon",
      format: "offline",
      capacity: 3,
      venue: { name: "Innovation Hall", city: "Bengaluru", country: "India" },
      prizes: {
        currency: "INR",
        tiers: [
          { id: "gold", label: "Winner", kind: "cash", amount: 50000, winners: 1, rankFrom: 1 },
          { id: "silver", label: "Runner-up", kind: "cash", amount: 20000, winners: 2, rankFrom: 2 },
        ],
      },
    },
    ...overrides,
  };
}

function liveContest(overrides: Partial<EventInput> = {}): EventInput {
  return {
    slug: "live-sprint",
    title: "Live Sprint",
    description: "A scored sprint that is already running.",
    contestType: "coding",
    visibility: "public",
    status: "published",
    startsAt: new Date(Date.now() - HOUR).toISOString(),
    endsAt: new Date(Date.now() + DAY).toISOString(),
    challengeSlugs: ["erc20-token-vault"],
    event: { kind: "contest", format: "online" },
    ...overrides,
  };
}

describe("organiser events", () => {
  it("creates an in-person event without challenges and reports its phase and prize pool", async () => {
    const created = await createEvent(ORGANIZER, hackathon());
    expect(created.event.kind).toBe("hackathon");
    expect(created.event.format).toBe("offline");
    expect(created.event.venue.city).toBe("Bengaluru");
    expect(created.phase).toBe("registration_open");
    expect(created.prizeSummary).toMatchObject({ currency: "INR", pool: 90000, allotted: 0, totalSlots: 3 });
    expect(created.registrationStats).toMatchObject({ total: 0, capacity: 3, seatsLeft: 3 });

    const overview = await getOrganizerOverview({
      id: "org-1",
      username: "organizer_one",
      displayName: "Organizer One",
      roles: ["competition_organizer"],
    });
    expect(overview.events.map((e) => e.slug)).toEqual(["spring-hack"]);
    expect(overview.auditLogs[0]).toMatchObject({ action: "contest.created", targetId: "spring-hack" });
  });

  it("refuses to publish an event that is not ready, but saves it as a draft", async () => {
    await expect(
      createEvent(ORGANIZER, hackathon({ event: { kind: "hackathon", format: "offline" } }))
    ).rejects.toMatchObject({ code: "EVENT_NOT_READY" });
    await expect(
      createEvent(ORGANIZER, liveContest({ slug: "no-challenges", challengeSlugs: [] }))
    ).rejects.toThrow(/needs at least one challenge/);
    await expect(
      createEvent(ORGANIZER, liveContest({ slug: "bad-challenge", challengeSlugs: ["does-not-exist"] }))
    ).rejects.toMatchObject({ code: "UNKNOWN_CHALLENGE" });
    await expect(
      createEvent(ORGANIZER, hackathon({ endsAt: new Date(Date.now() + DAY).toISOString() }))
    ).rejects.toMatchObject({ code: "INVALID_SCHEDULE" });

    const draft = await createEvent(
      ORGANIZER,
      hackathon({ status: "draft", event: { kind: "hackathon", format: "offline" } })
    );
    expect(draft.phase).toBe("draft");
    await expect(updateEvent(ORGANIZER, "spring-hack", { status: "published" })).rejects.toThrow(/needs a venue/);
    const published = await updateEvent(ORGANIZER, "spring-hack", {
      status: "published",
      event: { venue: { name: "Lab 2" } },
    });
    expect(published.status).toBe("published");
    expect(published.event.kind).toBe("hackathon");
  });

  it("rejects a slug that is already in use", async () => {
    await createEvent(ORGANIZER, hackathon());
    await expect(createEvent(ORGANIZER, hackathon())).rejects.toMatchObject({ code: "SLUG_TAKEN", status: 409 });
    expect(readDb().contests).toHaveLength(1);
  });

  it("keeps organisers out of each other's events but lets platform admins in", async () => {
    await createEvent(ORGANIZER, hackathon());
    await expect(updateEvent(OTHER_ORGANIZER, "spring-hack", { title: "Hijacked" })).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    await expect(listEventRegistrations(OTHER_ORGANIZER, "spring-hack")).rejects.toMatchObject({ status: 403 });
    await expect(deleteEvent(OTHER_ORGANIZER, "spring-hack")).rejects.toMatchObject({ status: 403 });
    const other = await getOrganizerOverview({ id: "org-2", username: "o2", displayName: "O2", roles: ["competition_organizer"] });
    expect(other.events).toEqual([]);

    const renamed = await updateEvent(ADMIN, "spring-hack", { title: "Spring Hack (admin edit)" });
    expect(renamed.title).toBe("Spring Hack (admin edit)");
  });

  it("edits fields, keeps untouched event details, and follows status rules", async () => {
    await createEvent(ORGANIZER, hackathon());
    const edited = await updateEvent(ORGANIZER, "spring-hack", {
      description: "Now with a mentor track and more seats.",
      maxTeamSize: 5,
      event: { capacity: 120, registrationMode: "approval" },
    });
    expect(edited.maxTeamSize).toBe(5);
    expect(edited.event.capacity).toBe(120);
    expect(edited.event.registrationMode).toBe("approval");
    expect(edited.event.venue.name).toBe("Innovation Hall");
    expect(edited.event.prizes.tiers).toHaveLength(2);

    await expect(updateEvent(ORGANIZER, "spring-hack", { minTeamSize: 9 })).rejects.toMatchObject({
      code: "INVALID_TEAM_SIZE",
    });
    await expect(updateEvent(ORGANIZER, "spring-hack", { timezone: "Mars/Olympus" })).rejects.toMatchObject({
      code: "INVALID_TIMEZONE",
    });

    expect((await updateEvent(ORGANIZER, "spring-hack", { status: "paused" })).phase).toBe("paused");
    await expect(updateEvent(ORGANIZER, "spring-hack", { status: "draft" })).rejects.toMatchObject({
      code: "INVALID_STATUS_CHANGE",
    });
    expect((await updateEvent(ORGANIZER, "spring-hack", { status: "cancelled" })).status).toBe("cancelled");
    expect((await updateEvent(ORGANIZER, "spring-hack", { status: "archived" })).status).toBe("archived");
  });

  it("locks the start time and challenges once a contest is underway with participants", async () => {
    await createEvent(ORGANIZER, liveContest());
    await updateEvent(ORGANIZER, "live-sprint", { challengeSlugs: ["erc20-token-vault", "reentrancy-vault-defense"] });
    await registerUserForContest("live-sprint", "u-alice");

    await expect(
      updateEvent(ORGANIZER, "live-sprint", { challengeSlugs: ["reentrancy-vault-defense"] })
    ).rejects.toMatchObject({ code: "EVENT_UNDERWAY", status: 409 });
    await expect(
      updateEvent(ORGANIZER, "live-sprint", { startsAt: new Date(Date.now() - 2 * HOUR).toISOString() })
    ).rejects.toMatchObject({ code: "EVENT_UNDERWAY" });
    await expect(updateEvent(ORGANIZER, "live-sprint", { status: "draft" })).rejects.toMatchObject({
      code: "EVENT_HAS_PARTICIPANTS",
    });

    const extended = await updateEvent(ORGANIZER, "live-sprint", {
      endsAt: new Date(Date.now() + 2 * DAY).toISOString(),
      title: "Live Sprint (extended)",
    });
    expect(extended.title).toBe("Live Sprint (extended)");
    expect(extended.registeredUserIds).toEqual(["u-alice"]);
  });

  it("duplicates an event as a future draft with no winners or attendees", async () => {
    const start = Date.now() - 3 * DAY;
    await createEvent(
      ORGANIZER,
      hackathon({
        status: "draft",
        startsAt: new Date(start).toISOString(),
        endsAt: new Date(start + 36 * HOUR).toISOString(),
      })
    );
    await saveEventPrizes(ORGANIZER, "spring-hack", {
      currency: "INR",
      tiers: [{ id: "gold", label: "Winner", amount: 50000, winners: 1 }],
      awards: [{ tierId: "gold", recipientKey: "alice", recipientLabel: "Alice", amount: 50000 }],
    });
    await createRegistration(ORGANIZER, "spring-hack", { fullName: "Walk In" });

    const copy = await duplicateEvent(ORGANIZER, "spring-hack");
    expect(copy.slug).toBe("spring-hack-copy");
    expect(copy.title).toBe("Spring Hack 2026 (copy)");
    expect(copy.status).toBe("draft");
    expect(Date.parse(copy.startsAt)).toBeGreaterThan(Date.now());
    expect((Date.parse(copy.startsAt) - start) % (7 * DAY)).toBe(0);
    expect(Date.parse(copy.endsAt) - Date.parse(copy.startsAt)).toBe(36 * HOUR);
    expect(copy.event.prizes.tiers).toHaveLength(1);
    expect(copy.event.prizes.awards).toEqual([]);
    expect(copy.registrationStats.total).toBe(0);

    expect((await duplicateEvent(ORGANIZER, "spring-hack")).slug).toBe("spring-hack-copy-2");
    await expect(duplicateEvent(ORGANIZER, "spring-hack", { slug: "spring-hack" })).rejects.toMatchObject({
      code: "SLUG_TAKEN",
    });
  });

  it("deletes an event and everything attached to it, but not while people are registered", async () => {
    await createEvent(ORGANIZER, hackathon());
    await createRegistration(ORGANIZER, "spring-hack", { fullName: "Asha Rao", email: "asha@example.com" });
    await expect(deleteEvent(ORGANIZER, "spring-hack")).rejects.toMatchObject({
      code: "EVENT_HAS_PARTICIPANTS",
      status: 409,
    });

    await updateEvent(ORGANIZER, "spring-hack", { status: "cancelled" });
    await deleteEvent(ORGANIZER, "spring-hack");
    const db = readDb();
    expect(db.contests).toEqual([]);
    expect(db.eventRegistrations).toEqual([]);
    await expect(updateEvent(ORGANIZER, "spring-hack", { title: "Gone event" })).rejects.toMatchObject({ status: 404 });
  });
});

describe("announcements", () => {
  it("posts, edits and deletes announcements, newest first", async () => {
    await createEvent(ORGANIZER, hackathon());
    const first = await createAnnouncement(ORGANIZER, "spring-hack", { title: "Venue change", body: "We moved to Hall B." });
    await new Promise((resolve) => setTimeout(resolve, 5));
    await createAnnouncement(ORGANIZER, "spring-hack", { title: "Food", body: "Lunch is at 1pm." });

    const edited = await updateAnnouncement(ORGANIZER, "spring-hack", first.id, {
      title: "Venue change (updated)",
      body: "We moved to Hall C.",
    });
    expect(edited.createdAt).toBe(first.createdAt);

    const overview = await getOrganizerOverview({ id: "org-1", username: "o", displayName: "O", roles: ["competition_organizer"] });
    expect(overview.events[0]!.announcements.map((a) => a.title)).toEqual(["Food", "Venue change (updated)"]);

    await deleteAnnouncement(ORGANIZER, "spring-hack", first.id);
    await expect(deleteAnnouncement(ORGANIZER, "spring-hack", first.id)).rejects.toMatchObject({ status: 404 });
    await expect(
      createAnnouncement(OTHER_ORGANIZER, "spring-hack", { title: "Spam", body: "Not allowed." })
    ).rejects.toMatchObject({ status: 403 });
  });
});

describe("registrations", () => {
  it("adds, edits, checks in and removes attendees who have no platform account", async () => {
    await createEvent(ORGANIZER, hackathon());
    const asha = await createRegistration(ORGANIZER, "spring-hack", {
      fullName: "  Asha Rao ",
      email: "Asha@Example.com",
      organization: "IIT Madras",
      teamName: "Byte Me",
    });
    expect(asha).toMatchObject({ fullName: "Asha Rao", email: "asha@example.com", status: "confirmed", source: "manual" });
    expect(asha.ticketCode).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}$/);

    await expect(
      createRegistration(ORGANIZER, "spring-hack", { fullName: "Asha Again", email: "asha@example.com" })
    ).rejects.toMatchObject({ code: "REGISTRATION_EXISTS", status: 409 });

    const checkedIn = await updateRegistration(ORGANIZER, "spring-hack", asha.id, { checkedIn: true, phone: "+91 90000 00000" });
    expect(checkedIn.checkedInAt).toBeTruthy();
    expect(checkedIn.phone).toBe("+91 90000 00000");

    const cancelled = await updateRegistration(ORGANIZER, "spring-hack", asha.id, { status: "cancelled" });
    expect(cancelled.checkedInAt).toBeUndefined();
    await expect(updateRegistration(ORGANIZER, "spring-hack", asha.id, { checkedIn: true })).rejects.toMatchObject({
      code: "NOT_CONFIRMED",
    });

    const walkIn = await createRegistration(ORGANIZER, "spring-hack", { fullName: "Door Guest", checkedIn: true });
    expect(walkIn).toMatchObject({ source: "walk_in", status: "confirmed" });
    expect(walkIn.checkedInAt).toBeTruthy();

    const page = await listEventRegistrations(ORGANIZER, "spring-hack");
    expect(page.stats).toMatchObject({ total: 2, confirmed: 1, cancelled: 1, checkedIn: 1, seatsLeft: 2 });
    expect(page.rows[0]!.fullName).toBe("Door Guest");

    await deleteRegistration(ORGANIZER, "spring-hack", asha.id);
    await expect(deleteRegistration(ORGANIZER, "spring-hack", asha.id)).rejects.toMatchObject({ status: 404 });
    expect((await listEventRegistrations(ORGANIZER, "spring-hack")).total).toBe(1);
  });

  it("enforces capacity, waitlists the overflow and promotes when a seat frees up", async () => {
    await createEvent(ORGANIZER, hackathon());
    const imported = await importRegistrations(ORGANIZER, "spring-hack", [
      { fullName: "One", email: "one@example.com" },
      { fullName: "Two", email: "two@example.com" },
      { fullName: "Two Again", email: "TWO@example.com" },
      { fullName: "Three", email: "three@example.com" },
      { fullName: "Four", email: "four@example.com" },
      { fullName: "Five" },
    ]);
    expect(imported).toEqual({ added: 5, waitlisted: 2, duplicates: 1 });

    await expect(createRegistration(ORGANIZER, "spring-hack", { fullName: "Six" })).rejects.toMatchObject({
      code: "EVENT_FULL",
      status: 409,
    });
    const six = await createRegistration(ORGANIZER, "spring-hack", { fullName: "Six", status: "waitlisted" });

    const waitlisted = await listEventRegistrations(ORGANIZER, "spring-hack", { status: "waitlisted" });
    expect(waitlisted.rows.map((r) => r.fullName)).toEqual(["Six", "Five", "Four"]);
    expect(waitlisted.stats).toMatchObject({ total: 6, confirmed: 3, waitlisted: 3, seatsLeft: 0 });

    const blocked = await bulkUpdateRegistrations(ORGANIZER, "spring-hack", [six.id], "confirm");
    expect(blocked.updated).toBe(0);
    expect(blocked.skipped[0]!.reason).toMatch(/at capacity/);
    expect((await promoteWaitlist(ORGANIZER, "spring-hack")).updated).toBe(0);

    const one = (await listEventRegistrations(ORGANIZER, "spring-hack", { q: "one@" })).rows[0]!;
    await bulkUpdateRegistrations(ORGANIZER, "spring-hack", [one.id], "cancel");
    const promoted = await promoteWaitlist(ORGANIZER, "spring-hack");
    expect(promoted.updated).toBe(1);
    const four = (await listEventRegistrations(ORGANIZER, "spring-hack", { q: "four@" })).rows[0]!;
    expect(four.status).toBe("confirmed");

    await updateEvent(ORGANIZER, "spring-hack", { event: { capacity: 10 } });
    expect((await promoteWaitlist(ORGANIZER, "spring-hack")).updated).toBe(2);
  });

  it("runs bulk actions and reports the rows it had to skip", async () => {
    await createEvent(ORGANIZER, hackathon({ event: { kind: "hackathon", format: "offline", venue: { name: "Hall" }, entryFee: 500 } }));
    const a = await createRegistration(ORGANIZER, "spring-hack", { fullName: "A" });
    const b = await createRegistration(ORGANIZER, "spring-hack", { fullName: "B", status: "pending" });
    expect(a.feeStatus).toBe("pending");

    const checkIn = await bulkUpdateRegistrations(ORGANIZER, "spring-hack", [a.id, b.id, "missing"], "check_in");
    expect(checkIn.updated).toBe(1);
    expect(checkIn.skipped).toEqual([
      { id: b.id, fullName: "B", reason: "B is pending. Confirm the registration before checking in." },
    ]);
    expect((await bulkUpdateRegistrations(ORGANIZER, "spring-hack", [a.id], "check_in")).updated).toBe(0);

    expect((await bulkUpdateRegistrations(ORGANIZER, "spring-hack", [a.id, b.id], "mark_paid")).updated).toBe(2);
    expect((await bulkUpdateRegistrations(ORGANIZER, "spring-hack", [b.id], "confirm")).updated).toBe(1);
    const stats = (await listEventRegistrations(ORGANIZER, "spring-hack")).stats;
    expect(stats).toMatchObject({ confirmed: 2, pending: 0, checkedIn: 1, feesPending: 0 });

    const removed = await bulkUpdateRegistrations(ORGANIZER, "spring-hack", [a.id, b.id], "delete");
    expect(removed.removed).toBe(2);
    expect(readDb().eventRegistrations).toEqual([]);
  });

  it("lists platform entrants beside manual attendees and keeps contest entry in step with status", async () => {
    await createEvent(ORGANIZER, hackathon());
    await registerUserForContest("spring-hack", "u-alice");
    await createRegistration(ORGANIZER, "spring-hack", { fullName: "Offline Omar" });

    let page = await listEventRegistrations(ORGANIZER, "spring-hack");
    const alice = page.rows.find((r) => r.username === "alice")!;
    expect(alice).toMatchObject({ id: "platform-u-alice", source: "platform", status: "confirmed", fullName: "alice" });
    expect(page.stats.confirmed).toBe(2);
    expect(readDb().eventRegistrations).toHaveLength(1);

    const checkedIn = await updateRegistration(ORGANIZER, "spring-hack", alice.id, { checkedIn: true, organization: "NIT Trichy" });
    expect(checkedIn.id).not.toBe(alice.id);
    expect(checkedIn.ticketCode).toBe(alice.ticketCode);
    expect(readDb().contests[0]!.registeredUserIds).toEqual(["u-alice"]);

    await updateRegistration(ORGANIZER, "spring-hack", checkedIn.id, { status: "cancelled" });
    expect(readDb().contests[0]!.registeredUserIds).toEqual([]);
    await expect(registerUserForContest("spring-hack", "u-alice")).rejects.toMatchObject({
      code: "REGISTRATION_CANCELLED",
    });

    await updateRegistration(ORGANIZER, "spring-hack", checkedIn.id, { status: "confirmed" });
    expect(readDb().contests[0]!.registeredUserIds).toEqual(["u-alice"]);

    const bob = await createRegistration(ORGANIZER, "spring-hack", { fullName: "Bob B", username: "@bob" });
    expect(bob.userId).toBe("u-bob");
    expect(readDb().contests[0]!.registeredUserIds).toEqual(["u-alice", "u-bob"]);
    await expect(
      createRegistration(ORGANIZER, "spring-hack", { fullName: "Bob Twice", username: "bob", status: "waitlisted" })
    ).rejects.toMatchObject({ code: "REGISTRATION_EXISTS" });
    await expect(
      createRegistration(ORGANIZER, "spring-hack", { fullName: "Ghost", username: "nobody", status: "waitlisted" })
    ).rejects.toMatchObject({ code: "USER_NOT_FOUND" });

    await deleteRegistration(ORGANIZER, "spring-hack", bob.id);
    expect(readDb().contests[0]!.registeredUserIds).toEqual(["u-alice"]);
    page = await listEventRegistrations(ORGANIZER, "spring-hack");
    expect(page.total).toBe(2);
  });

  it("applies the registration window, approval mode and waitlist to self-registration", async () => {
    await createEvent(
      ORGANIZER,
      hackathon({
        event: {
          kind: "hackathon",
          format: "offline",
          venue: { name: "Hall" },
          capacity: 1,
          registrationMode: "approval",
        },
      })
    );
    const pending = await registerUserForContest("spring-hack", "u-alice");
    expect(pending).toMatchObject({ registered: false, status: "pending" });
    expect(readDb().contests[0]!.registeredUserIds).toEqual([]);
    expect((await registerUserForContest("spring-hack", "u-alice")).status).toBe("pending");
    expect(readDb().eventRegistrations).toHaveLength(1);

    const row = (await listEventRegistrations(ORGANIZER, "spring-hack")).rows[0]!;
    await bulkUpdateRegistrations(ORGANIZER, "spring-hack", [row.id], "confirm");
    expect(readDb().contests[0]!.registeredUserIds).toEqual(["u-alice"]);
    expect(await registerUserForContest("spring-hack", "u-alice")).toMatchObject({ registered: true, status: "confirmed" });

    expect(await registerUserForContest("spring-hack", "u-bob")).toMatchObject({ registered: false, status: "waitlisted" });

    await updateEvent(ORGANIZER, "spring-hack", { event: { registrationMode: "invite" } });
    await expect(registerUserForContest("spring-hack", "u-cara")).rejects.toMatchObject({
      code: "REGISTRATION_INVITE_ONLY",
    });

    await updateEvent(ORGANIZER, "spring-hack", {
      event: {
        registrationMode: "open",
        capacity: 50,
        schedule: { registrationOpensAt: new Date(Date.now() + DAY).toISOString(), agenda: [] },
      },
    });
    await expect(registerUserForContest("spring-hack", "u-cara")).rejects.toMatchObject({
      code: "REGISTRATION_NOT_OPEN",
    });
  });
});

describe("prizes", () => {
  it("saves tiers and awards, stamps payout dates, and rejects impossible allotments", async () => {
    await createEvent(ORGANIZER, hackathon());
    const saved = await saveEventPrizes(ORGANIZER, "spring-hack", {
      currency: "usd",
      description: "Paid by bank transfer within 30 days.",
      tiers: [
        { id: "gold", label: "Winner", kind: "cash", amount: 1000, winners: 1 },
        { id: "swag", label: "Best design", kind: "swag", amount: 0, winners: 2 },
      ],
      awards: [
        { id: "aw1", tierId: "gold", recipientType: "team", recipientKey: "Byte Me", recipientLabel: "Byte Me", amount: 1000, status: "approved" },
      ],
    });
    expect(saved.prizeSummary).toMatchObject({ currency: "USD", pool: 1000, allotted: 1000, paid: 0, outstanding: 1000 });
    const allottedAt = saved.event.prizes.awards[0]!.allottedAt;
    expect(Date.parse(allottedAt)).toBeGreaterThan(Date.now() - 5000);

    const paid = await saveEventPrizes(ORGANIZER, "spring-hack", {
      ...saved.event.prizes,
      awards: [{ ...saved.event.prizes.awards[0]!, status: "paid", payoutMethod: "Bank transfer", payoutReference: "UTR-42" }],
    });
    expect(paid.event.prizes.awards[0]).toMatchObject({ status: "paid", allottedAt, payoutReference: "UTR-42" });
    expect(paid.event.prizes.awards[0]!.paidAt).toBeTruthy();
    expect(paid.prizeSummary).toMatchObject({ paid: 1000, outstanding: 0 });

    await expect(
      saveEventPrizes(ORGANIZER, "spring-hack", {
        ...paid.event.prizes,
        awards: [
          ...paid.event.prizes.awards,
          { tierId: "gold", recipientType: "team", recipientKey: "Second Team", amount: 1000 },
        ],
      })
    ).rejects.toMatchObject({ code: "INVALID_PRIZES" });
    await expect(saveEventPrizes(OTHER_ORGANIZER, "spring-hack", { tiers: [] })).rejects.toMatchObject({ status: 403 });

    const pub = toPublicContest((await listContestsWithCounts())[0]!);
    expect(pub.event.prizes.awards[0]!.payoutReference).toBeUndefined();
    expect(pub).not.toHaveProperty("registeredUserIds");
    expect(pub).not.toHaveProperty("organizerId");
  });

  it("allots open prize slots from the live standings", async () => {
    await createEvent(ORGANIZER, liveContest());
    await saveEventPrizes(ORGANIZER, "live-sprint", {
      currency: "INR",
      tiers: [
        { id: "gold", label: "Winner", amount: 5000, winners: 1, rankFrom: 1 },
        { id: "silver", label: "Runner-up", amount: 2000, winners: 1, rankFrom: 2 },
      ],
    });
    await expect(allotPrizesFromStandings(ORGANIZER, "live-sprint", "participant")).rejects.toMatchObject({
      code: "NO_STANDINGS",
    });

    const db = readDb();
    const at = new Date().toISOString();
    db.contests[0]!.registeredUserIds.push("u-alice", "u-bob", "u-cara");
    db.contestScores.push(
      { contestSlug: "live-sprint", userId: "u-alice", totalScore: 60, lastAcceptedAt: at },
      { contestSlug: "live-sprint", userId: "u-bob", totalScore: 100, lastAcceptedAt: at },
      { contestSlug: "live-sprint", userId: "u-cara", totalScore: 80, isDisqualified: true, lastAcceptedAt: at }
    );
    writeDb(db);
    expect((await getContestDetailsAndStandings("live-sprint"))!.standings[0]!.username).toBe("bob");

    const { event, added } = await allotPrizesFromStandings(ORGANIZER, "live-sprint", "participant");
    expect(added).toBe(2);
    expect(event.event.prizes.awards.map((a) => [a.tierId, a.recipientKey, a.amount])).toEqual([
      ["gold", "bob", 5000],
      ["silver", "alice", 2000],
    ]);
    expect(event.prizeSummary).toMatchObject({ pool: 7000, allotted: 7000, unallotted: 0 });
    expect((await allotPrizesFromStandings(ORGANIZER, "live-sprint", "participant")).added).toBe(0);
  });
});
