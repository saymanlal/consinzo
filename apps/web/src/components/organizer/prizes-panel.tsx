"use client";

import React, { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Award, Download, Pencil, Plus, Trash2, Trophy, Wand2 } from "lucide-react";
import { Button, Input, Textarea } from "@consinzo/ui";
import {
  PRIZE_AWARD_STATUSES,
  PRIZE_CURRENCIES,
  PRIZE_KINDS,
  formatInZone,
  formatMoney,
  humanize,
  roundMoney,
  summarizePrizes,
  toCsv,
  validatePrizes,
  type EventPrizes,
  type PrizeAward,
  type PrizeAwardStatus,
  type PrizeKind,
  type PrizeRecipientType,
  type PrizeTier,
} from "@/lib/organizer/event-model";
import { api, downloadText, errorMessage, standingsKey, upsertEvent, type OrganizerEvent } from "./api";
import { useOrganizer } from "./context";
import { ConfirmDialog, Dialog, EmptyState, Field, IconButton, Panel, PanelHeader, Select, Spinner, Stat, StatusBadge } from "./ui";

interface Standings {
  teams: Array<{ name: string; teamScore?: number }>;
  standings: Array<{ username: string; displayName: string; totalScore: number; disqualified?: boolean }>;
}

function newId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

type DialogState =
  | { kind: "tier"; tier?: PrizeTier }
  | { kind: "split" }
  | { kind: "award"; award?: PrizeAward; tierId?: string }
  | { kind: "delete-tier"; tier: PrizeTier }
  | { kind: "delete-award"; award: PrizeAward }
  | null;

export function PrizesPanel({ event }: { event: OrganizerEvent }) {
  const { notify } = useOrganizer();
  const queryClient = useQueryClient();
  const prizes = event.event.prizes;
  const summary = event.prizeSummary;
  const zone = event.timezone ?? "UTC";
  const money = (amount: number) => formatMoney(amount, prizes.currency);
  const [dialog, setDialog] = useState<DialogState>(null);
  const [terms, setTerms] = useState(prizes.description ?? "");
  const url = `/api/v1/organizer/events/${event.slug}/prizes`;

  const { data: standings } = useQuery<Standings | null>({
    queryKey: standingsKey(event.slug),
    queryFn: async () => {
      const res = await fetch(`/api/v1/contests/${event.slug}/teams`);
      return res.ok ? ((await res.json()) as Standings) : null;
    },
    staleTime: 30_000,
  });

  const save = useMutation({
    mutationFn: (next: EventPrizes) => {
      const problems = validatePrizes(next);
      if (problems.length > 0) throw new Error(problems.join(" "));
      return api<{ contest: OrganizerEvent }>(url, { method: "POST", body: { action: "save", prizes: next } });
    },
    onSuccess: ({ contest }) => {
      upsertEvent(queryClient, contest);
      notify("success", "Prizes saved.");
      setDialog(null);
    },
    onError: (err) => notify("error", errorMessage(err)),
  });

  const autoAllot = useMutation({
    mutationFn: (basis: "participant" | "team") =>
      api<{ contest: OrganizerEvent; added: number }>(url, { method: "POST", body: { action: "allot", basis } }),
    onSuccess: ({ contest, added }) => {
      upsertEvent(queryClient, contest);
      notify(
        "success",
        added > 0
          ? `Allotted ${added} ${added === 1 ? "prize" : "prizes"} from the standings. Review them, then mark as approved.`
          : "Every prize slot is already filled, or everyone ranked already holds a prize."
      );
    },
    onError: (err) => notify("error", errorMessage(err)),
  });

  const tierById = useMemo(() => new Map(prizes.tiers.map((t) => [t.id, t])), [prizes.tiers]);
  const tierInfo = useMemo(() => new Map(summary.tiers.map((t) => [t.tierId, t])), [summary.tiers]);

  function saveTier(tier: PrizeTier) {
    const exists = prizes.tiers.some((t) => t.id === tier.id);
    save.mutate({ ...prizes, tiers: exists ? prizes.tiers.map((t) => (t.id === tier.id ? tier : t)) : [...prizes.tiers, tier] });
  }

  function saveAward(award: PrizeAward) {
    const exists = prizes.awards.some((a) => a.id === award.id);
    save.mutate({ ...prizes, awards: exists ? prizes.awards.map((a) => (a.id === award.id ? award : a)) : [...prizes.awards, award] });
  }

  function setAwardStatus(award: PrizeAward, status: PrizeAwardStatus) {
    saveAward({ ...award, status });
  }

  function exportPayouts() {
    const csv = toCsv(
      ["Prize", "Recipient", "Type", "Amount", "Currency", "Status", "Payout method", "Reference", "Allotted", "Paid", "Note"],
      prizes.awards.map((a) => [
        tierById.get(a.tierId)?.label ?? "",
        a.recipientLabel,
        a.recipientType,
        a.amount,
        prizes.currency,
        a.status,
        a.payoutMethod,
        a.payoutReference,
        a.allottedAt,
        a.paidAt,
        a.note,
      ])
    );
    downloadText(`${event.slug}-prize-payouts.csv`, `\uFEFF${csv}`, "text/csv");
  }

  const hasStandings = Boolean(standings?.standings.some((s) => !s.disqualified && s.totalScore > 0));
  const hasTeamScores = Boolean(standings?.teams.some((t) => (t.teamScore ?? 0) > 0));
  const openSlots = summary.totalSlots - summary.filledSlots;

  return (
    <>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          <Stat label="Prize pool" value={money(summary.pool)} note={`${prizes.tiers.length} ${prizes.tiers.length === 1 ? "tier" : "tiers"}`} />
          <Stat label="Allotted" value={money(summary.allotted)} note={`${summary.filledSlots} of ${summary.totalSlots} winners`} />
          <Stat label="Not yet allotted" value={money(summary.unallotted)} tone={event.phase === "ended" && openSlots > 0 ? "warn" : "neutral"} />
          <Stat label="Paid out" value={money(summary.paid)} tone={summary.paid > 0 ? "good" : "neutral"} />
          <Stat label="Still to pay" value={money(summary.outstanding)} tone={summary.outstanding > 0 ? "warn" : "neutral"} />
          <Stat label="Open winner slots" value={openSlots} />
        </div>

        <Panel>
          <PanelHeader
            title="Prize structure"
            icon={<Trophy className="h-4 w-4 text-amber-600" />}
            description="What can be won. The pool is the sum of every tier's amount times its number of winners."
            actions={
              <>
                <label className="flex items-center gap-2 text-xs text-zinc-700">
                  Currency
                  <Select
                    value={prizes.currency}
                    disabled={save.isPending}
                    onChange={(e) => save.mutate({ ...prizes, currency: e.target.value })}
                    className="h-8 w-auto text-xs"
                  >
                    {[...new Set([prizes.currency, ...PRIZE_CURRENCIES])].map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </Select>
                </label>
                <Button size="sm" variant="outline" onClick={() => setDialog({ kind: "split" })}>
                  <Wand2 className="h-3.5 w-3.5" />
                  Split a total
                </Button>
                <Button size="sm" onClick={() => setDialog({ kind: "tier" })}>
                  <Plus className="h-3.5 w-3.5" />
                  Add tier
                </Button>
              </>
            }
          />
          {prizes.tiers.length === 0 ? (
            <EmptyState
              icon={<Trophy className="h-7 w-7" />}
              title="No prizes set up"
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  <Button size="sm" variant="outline" onClick={() => setDialog({ kind: "split" })}>
                    <Wand2 className="h-3.5 w-3.5" />
                    Split a total across places
                  </Button>
                  <Button size="sm" onClick={() => setDialog({ kind: "tier" })}>
                    <Plus className="h-3.5 w-3.5" />
                    Add tier
                  </Button>
                </div>
              }
            >
              Add a tier for each prize: winner, runner-up, best design, swag for every finisher. Cash and non-cash
              prizes both work.
            </EmptyState>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="border-b border-zinc-200 text-xs text-zinc-600">
                  <tr>
                    <th scope="col" className="px-5 py-2.5 font-medium">Prize</th>
                    <th scope="col" className="px-3 py-2.5 font-medium">Kind</th>
                    <th scope="col" className="px-3 py-2.5 text-right font-medium">Each</th>
                    <th scope="col" className="px-3 py-2.5 text-right font-medium">Winners</th>
                    <th scope="col" className="px-3 py-2.5 text-right font-medium">Budget</th>
                    <th scope="col" className="px-3 py-2.5 text-right font-medium">Allotted</th>
                    <th scope="col" className="px-5 py-2.5 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {prizes.tiers.map((tier) => {
                    const info = tierInfo.get(tier.id);
                    return (
                      <tr key={tier.id}>
                        <td className="max-w-[320px] px-5 py-3 align-top">
                          <div className="font-medium text-zinc-950">{tier.label}</div>
                          <div className="text-xs text-zinc-600">
                            {[tier.rankFrom ? `From rank ${tier.rankFrom}` : "", tier.description].filter(Boolean).join(" · ")}
                          </div>
                        </td>
                        <td className="px-3 py-3 align-top text-zinc-700">{humanize(tier.kind)}</td>
                        <td className="px-3 py-3 text-right align-top tabular-nums text-zinc-900">{tier.amount > 0 ? money(tier.amount) : "—"}</td>
                        <td className="px-3 py-3 text-right align-top tabular-nums text-zinc-900">{tier.winners}</td>
                        <td className="px-3 py-3 text-right align-top tabular-nums text-zinc-900">{money(info?.budget ?? 0)}</td>
                        <td className="px-3 py-3 text-right align-top tabular-nums text-zinc-700">
                          {info?.allotted ?? 0} / {tier.winners}
                        </td>
                        <td className="px-5 py-2 align-top">
                          <div className="flex justify-end gap-0.5">
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={(info?.remainingSlots ?? 0) === 0}
                              onClick={() => setDialog({ kind: "award", tierId: tier.id })}
                            >
                              Allot
                            </Button>
                            <IconButton label={`Edit ${tier.label}`} onClick={() => setDialog({ kind: "tier", tier })}>
                              <Pencil className="h-4 w-4" />
                            </IconButton>
                            <IconButton
                              label={`Delete ${tier.label}`}
                              className="text-red-600 hover:bg-red-50"
                              onClick={() => setDialog({ kind: "delete-tier", tier })}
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
          <form
            className="flex flex-wrap items-end gap-3 border-t border-zinc-200 px-5 py-4"
            onSubmit={(e) => {
              e.preventDefault();
              save.mutate({ ...prizes, description: terms.trim() || undefined });
            }}
          >
            <Field label="Prize terms" className="min-w-0 flex-1 basis-80" hint="Shown to participants: how and when prizes are paid, tax, eligibility.">
              <Textarea rows={2} maxLength={2000} value={terms} onChange={(e) => setTerms(e.target.value)} placeholder="Paid by bank transfer within 30 days of the results. Winners need valid ID." />
            </Field>
            <Button type="submit" variant="outline" className="mb-5" disabled={save.isPending || terms.trim() === (prizes.description ?? "")}>
              Save terms
            </Button>
          </form>
        </Panel>

        <Panel>
          <PanelHeader
            title={`Winners and payouts (${prizes.awards.length})`}
            icon={<Award className="h-4 w-4 text-blue-700" />}
            description="Allot each prize to a participant, a team or an attendee, then track approval and payment."
            actions={
              <>
                <Button size="sm" variant="outline" disabled={prizes.awards.length === 0} onClick={exportPayouts}>
                  <Download className="h-3.5 w-3.5" />
                  Payout sheet
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!hasStandings || openSlots === 0 || autoAllot.isPending}
                  title={!hasStandings ? "Nobody has scored yet" : undefined}
                  onClick={() => autoAllot.mutate("participant")}
                >
                  <Wand2 className="h-3.5 w-3.5" />
                  Allot from standings
                </Button>
                {(event.maxTeamSize ?? 1) > 1 && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!hasTeamScores || openSlots === 0 || autoAllot.isPending}
                    title={!hasTeamScores ? "No team has scored yet" : undefined}
                    onClick={() => autoAllot.mutate("team")}
                  >
                    Allot from team standings
                  </Button>
                )}
                <Button size="sm" disabled={prizes.tiers.length === 0 || openSlots === 0} onClick={() => setDialog({ kind: "award" })}>
                  <Plus className="h-3.5 w-3.5" />
                  Allot prize
                </Button>
              </>
            }
          />
          {prizes.awards.length === 0 ? (
            <EmptyState icon={<Award className="h-7 w-7" />} title="No prizes allotted yet">
              {prizes.tiers.length === 0
                ? "Set up the prize structure first."
                : "When results are in, allot prizes by hand or fill them from the standings."}
            </EmptyState>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="border-b border-zinc-200 text-xs text-zinc-600">
                  <tr>
                    <th scope="col" className="px-5 py-2.5 font-medium">Recipient</th>
                    <th scope="col" className="px-3 py-2.5 font-medium">Prize</th>
                    <th scope="col" className="px-3 py-2.5 text-right font-medium">Amount</th>
                    <th scope="col" className="px-3 py-2.5 font-medium">Status</th>
                    <th scope="col" className="px-3 py-2.5 font-medium">Payout</th>
                    <th scope="col" className="px-5 py-2.5 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {prizes.awards.map((award) => (
                    <tr key={award.id}>
                      <td className="max-w-[260px] px-5 py-3 align-top">
                        <div className="truncate font-medium text-zinc-950">{award.recipientLabel}</div>
                        <div className="truncate text-xs text-zinc-600">
                          {humanize(award.recipientType)}
                          {award.recipientType === "participant" ? ` · @${award.recipientKey}` : ""}
                        </div>
                      </td>
                      <td className="px-3 py-3 align-top text-zinc-700">{tierById.get(award.tierId)?.label ?? "Removed tier"}</td>
                      <td className="px-3 py-3 text-right align-top tabular-nums text-zinc-900">{award.amount > 0 ? money(award.amount) : "—"}</td>
                      <td className="px-3 py-3 align-top">
                        <StatusBadge value={award.status} />
                        <div className="mt-1 text-xs text-zinc-500">
                          {award.paidAt
                            ? `Paid ${formatInZone(award.paidAt, zone, { dateStyle: "medium" })}`
                            : `Allotted ${formatInZone(award.allottedAt, zone, { dateStyle: "medium" })}`}
                        </div>
                      </td>
                      <td className="max-w-[220px] px-3 py-3 align-top text-xs text-zinc-700">
                        <div className="truncate">{award.payoutMethod ?? "—"}</div>
                        {award.payoutReference && <div className="truncate font-mono text-zinc-500">{award.payoutReference}</div>}
                        {award.note && <div className="truncate text-zinc-500">{award.note}</div>}
                      </td>
                      <td className="px-5 py-2 align-top">
                        <div className="flex items-center justify-end gap-1">
                          {award.status === "pending" && (
                            <Button size="sm" variant="outline" disabled={save.isPending} onClick={() => setAwardStatus(award, "approved")}>
                              Approve
                            </Button>
                          )}
                          {award.status === "approved" && (
                            <Button size="sm" disabled={save.isPending} onClick={() => setDialog({ kind: "award", award: { ...award, status: "paid" } })}>
                              Mark paid
                            </Button>
                          )}
                          <IconButton label={`Edit prize for ${award.recipientLabel}`} onClick={() => setDialog({ kind: "award", award })}>
                            <Pencil className="h-4 w-4" />
                          </IconButton>
                          <IconButton
                            label={`Remove prize from ${award.recipientLabel}`}
                            className="text-red-600 hover:bg-red-50"
                            onClick={() => setDialog({ kind: "delete-award", award })}
                          >
                            <Trash2 className="h-4 w-4" />
                          </IconButton>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>

      {dialog?.kind === "tier" && (
        <TierDialog tier={dialog.tier} currency={prizes.currency} nextRank={prizes.tiers.length + 1} busy={save.isPending} onClose={() => setDialog(null)} onSave={saveTier} />
      )}
      {dialog?.kind === "split" && (
        <SplitDialog
          currency={prizes.currency}
          hasTiers={prizes.tiers.length > 0}
          busy={save.isPending}
          onClose={() => setDialog(null)}
          onSave={(tiers) => save.mutate({ ...prizes, tiers, awards: [] })}
        />
      )}
      {dialog?.kind === "award" && (
        <AwardDialog
          prizes={prizes}
          award={dialog.award}
          tierId={dialog.tierId}
          standings={standings ?? null}
          busy={save.isPending}
          onClose={() => setDialog(null)}
          onSave={saveAward}
        />
      )}
      {dialog?.kind === "delete-tier" && (
        <ConfirmDialog
          title={`Delete "${dialog.tier.label}"?`}
          confirmLabel="Delete tier"
          danger
          busy={save.isPending}
          onClose={() => setDialog(null)}
          onConfirm={() =>
            save.mutate({
              ...prizes,
              tiers: prizes.tiers.filter((t) => t.id !== dialog.tier.id),
              awards: prizes.awards.filter((a) => a.tierId !== dialog.tier.id),
            })
          }
        >
          The tier is removed from the prize pool
          {tierInfo.get(dialog.tier.id)?.allotted
            ? `, along with the ${tierInfo.get(dialog.tier.id)!.allotted} prize${tierInfo.get(dialog.tier.id)!.allotted === 1 ? "" : "s"} already allotted from it`
            : ""}
          .
        </ConfirmDialog>
      )}
      {dialog?.kind === "delete-award" && (
        <ConfirmDialog
          title={`Remove the prize from ${dialog.award.recipientLabel}?`}
          confirmLabel="Remove prize"
          danger
          busy={save.isPending}
          onClose={() => setDialog(null)}
          onConfirm={() => save.mutate({ ...prizes, awards: prizes.awards.filter((a) => a.id !== dialog.award.id) })}
        >
          The slot opens up again so it can be allotted to someone else.
          {dialog.award.status === "paid" && " This prize is marked as paid; removing it does not reverse the payment."}
        </ConfirmDialog>
      )}
    </>
  );
}

function DialogError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-zinc-800 sm:col-span-2">
      {message}
    </p>
  );
}

function TierDialog({
  tier,
  currency,
  nextRank,
  busy,
  onClose,
  onSave,
}: {
  tier?: PrizeTier;
  currency: string;
  nextRank: number;
  busy: boolean;
  onClose: () => void;
  onSave: (tier: PrizeTier) => void;
}) {
  const [label, setLabel] = useState(tier?.label ?? "");
  const [kind, setKind] = useState<PrizeKind>(tier?.kind ?? "cash");
  const [amount, setAmount] = useState(tier ? String(tier.amount) : "");
  const [winners, setWinners] = useState(String(tier?.winners ?? 1));
  const [rankFrom, setRankFrom] = useState(tier ? (tier.rankFrom ? String(tier.rankFrom) : "") : String(nextRank));
  const [description, setDescription] = useState(tier?.description ?? "");
  const [formError, setFormError] = useState<string | null>(null);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const amountValue = amount.trim() ? Number(amount) : 0;
    const winnersValue = Number(winners);
    if (label.trim().length < 2) return setFormError("Name the prize, for example Winner or Best design.");
    if (!Number.isFinite(amountValue) || amountValue < 0) return setFormError("The amount must be 0 or more.");
    if (!Number.isInteger(winnersValue) || winnersValue < 1) return setFormError("There must be at least one winner.");
    setFormError(null);
    onSave({
      id: tier?.id ?? newId("tier"),
      label: label.trim(),
      kind,
      amount: roundMoney(amountValue),
      winners: winnersValue,
      rankFrom: rankFrom.trim() ? Math.max(1, Math.round(Number(rankFrom)) || 1) : undefined,
      description: description.trim() || undefined,
    });
  }

  const total = (Number(amount) || 0) * (Number(winners) || 0);
  return (
    <Dialog
      title={tier ? "Edit prize tier" : "Add prize tier"}
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Close
          </Button>
          <Button type="submit" form="tier-form" disabled={busy}>
            {busy && <Spinner className="h-3.5 w-3.5" />}
            {tier ? "Save changes" : "Add tier"}
          </Button>
        </>
      }
    >
      <form id="tier-form" onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <DialogError message={formError} />
        <Field label="Prize name" required className="sm:col-span-2">
          <Input value={label} maxLength={80} onChange={(e) => setLabel(e.target.value)} placeholder="Winner" data-autofocus />
        </Field>
        <Field label="Kind">
          <Select value={kind} onChange={(e) => setKind(e.target.value as PrizeKind)}>
            {PRIZE_KINDS.map((k) => (
              <option key={k} value={k}>
                {humanize(k)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={`Value per winner (${currency})`} hint="Use 0 for prizes with no cash value.">
          <Input type="number" min={0} step="any" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" />
        </Field>
        <Field label="Number of winners" hint={total > 0 ? `Adds ${formatMoney(roundMoney(total), currency)} to the pool.` : undefined}>
          <Input type="number" min={1} max={1000} inputMode="numeric" value={winners} onChange={(e) => setWinners(e.target.value)} />
        </Field>
        <Field label="Starts at rank" hint="Used when allotting from standings. Leave empty for judged or special prizes.">
          <Input type="number" min={1} inputMode="numeric" value={rankFrom} onChange={(e) => setRankFrom(e.target.value)} />
        </Field>
        <Field label="What the winner gets" className="sm:col-span-2">
          <Textarea rows={2} maxLength={500} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Cash prize, trophy and a mentorship session" />
        </Field>
      </form>
    </Dialog>
  );
}

const SPLITS: Array<{ label: string; places: Array<[string, number]> }> = [
  { label: "Winner takes all", places: [["Winner", 100]] },
  { label: "Top 2: 60 / 40", places: [["Winner", 60], ["Runner-up", 40]] },
  { label: "Top 3: 50 / 30 / 20", places: [["Winner", 50], ["Runner-up", 30], ["Third place", 20]] },
  { label: "Top 5: 40 / 25 / 15 / 10 / 10", places: [["Winner", 40], ["Runner-up", 25], ["Third place", 15], ["Fourth place", 10], ["Fifth place", 10]] },
];

function SplitDialog({
  currency,
  hasTiers,
  busy,
  onClose,
  onSave,
}: {
  currency: string;
  hasTiers: boolean;
  busy: boolean;
  onClose: () => void;
  onSave: (tiers: PrizeTier[]) => void;
}) {
  const [total, setTotal] = useState("");
  const [splitIndex, setSplitIndex] = useState(2);
  const split = SPLITS[splitIndex]!;
  const amountTotal = Number(total) || 0;
  const tiers: PrizeTier[] = split.places.map(([label, percent], index) => ({
    id: newId(`tier${index}`),
    label,
    kind: "cash",
    amount: roundMoney((amountTotal * percent) / 100),
    winners: 1,
    rankFrom: index + 1,
  }));

  return (
    <Dialog
      title="Split a total across places"
      description="Enter the whole prize budget and choose how to divide it."
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Close
          </Button>
          <Button variant={hasTiers ? "danger" : "primary"} disabled={busy || amountTotal <= 0} onClick={() => onSave(tiers)}>
            {busy && <Spinner className="h-3.5 w-3.5" />}
            {hasTiers ? "Replace prize structure" : "Create tiers"}
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={`Total prize money (${currency})`} required>
          <Input type="number" min={0} step="any" inputMode="decimal" value={total} onChange={(e) => setTotal(e.target.value)} placeholder="100000" data-autofocus />
        </Field>
        <Field label="Split">
          <Select value={splitIndex} onChange={(e) => setSplitIndex(Number(e.target.value))}>
            {SPLITS.map((s, index) => (
              <option key={s.label} value={index}>
                {s.label}
              </option>
            ))}
          </Select>
        </Field>
        <ul className="divide-y divide-zinc-200 rounded-md border border-zinc-200 text-sm sm:col-span-2">
          {tiers.map((tier, index) => (
            <li key={tier.label} className="flex items-center justify-between px-3.5 py-2">
              <span className="text-zinc-800">
                {tier.label} <span className="text-xs text-zinc-500">({split.places[index]![1]}%)</span>
              </span>
              <span className="tabular-nums text-zinc-950">{formatMoney(tier.amount, currency)}</span>
            </li>
          ))}
        </ul>
        {hasTiers && (
          <p className="text-xs text-amber-600 sm:col-span-2">
            This replaces the current tiers and removes any prizes already allotted.
          </p>
        )}
      </div>
    </Dialog>
  );
}

function AwardDialog({
  prizes,
  award,
  tierId,
  standings,
  busy,
  onClose,
  onSave,
}: {
  prizes: EventPrizes;
  award?: PrizeAward;
  tierId?: string;
  standings: Standings | null;
  busy: boolean;
  onClose: () => void;
  onSave: (award: PrizeAward) => void;
}) {
  const summary = useMemo(() => summarizePrizes(prizes), [prizes]);
  const openTiers = prizes.tiers.filter(
    (t) => t.id === award?.tierId || (summary.tiers.find((s) => s.tierId === t.id)?.remainingSlots ?? 0) > 0
  );
  const firstTier = prizes.tiers.find((t) => t.id === (award?.tierId ?? tierId)) ?? openTiers[0];
  const [tier, setTier] = useState(firstTier?.id ?? "");
  const [recipientType, setRecipientType] = useState<PrizeRecipientType>(award?.recipientType ?? "participant");
  const [recipient, setRecipient] = useState(award ? (award.recipientType === "participant" ? award.recipientKey : award.recipientLabel) : "");
  const [amount, setAmount] = useState(String(award?.amount ?? firstTier?.amount ?? 0));
  const [status, setStatus] = useState<PrizeAwardStatus>(award?.status ?? "pending");
  const [payoutMethod, setPayoutMethod] = useState(award?.payoutMethod ?? "");
  const [payoutReference, setPayoutReference] = useState(award?.payoutReference ?? "");
  const [note, setNote] = useState(award?.note ?? "");
  const [formError, setFormError] = useState<string | null>(null);
  const isNew = !award || !prizes.awards.some((a) => a.id === award.id);

  const suggestions = useMemo(() => {
    if (recipientType === "participant") {
      return (standings?.standings ?? []).filter((s) => !s.disqualified).map((s, i) => ({ value: s.username, label: `#${i + 1} ${s.displayName} · ${s.totalScore} pts` }));
    }
    if (recipientType === "team") {
      return (standings?.teams ?? []).map((t, i) => ({ value: t.name, label: `#${i + 1} · ${t.teamScore ?? 0} pts` }));
    }
    return [];
  }, [recipientType, standings]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const chosen = prizes.tiers.find((t) => t.id === tier);
    const amountValue = Number(amount);
    const key = recipient.trim().replace(recipientType === "participant" ? /^@/ : /^$/, "");
    if (!chosen) return setFormError("Choose which prize to allot.");
    if (!key) return setFormError("Enter who receives the prize.");
    if (!Number.isFinite(amountValue) || amountValue < 0) return setFormError("The amount must be 0 or more.");
    if (amountValue > chosen.amount) {
      return setFormError(`${chosen.label} is worth ${formatMoney(chosen.amount, prizes.currency)} per winner. Raise the tier value to give more.`);
    }
    const known = recipientType === "participant" ? standings?.standings.find((s) => s.username.toLowerCase() === key.toLowerCase()) : undefined;
    setFormError(null);
    onSave({
      id: award?.id ?? newId("award"),
      tierId: chosen.id,
      recipientType,
      recipientKey: known?.username ?? key,
      recipientLabel: known?.displayName || key,
      amount: roundMoney(amountValue),
      status,
      payoutMethod: payoutMethod.trim() || undefined,
      payoutReference: payoutReference.trim() || undefined,
      note: note.trim() || undefined,
      allottedAt: award?.allottedAt ?? new Date().toISOString(),
      paidAt: award?.paidAt,
    });
  }

  return (
    <Dialog
      title={isNew ? "Allot a prize" : `Prize for ${award!.recipientLabel}`}
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Close
          </Button>
          <Button type="submit" form="award-form" disabled={busy}>
            {busy && <Spinner className="h-3.5 w-3.5" />}
            {isNew ? "Allot prize" : "Save changes"}
          </Button>
        </>
      }
    >
      <form id="award-form" onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <DialogError message={formError} />
        <Field label="Prize" required>
          <Select
            value={tier}
            onChange={(e) => {
              setTier(e.target.value);
              const next = prizes.tiers.find((t) => t.id === e.target.value);
              if (next && isNew) setAmount(String(next.amount));
            }}
          >
            {openTiers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label} ({formatMoney(t.amount, prizes.currency)})
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Goes to">
          <Select
            value={recipientType}
            onChange={(e) => {
              setRecipientType(e.target.value as PrizeRecipientType);
              setRecipient("");
            }}
          >
            <option value="participant">A participant (Consinzo account)</option>
            <option value="team">A team</option>
            <option value="attendee">An attendee without an account</option>
          </Select>
        </Field>
        <Field
          label={recipientType === "participant" ? "Username" : recipientType === "team" ? "Team name" : "Full name"}
          required
          className="sm:col-span-2"
          hint={suggestions.length > 0 ? "Start typing to pick from the standings." : undefined}
        >
          <Input
            value={recipient}
            maxLength={120}
            list="award-recipients"
            onChange={(e) => setRecipient(e.target.value)}
            placeholder={recipientType === "participant" ? "@username" : ""}
            autoComplete="off"
            data-autofocus
          />
        </Field>
        <datalist id="award-recipients">
          {suggestions.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </datalist>
        <Field label={`Amount (${prizes.currency})`} hint="Lower it to split one prize between joint winners.">
          <Input type="number" min={0} step="any" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </Field>
        <Field label="Status">
          <Select value={status} onChange={(e) => setStatus(e.target.value as PrizeAwardStatus)}>
            {PRIZE_AWARD_STATUSES.map((s) => (
              <option key={s} value={s}>
                {humanize(s)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Payout method">
          <Input value={payoutMethod} maxLength={80} onChange={(e) => setPayoutMethod(e.target.value)} placeholder="Bank transfer, UPI, wallet, in person" />
        </Field>
        <Field label="Payment reference">
          <Input value={payoutReference} maxLength={160} onChange={(e) => setPayoutReference(e.target.value)} placeholder="UTR or transaction hash" className="font-mono" />
        </Field>
        <Field label="Note" className="sm:col-span-2" hint="Only organisers see payout details and notes.">
          <Textarea rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
      </form>
    </Dialog>
  );
}
