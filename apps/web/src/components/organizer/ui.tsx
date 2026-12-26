"use client";

import React, { useEffect, useId, useRef } from "react";
import { AlertTriangle, CheckCircle2, Loader2, X } from "lucide-react";
import { Badge, Button, cn } from "@consinzo/ui";
import { humanize, isoToZonedInput, zonedInputToIso, type EventPhase } from "@/lib/organizer/event-model";

/**
 * A flat working surface. The shared <Card/> tilts and animates on hover, which suits
 * showcase tiles but gets in the way of tables and forms.
 */
export function Panel({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-xl border border-zinc-200 bg-white text-zinc-900", className)} {...props} />;
}

export function PanelHeader({
  title,
  description,
  actions,
  icon,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  icon?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-200 px-5 py-4">
      <div className="min-w-0">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-zinc-950">
          {icon}
          {title}
        </h2>
        {description && <p className="mt-1 max-w-2xl text-xs text-zinc-600">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export const selectClass =
  "h-9 w-full rounded-md border border-zinc-300 bg-white px-2.5 text-sm text-zinc-900 focus:border-slate-900 focus:outline-none disabled:opacity-60";

export function Select({ className, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn(selectClass, className)} {...props} />;
}

export function Field({
  label,
  hint,
  error,
  required,
  className,
  children,
}: {
  label: string;
  hint?: React.ReactNode;
  error?: string;
  required?: boolean;
  className?: string;
  /** A single form control. It is given the id that the label points to. */
  children: React.ReactElement<{ id?: string; "aria-invalid"?: boolean; "aria-describedby"?: string }>;
}) {
  const id = useId();
  const noteId = `${id}-note`;
  return (
    <div className={cn("min-w-0", className)}>
      <label htmlFor={id} className="mb-1 block text-xs font-medium text-zinc-700">
        {label}
        {required && <span className="text-red-600"> *</span>}
      </label>
      {React.cloneElement(children, {
        id,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": error || hint ? noteId : undefined,
      })}
      {error ? (
        <p id={noteId} className="mt-1 text-xs text-red-600">
          {error}
        </p>
      ) : hint ? (
        <p id={noteId} className="mt-1 text-xs text-zinc-500">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** A date and time typed as wall-clock time in the event's zone, stored as an instant. */
export function ZonedDateTimeInput({
  value,
  onChange,
  timeZone,
  className,
  ...props
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type"> & {
  value: string | undefined;
  onChange: (iso: string | undefined) => void;
  timeZone: string;
}) {
  return (
    <input
      type="datetime-local"
      value={isoToZonedInput(value, timeZone)}
      onChange={(e) => onChange(e.target.value ? zonedInputToIso(e.target.value, timeZone) || undefined : undefined)}
      className={cn(
        "h-9 w-full rounded-md border border-zinc-300 bg-white px-2.5 text-sm text-zinc-900 focus:border-slate-900 focus:outline-none",
        className
      )}
      {...props}
    />
  );
}

export function Stat({
  label,
  value,
  note,
  tone = "neutral",
}: {
  label: string;
  value: React.ReactNode;
  note?: React.ReactNode;
  tone?: "neutral" | "good" | "warn" | "bad";
}) {
  const tones = {
    neutral: "text-zinc-950",
    good: "text-emerald-600",
    warn: "text-amber-600",
    bad: "text-red-600",
  };
  return (
    <div className="rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-3">
      <div className="text-xs text-zinc-600">{label}</div>
      <div className={cn("mt-0.5 text-xl font-semibold tabular-nums", tones[tone])}>{value}</div>
      {note && <div className="mt-0.5 text-xs text-zinc-500">{note}</div>}
    </div>
  );
}

const PHASE_TONE: Record<EventPhase, "neutral" | "blue" | "green" | "amber" | "red"> = {
  draft: "neutral",
  scheduled: "blue",
  registration_open: "blue",
  registration_closed: "amber",
  live: "green",
  ended: "neutral",
  paused: "amber",
  cancelled: "red",
  archived: "neutral",
};

const PHASE_LABEL: Record<EventPhase, string> = {
  draft: "Draft",
  scheduled: "Scheduled",
  registration_open: "Registration open",
  registration_closed: "Registration closed",
  live: "Live",
  ended: "Ended",
  paused: "Paused",
  cancelled: "Cancelled",
  archived: "Archived",
};

export function PhaseBadge({ phase }: { phase: EventPhase }) {
  return <Badge tone={PHASE_TONE[phase]}>{PHASE_LABEL[phase]}</Badge>;
}

const STATUS_TONE: Record<string, "neutral" | "blue" | "green" | "amber" | "red"> = {
  confirmed: "green",
  pending: "amber",
  waitlisted: "blue",
  cancelled: "red",
  paid: "green",
  approved: "blue",
  withheld: "red",
  waived: "neutral",
  refunded: "neutral",
  not_required: "neutral",
};

export function StatusBadge({ value }: { value: string }) {
  return <Badge tone={STATUS_TONE[value] ?? "neutral"}>{humanize(value)}</Badge>;
}

export function EmptyState({
  icon,
  title,
  children,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      {icon && <div className="text-zinc-500">{icon}</div>}
      <h3 className="mt-3 text-sm font-semibold text-zinc-950">{title}</h3>
      {children && <p className="mt-1 max-w-md text-xs text-zinc-600">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export interface Notice {
  id: number;
  kind: "success" | "error";
  text: string;
}

/** Stacked messages in the corner. Successes clear themselves; errors wait to be dismissed. */
export function NoticeStack({ notices, onDismiss }: { notices: Notice[]; onDismiss: (id: number) => void }) {
  return (
    <div
      className="pointer-events-none fixed bottom-4 right-4 z-[120] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2"
      aria-live="polite"
    >
      {notices.map((notice) => (
        <NoticeItem key={notice.id} notice={notice} onDismiss={onDismiss} />
      ))}
    </div>
  );
}

function NoticeItem({ notice, onDismiss }: { notice: Notice; onDismiss: (id: number) => void }) {
  useEffect(() => {
    if (notice.kind !== "success") return;
    const timer = window.setTimeout(() => onDismiss(notice.id), 4500);
    return () => window.clearTimeout(timer);
  }, [notice, onDismiss]);

  const success = notice.kind === "success";
  return (
    <div
      role={success ? "status" : "alert"}
      className={cn(
        "pointer-events-auto flex items-start gap-2.5 rounded-lg border bg-white px-3.5 py-3 text-sm text-zinc-900 shadow-lg",
        success ? "border-emerald-300" : "border-red-300"
      )}
    >
      {success ? (
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
      ) : (
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
      )}
      <p className="min-w-0 flex-1 break-words">{notice.text}</p>
      <button
        type="button"
        onClick={() => onDismiss(notice.id)}
        aria-label="Dismiss"
        className="-m-1 cursor-pointer rounded p-1 text-zinc-500 hover:bg-zinc-100"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

/**
 * A dialog rendered in place, not in a portal, so it stays inside <main> and follows the
 * light and dark themes. Closes on Escape and on a click outside.
 */
export function Dialog({
  title,
  description,
  onClose,
  children,
  footer,
  size = "md",
}: {
  title: string;
  description?: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: "sm" | "md" | "lg";
}) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    window.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const autofocus = panelRef.current?.querySelector<HTMLElement>("[data-autofocus]");
    (autofocus ?? panelRef.current)?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, []);

  const widths = { sm: "sm:max-w-md", md: "sm:max-w-xl", lg: "sm:max-w-3xl" };
  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/60 sm:items-center sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={cn(
          "flex max-h-[92dvh] w-full flex-col rounded-t-2xl border border-zinc-200 bg-white text-zinc-900 shadow-2xl outline-none sm:rounded-2xl",
          widths[size]
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-zinc-200 px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-zinc-950">{title}</h2>
            {description && <p className="mt-0.5 text-xs text-zinc-600">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-m-1 cursor-pointer rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-zinc-200 px-5 py-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  title,
  children,
  confirmLabel,
  danger,
  busy,
  onConfirm,
  onClose,
}: {
  title: string;
  children: React.ReactNode;
  confirmLabel: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Dialog
      title={title}
      onClose={onClose}
      size="sm"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Keep it
          </Button>
          <Button variant={danger ? "danger" : "primary"} onClick={onConfirm} disabled={busy} data-autofocus>
            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="text-sm text-zinc-700">{children}</div>
    </Dialog>
  );
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn("h-4 w-4 animate-spin", className)} />;
}

/** Row action: an icon button with a name for screen readers and a tooltip. */
export function IconButton({
  label,
  className,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        "inline-grid h-8 w-8 cursor-pointer place-items-center rounded-md text-zinc-600 hover:bg-zinc-100 disabled:pointer-events-none disabled:opacity-40",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
