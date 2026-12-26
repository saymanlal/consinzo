"use client";

import React, { useDeferredValue, useEffect, useMemo, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Pencil,
  Search,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { Button, Input, Textarea } from "@consinzo/ui";
import {
  ATTENDEE_ROLES,
  FEE_STATUSES,
  REGISTRATION_STATUSES,
  formatInZone,
  humanize,
  parseAttendeeImport,
  type AttendeeRole,
  type FeeStatus,
  type RegistrationStatus,
} from "@/lib/organizer/event-model";
import {
  OVERVIEW_KEY,
  api,
  errorMessage,
  registrationsKey,
  type BulkResult,
  type EventRegistration,
  type ImportResult,
  type OrganizerEvent,
  type RegistrationPage,
} from "./api";
import { useOrganizer } from "./context";
import { ConfirmDialog, Dialog, EmptyState, Field, IconButton, Panel, PanelHeader, Select, Spinner, Stat, StatusBadge } from "./ui";

const PAGE_SIZE = 50;

const STATUS_FILTERS = [
  { value: "all", label: "Everyone" },
  { value: "confirmed", label: "Confirmed" },
  { value: "pending", label: "Pending approval" },
  { value: "waitlisted", label: "Waitlisted" },
  { value: "cancelled", label: "Cancelled" },
  { value: "checked_in", label: "Checked in" },
  { value: "not_checked_in", label: "Not checked in yet" },
] as const;

type BulkOperation = "confirm" | "waitlist" | "cancel" | "check_in" | "undo_check_in" | "mark_paid" | "delete";

interface AttendeeForm {
  fullName: string;
  email: string;
  phone: string;
  organization: string;
  teamName: string;
  role: AttendeeRole;
  status: RegistrationStatus;
  feeStatus: FeeStatus;
  username: string;
  notes: string;
  checkedIn: boolean;
}

function toForm(row: EventRegistration | undefined, hasFee: boolean): AttendeeForm {
  return {
    fullName: row?.fullName ?? "",
    email: row?.email ?? "",
    phone: row?.phone ?? "",
    organization: row?.organization ?? "",
    teamName: row?.teamName ?? "",
    role: row?.role ?? "participant",
    status: row?.status ?? "confirmed",
    feeStatus: row?.feeStatus ?? (hasFee ? "pending" : "not_required"),
    username: row?.username ?? "",
    notes: row?.notes ?? "",
    checkedIn: Boolean(row?.checkedInAt),
  };
}

export function RegistrationsPanel({ event }: { event: OrganizerEvent }) {
  const { notify } = useOrganizer();
  const queryClient = useQueryClient();
  const slug = event.slug;
  const base = `/api/v1/organizer/events/${slug}/registrations`;
  const zone = event.timezone ?? "UTC";
  const inPerson = event.event.format !== "online";

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<(typeof STATUS_FILTERS)[number]["value"]>("all");
  const [role, setRole] = useState("all");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [dialog, setDialog] = useState<
    | { kind: "form"; row?: EventRegistration; walkIn?: boolean }
    | { kind: "import" }
    | { kind: "delete"; ids: string[]; label: string }
    | null
  >(null);
  const q = useDeferredValue(search.trim());

  useEffect(() => setPage(1), [q, status, role]);

  const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) });
  if (q) params.set("q", q);
  if (status !== "all") params.set("status", status);
  if (role !== "all") params.set("role", role);
  const queryString = params.toString();

  const { data, isLoading, isFetching, error } = useQuery<RegistrationPage>({
    queryKey: [...registrationsKey(slug), queryString],
    queryFn: () => api<RegistrationPage>(`${base}?${queryString}`),
    placeholderData: keepPreviousData,
    staleTime: 15_000,
  });

  const rows = useMemo(() => data?.rows ?? [], [data]);
  const stats = data?.stats ?? event.registrationStats;
  const lastPage = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const pageIds = useMemo(() => rows.map((r) => r.id), [rows]);
  const allOnPageSelected = pageIds.length > 0 && pageIds.every((id) => selected.has(id));

  /** After any change: reload the list and the counters shown on other tabs. */
  function refresh() {
    setSelected(new Set());
    void queryClient.invalidateQueries({ queryKey: registrationsKey(slug) });
    void queryClient.invalidateQueries({ queryKey: OVERVIEW_KEY });
  }

  const bulk = useMutation({
    mutationFn: ({ ids, operation }: { ids: string[]; operation: BulkOperation }) =>
      api<{ result: BulkResult }>(base, { method: "POST", body: { action: "bulk", ids, operation } }),
    onSuccess: ({ result }, { operation }) => {
      const done = operation === "delete" ? result.removed : result.updated;
      if (done > 0) {
        notify("success", `${done} ${done === 1 ? "attendee" : "attendees"} ${operation === "delete" ? "removed" : "updated"}.`);
      }
      if (result.skipped.length > 0) {
        notify(
          "error",
          `${result.skipped.length} skipped. ${result.skipped[0]!.reason}${result.skipped.length > 1 ? " (and others)" : ""}`
        );
      } else if (done === 0) {
        notify("success", "Nothing needed changing.");
      }
      setDialog(null);
      refresh();
    },
    onError: (err) => {
      notify("error", errorMessage(err));
      setDialog(null);
    },
  });

  const promote = useMutation({
    mutationFn: () => api<{ result: BulkResult }>(base, { method: "POST", body: { action: "promote_waitlist" } }),
    onSuccess: ({ result }) => {
      notify(
        result.updated > 0 ? "success" : "error",
        result.updated > 0
          ? `${result.updated} moved from the waitlist to confirmed.`
          : "No seats are free. Raise the capacity or cancel a registration first."
      );
      refresh();
    },
    onError: (err) => notify("error", errorMessage(err)),
  });

  function toggle(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function togglePage() {
    setSelected((current) => {
      const next = new Set(current);
      for (const id of pageIds) {
        if (allOnPageSelected) next.delete(id);
        else next.add(id);
      }
      return next;
    });
  }

  const exportParams = new URLSearchParams({ format: "csv" });
  if (q) exportParams.set("q", q);
  if (status !== "all") exportParams.set("status", status);
  if (role !== "all") exportParams.set("role", role);
  const selectedIds = [...selected];
  const busyId = bulk.isPending && bulk.variables.ids.length === 1 ? bulk.variables.ids[0] : undefined;

  return (
    <>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          <Stat
            label="Confirmed"
            value={stats.confirmed}
            note={stats.capacity !== undefined ? `of ${stats.capacity} seats` : "No seat limit"}
          />
          <Stat
            label="Seats left"
            value={stats.seatsLeft ?? "∞"}
            tone={stats.seatsLeft === 0 ? "bad" : "neutral"}
          />
          <Stat label="Pending approval" value={stats.pending} tone={stats.pending > 0 ? "warn" : "neutral"} />
          <Stat label="Waitlisted" value={stats.waitlisted} tone={stats.waitlisted > 0 ? "warn" : "neutral"} />
          <Stat
            label="Checked in"
            value={stats.checkedIn}
            note={stats.confirmed > 0 ? `${Math.round((stats.checkedIn / stats.confirmed) * 100)}% of confirmed` : undefined}
            tone={stats.checkedIn > 0 ? "good" : "neutral"}
          />
          <Stat label="Fees pending" value={stats.feesPending} tone={stats.feesPending > 0 ? "warn" : "neutral"} />
        </div>

        <Panel>
          <PanelHeader
            title="Registration list"
            icon={<Users className="h-4 w-4 text-blue-700" />}
            description="Everyone attending: people who registered on Consinzo, and people you add yourself."
            actions={
              <>
                {stats.waitlisted > 0 && (
                  <Button size="sm" variant="outline" disabled={promote.isPending} onClick={() => promote.mutate()}>
                    Promote waitlist
                  </Button>
                )}
                <a
                  href={`${base}?${exportParams.toString()}`}
                  download
                  className="inline-flex h-8 items-center gap-2 rounded-md border border-zinc-300 bg-white px-3 text-xs font-medium text-zinc-900 hover:bg-zinc-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export CSV
                </a>
                <Button size="sm" variant="outline" onClick={() => setDialog({ kind: "import" })}>
                  <Upload className="h-3.5 w-3.5" />
                  Import
                </Button>
                {inPerson && (
                  <Button size="sm" variant="outline" onClick={() => setDialog({ kind: "form", walkIn: true })}>
                    <UserCheck className="h-3.5 w-3.5" />
                    Walk-in
                  </Button>
                )}
                <Button size="sm" onClick={() => setDialog({ kind: "form" })}>
                  <UserPlus className="h-3.5 w-3.5" />
                  Add attendee
                </Button>
              </>
            }
          />

          <div className="grid gap-2 border-b border-zinc-200 px-5 py-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-zinc-500" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, email, phone, team or ticket code"
                aria-label="Search attendees"
                className="pl-8"
              />
            </div>
            <Select value={status} onChange={(e) => setStatus(e.target.value as typeof status)} aria-label="Filter by status">
              {STATUS_FILTERS.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </Select>
            <Select value={role} onChange={(e) => setRole(e.target.value)} aria-label="Filter by role">
              <option value="all">All roles</option>
              {ATTENDEE_ROLES.map((r) => (
                <option key={r} value={r}>
                  {humanize(r)}
                </option>
              ))}
            </Select>
          </div>

          {selected.size > 0 && (
            <div className="flex flex-wrap items-center gap-2 border-b border-zinc-200 bg-zinc-50 px-5 py-2.5">
              <span className="text-sm font-medium text-zinc-900">{selected.size} selected</span>
              {(
                [
                  ["confirm", "Confirm"],
                  ["check_in", "Check in"],
                  ["undo_check_in", "Undo check-in"],
                  ["waitlist", "Waitlist"],
                  ["mark_paid", "Mark fee paid"],
                  ["cancel", "Cancel"],
                ] as Array<[BulkOperation, string]>
              ).map(([operation, label]) => (
                <Button
                  key={operation}
                  size="sm"
                  variant="outline"
                  disabled={bulk.isPending}
                  onClick={() => bulk.mutate({ ids: selectedIds, operation })}
                >
                  {label}
                </Button>
              ))}
              <Button
                size="sm"
                variant="outline"
                className="text-red-600"
                disabled={bulk.isPending}
                onClick={() => setDialog({ kind: "delete", ids: selectedIds, label: `${selected.size} attendees` })}
              >
                Remove
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>
                Clear
              </Button>
            </div>
          )}

          {isLoading ? (
            <div className="m-5 h-48 animate-pulse rounded-md bg-zinc-50" />
          ) : error ? (
            <p className="m-5 rounded-md border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-zinc-800">
              Could not load registrations. {errorMessage(error)}
            </p>
          ) : rows.length === 0 ? (
            <EmptyState
              icon={<Users className="h-7 w-7" />}
              title={stats.total === 0 ? "Nobody is registered yet" : "No attendees match"}
              action={
                stats.total === 0 ? (
                  <Button size="sm" onClick={() => setDialog({ kind: "form" })}>
                    <UserPlus className="h-3.5 w-3.5" />
                    Add attendee
                  </Button>
                ) : undefined
              }
            >
              {stats.total === 0
                ? "People who register on Consinzo appear here. You can also add attendees by hand or import a spreadsheet."
                : "Try a different search or filter."}
            </EmptyState>
          ) : (
            <div className={isFetching ? "overflow-x-auto opacity-70" : "overflow-x-auto"}>
              <table className="w-full min-w-[1040px] text-left text-sm">
                <thead className="border-b border-zinc-200 text-xs text-zinc-600">
                  <tr>
                    <th scope="col" className="w-10 px-5 py-2.5">
                      <input
                        type="checkbox"
                        aria-label="Select everyone on this page"
                        checked={allOnPageSelected}
                        onChange={togglePage}
                      />
                    </th>
                    <th scope="col" className="px-3 py-2.5 font-medium">Attendee</th>
                    <th scope="col" className="px-3 py-2.5 font-medium">Organisation / team</th>
                    <th scope="col" className="px-3 py-2.5 font-medium">Role</th>
                    <th scope="col" className="px-3 py-2.5 font-medium">Status</th>
                    <th scope="col" className="px-3 py-2.5 font-medium">Fee</th>
                    <th scope="col" className="px-3 py-2.5 font-medium">Ticket</th>
                    <th scope="col" className="px-5 py-2.5 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {rows.map((row) => {
                    const busy = busyId === row.id;
                    return (
                      <tr key={row.id} className={busy ? "opacity-60" : undefined}>
                        <td className="px-5 py-3 align-top">
                          <input
                            type="checkbox"
                            aria-label={`Select ${row.fullName}`}
                            checked={selected.has(row.id)}
                            onChange={() => toggle(row.id)}
                          />
                        </td>
                        <td className="max-w-[260px] px-3 py-3 align-top">
                          <div className="truncate font-medium text-zinc-950">{row.fullName}</div>
                          <div className="truncate text-xs text-zinc-600">
                            {[row.username ? `@${row.username}` : "", row.email, row.phone].filter(Boolean).join(" · ") ||
                              "No contact details"}
                          </div>
                        </td>
                        <td className="max-w-[220px] px-3 py-3 align-top text-xs text-zinc-700">
                          <div className="truncate">{row.organization ?? "—"}</div>
                          {row.teamName && <div className="truncate text-zinc-500">Team {row.teamName}</div>}
                        </td>
                        <td className="px-3 py-3 align-top text-xs text-zinc-700">
                          {humanize(row.role)}
                          <div className="text-zinc-500">{humanize(row.source)}</div>
                        </td>
                        <td className="px-3 py-3 align-top">
                          <StatusBadge value={row.status} />
                          {row.checkedInAt && (
                            <div className="mt-1 text-xs text-emerald-600">
                              In at {formatInZone(row.checkedInAt, zone, { timeStyle: "short" })}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-3 align-top">
                          <StatusBadge value={row.feeStatus} />
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 align-top font-mono text-xs text-zinc-700">
                          {row.ticketCode}
                        </td>
                        <td className="px-5 py-2 align-top">
                          <div className="flex items-center justify-end gap-1">
                            {row.status === "confirmed" ? (
                              <Button
                                size="sm"
                                variant={row.checkedInAt ? "outline" : "primary"}
                                disabled={busy}
                                onClick={() =>
                                  bulk.mutate({ ids: [row.id], operation: row.checkedInAt ? "undo_check_in" : "check_in" })
                                }
                              >
                                {row.checkedInAt ? "Undo" : "Check in"}
                              </Button>
                            ) : row.status !== "cancelled" ? (
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={busy}
                                onClick={() => bulk.mutate({ ids: [row.id], operation: "confirm" })}
                              >
                                Confirm
                              </Button>
                            ) : null}
                            <IconButton label={`Edit ${row.fullName}`} onClick={() => setDialog({ kind: "form", row })}>
                              <Pencil className="h-4 w-4" />
                            </IconButton>
                            <IconButton
                              label={`Remove ${row.fullName}`}
                              className="text-red-600 hover:bg-red-50"
                              onClick={() => setDialog({ kind: "delete", ids: [row.id], label: row.fullName })}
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

          {data && data.total > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 px-5 py-3 text-xs text-zinc-600">
              <span className="tabular-nums">
                {(data.page - 1) * data.pageSize + 1}–{Math.min(data.total, data.page * data.pageSize)} of {data.total}
              </span>
              <div className="flex items-center gap-1">
                <IconButton label="Previous page" disabled={data.page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                  <ChevronLeft className="h-4 w-4" />
                </IconButton>
                <span className="px-1 tabular-nums">
                  Page {data.page} of {lastPage}
                </span>
                <IconButton label="Next page" disabled={data.page >= lastPage} onClick={() => setPage((p) => p + 1)}>
                  <ChevronRight className="h-4 w-4" />
                </IconButton>
              </div>
            </div>
          )}
        </Panel>
      </div>

      {dialog?.kind === "form" && (
        <AttendeeDialog
          event={event}
          row={dialog.row}
          walkIn={dialog.walkIn}
          onClose={() => setDialog(null)}
          onSaved={(message) => {
            notify("success", message);
            setDialog(null);
            refresh();
          }}
        />
      )}
      {dialog?.kind === "import" && (
        <ImportDialog
          event={event}
          onClose={() => setDialog(null)}
          onImported={(result) => {
            notify(
              "success",
              `Imported ${result.added}.${result.waitlisted ? ` ${result.waitlisted} went to the waitlist.` : ""}${
                result.duplicates ? ` ${result.duplicates} already on the list were skipped.` : ""
              }`
            );
            setDialog(null);
            refresh();
          }}
        />
      )}
      {dialog?.kind === "delete" && (
        <ConfirmDialog
          title={`Remove ${dialog.label}?`}
          confirmLabel="Remove"
          danger
          busy={bulk.isPending}
          onClose={() => setDialog(null)}
          onConfirm={() => bulk.mutate({ ids: dialog.ids, operation: "delete" })}
        >
          They are taken off the list and lose their seat. People with a Consinzo account are also unregistered
          from the event. To keep a record instead, cancel the registration.
        </ConfirmDialog>
      )}
    </>
  );
}

function AttendeeDialog({
  event,
  row,
  walkIn,
  onClose,
  onSaved,
}: {
  event: OrganizerEvent;
  row?: EventRegistration;
  walkIn?: boolean;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const hasFee = Boolean(event.event.entryFee);
  const [form, setForm] = useState<AttendeeForm>(() => ({ ...toForm(row, hasFee), checkedIn: walkIn ? true : Boolean(row?.checkedInAt) }));
  const [formError, setFormError] = useState<string | null>(null);
  const set = <K extends keyof AttendeeForm>(key: K, value: AttendeeForm[K]) => setForm((f) => ({ ...f, [key]: value }));
  const base = `/api/v1/organizer/events/${event.slug}/registrations`;

  const save = useMutation({
    mutationFn: () => {
      const fields = {
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        organization: form.organization.trim(),
        teamName: form.teamName.trim(),
        role: form.role,
        status: form.checkedIn ? "confirmed" : form.status,
        feeStatus: form.feeStatus,
        notes: form.notes.trim(),
        checkedIn: form.checkedIn,
      };
      if (row) {
        return api<{ registration: EventRegistration }>(`${base}/${encodeURIComponent(row.id)}`, {
          method: "PATCH",
          body: fields,
        });
      }
      return api<{ registration: EventRegistration }>(base, {
        method: "POST",
        body: { action: "create", ...fields, username: form.username.trim() || undefined, source: walkIn ? "walk_in" : "manual" },
      });
    },
    onSuccess: ({ registration }) =>
      onSaved(row ? `Saved ${registration.fullName}.` : `Added ${registration.fullName}. Ticket ${registration.ticketCode}.`),
    onError: (err) => setFormError(errorMessage(err)),
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (form.fullName.trim().length < 2) {
      setFormError("Enter the attendee's full name.");
      return;
    }
    save.mutate();
  }

  return (
    <Dialog
      title={row ? `Edit ${row.fullName}` : walkIn ? "Add a walk-in" : "Add attendee"}
      description={
        row
          ? `Ticket ${row.ticketCode} · ${humanize(row.source)} registration`
          : walkIn
            ? "For someone at the door. They are confirmed and checked in straight away."
            : "For someone who registered by phone, email or a paper form."
      }
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={save.isPending}>
            Close
          </Button>
          <Button type="submit" form="attendee-form" disabled={save.isPending}>
            {save.isPending && <Spinner className="h-3.5 w-3.5" />}
            {row ? "Save changes" : "Add attendee"}
          </Button>
        </>
      }
    >
      <form id="attendee-form" onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        {formError && (
          <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-zinc-800 sm:col-span-2">
            {formError}
          </p>
        )}
        <Field label="Full name" required className="sm:col-span-2">
          <Input value={form.fullName} maxLength={120} onChange={(e) => set("fullName", e.target.value)} data-autofocus autoComplete="off" />
        </Field>
        <Field label="Email">
          <Input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} autoComplete="off" />
        </Field>
        <Field label="Phone">
          <Input type="tel" value={form.phone} maxLength={32} onChange={(e) => set("phone", e.target.value)} autoComplete="off" />
        </Field>
        <Field label="College or company">
          <Input value={form.organization} maxLength={160} onChange={(e) => set("organization", e.target.value)} />
        </Field>
        <Field label="Team">
          <Input value={form.teamName} maxLength={80} onChange={(e) => set("teamName", e.target.value)} />
        </Field>
        <Field label="Role">
          <Select value={form.role} onChange={(e) => set("role", e.target.value as AttendeeRole)}>
            {ATTENDEE_ROLES.map((r) => (
              <option key={r} value={r}>
                {humanize(r)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Status" hint={form.checkedIn ? "Checked-in attendees are always confirmed." : undefined}>
          <Select value={form.checkedIn ? "confirmed" : form.status} disabled={form.checkedIn} onChange={(e) => set("status", e.target.value as RegistrationStatus)}>
            {REGISTRATION_STATUSES.map((s) => (
              <option key={s} value={s}>
                {humanize(s)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Entry fee">
          <Select value={form.feeStatus} onChange={(e) => set("feeStatus", e.target.value as FeeStatus)}>
            {FEE_STATUSES.map((s) => (
              <option key={s} value={s}>
                {humanize(s)}
              </option>
            ))}
          </Select>
        </Field>
        {!row && (
          <Field label="Consinzo username" hint="Optional. Links the seat to their account so they can also compete online.">
            <Input value={form.username} maxLength={60} onChange={(e) => set("username", e.target.value)} placeholder="@username" autoComplete="off" />
          </Field>
        )}
        <Field label="Notes" className="sm:col-span-2" hint="Only organisers see this.">
          <Textarea rows={2} maxLength={500} value={form.notes} onChange={(e) => set("notes", e.target.value)} />
        </Field>
        <label className="flex cursor-pointer items-center gap-2.5 text-sm text-zinc-800 sm:col-span-2">
          <input type="checkbox" checked={form.checkedIn} onChange={(e) => set("checkedIn", e.target.checked)} />
          Checked in at the venue
        </label>
      </form>
    </Dialog>
  );
}

function ImportDialog({
  event,
  onClose,
  onImported,
}: {
  event: OrganizerEvent;
  onClose: () => void;
  onImported: (result: ImportResult) => void;
}) {
  const [text, setText] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const parsed = useMemo(() => parseAttendeeImport(text), [text]);

  const run = useMutation({
    mutationFn: () =>
      api<{ result: ImportResult }>(`/api/v1/organizer/events/${event.slug}/registrations`, {
        method: "POST",
        body: { action: "import", attendees: parsed.attendees },
      }),
    onSuccess: ({ result }) => onImported(result),
    onError: (err) => setFormError(errorMessage(err)),
  });

  async function readFile(file: File | undefined) {
    if (!file) return;
    if (file.size > 2_000_000) {
      setFormError("That file is larger than 2 MB. Split it and import in parts.");
      return;
    }
    setFormError(null);
    setText(await file.text());
  }

  const tooMany = parsed.attendees.length > 2000;
  return (
    <Dialog
      title="Import attendees"
      description="Paste rows from a spreadsheet, or choose a CSV file. A header row with Name, Email, Phone, College, Team, Role and Notes is recognised."
      onClose={onClose}
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={run.isPending}>
            Close
          </Button>
          <Button disabled={parsed.attendees.length === 0 || tooMany || run.isPending} onClick={() => run.mutate()}>
            {run.isPending && <Spinner className="h-3.5 w-3.5" />}
            Import {parsed.attendees.length || ""} {parsed.attendees.length === 1 ? "attendee" : "attendees"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {formError && (
          <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-zinc-800">
            {formError}
          </p>
        )}
        <Field label="CSV file">
          <input
            type="file"
            accept=".csv,.tsv,.txt,text/csv"
            onChange={(e) => void readFile(e.target.files?.[0])}
            className="block w-full text-sm text-zinc-700 file:mr-3 file:cursor-pointer file:rounded-md file:border file:border-zinc-300 file:bg-white file:px-3 file:py-1.5 file:text-sm file:text-zinc-900"
          />
        </Field>
        <Field label="Or paste rows" hint="Without a header, columns are read as name, email, phone, organisation, team.">
          <Textarea
            rows={7}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={"Name,Email,Phone,College,Team\nAsha Rao,asha@example.com,9000000000,IIT Madras,Byte Me"}
            className="font-mono text-xs"
            data-autofocus
          />
        </Field>

        {text.trim() && (
          <div className="rounded-md border border-zinc-200">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 px-3.5 py-2 text-xs text-zinc-700">
              <span>
                <span className="font-semibold text-zinc-950">{parsed.attendees.length}</span> ready to import
                {parsed.skipped > 0 && <span className="text-amber-600"> · {parsed.skipped} skipped (missing name or invalid email)</span>}
              </span>
              {event.registrationStats.seatsLeft !== undefined && parsed.attendees.length > event.registrationStats.seatsLeft && (
                <span className="text-amber-600">
                  Only {event.registrationStats.seatsLeft} seats left: the rest join the waitlist.
                </span>
              )}
            </div>
            {tooMany ? (
              <p className="px-3.5 py-3 text-sm text-red-600">Import at most 2,000 attendees at a time.</p>
            ) : (
              <ul className="max-h-44 divide-y divide-zinc-200 overflow-y-auto text-xs">
                {parsed.attendees.slice(0, 8).map((a, i) => (
                  <li key={i} className="flex flex-wrap gap-x-3 px-3.5 py-1.5 text-zinc-700">
                    <span className="font-medium text-zinc-950">{a.fullName}</span>
                    <span>{a.email ?? "no email"}</span>
                    {a.organization && <span>{a.organization}</span>}
                    {a.teamName && <span>Team {a.teamName}</span>}
                  </li>
                ))}
                {parsed.attendees.length > 8 && (
                  <li className="px-3.5 py-1.5 text-zinc-500">and {parsed.attendees.length - 8} more</li>
                )}
              </ul>
            )}
          </div>
        )}
      </div>
    </Dialog>
  );
}
