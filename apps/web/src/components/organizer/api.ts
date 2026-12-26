import type { QueryClient } from "@tanstack/react-query";
import type { EventRegistration } from "@/lib/organizer/event-model";
import type {
  BulkResult,
  ImportResult,
  OrganizerEvent,
  OrganizerOverview,
  RegistrationPage,
} from "@/lib/organizer/events";

export type { BulkResult, ImportResult, OrganizerEvent, OrganizerOverview, RegistrationPage, EventRegistration };

export interface ChallengeOption {
  slug: string;
  title: string;
  ecosystem: string;
  difficulty: string;
  maxPoints: number;
}

export const OVERVIEW_KEY = ["organizer-overview"] as const;
export const CHALLENGES_KEY = ["organizer-challenges"] as const;
export const registrationsKey = (slug: string) => ["organizer-registrations", slug] as const;
export const standingsKey = (slug: string) => ["contest-details", slug] as const;

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string
  ) {
    super(message);
  }
}

interface ErrorBody {
  error?: {
    code?: string;
    message?: string;
    details?: { fieldErrors?: Record<string, string[] | undefined>; formErrors?: string[] };
  };
}

function describeError(body: ErrorBody, status: number): string {
  const error = body.error;
  const fields = error?.details?.fieldErrors;
  if (fields) {
    const [field, messages] = Object.entries(fields).find(([, m]) => m && m.length > 0) ?? [];
    if (field && messages?.[0]) return `${field}: ${messages[0]}`;
  }
  const form = error?.details?.formErrors?.[0];
  if (form) return form;
  if (error?.message) return error.message;
  if (status === 401) return "Your session has ended. Sign in again.";
  return `Request failed (${status}).`;
}

/** Calls a JSON endpoint and throws an `ApiError` with a message fit to show the organiser. */
export async function api<T>(url: string, init?: Omit<RequestInit, "body"> & { body?: unknown }): Promise<T> {
  const hasBody = init?.body !== undefined;
  const res = await fetch(url, {
    ...init,
    headers: hasBody ? { "Content-Type": "application/json", ...init?.headers } : init?.headers,
    body: hasBody ? JSON.stringify(init!.body) : undefined,
  });
  const json = (await res.json().catch(() => ({}))) as T & ErrorBody;
  if (!res.ok) throw new ApiError(describeError(json, res.status), res.status, json.error?.code);
  return json;
}

export function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : "Something went wrong. Try again.";
}

/** Puts a saved event straight into the cached overview, so no refetch is needed. */
export function upsertEvent(queryClient: QueryClient, event: OrganizerEvent) {
  queryClient.setQueryData<OrganizerOverview>(OVERVIEW_KEY, (current) => {
    if (!current) return current;
    const exists = current.events.some((e) => e.slug === event.slug);
    const events = exists
      ? current.events.map((e) => (e.slug === event.slug ? event : e))
      : [event, ...current.events];
    return { ...current, events };
  });
}

export function removeEvent(queryClient: QueryClient, slug: string) {
  queryClient.setQueryData<OrganizerOverview>(OVERVIEW_KEY, (current) =>
    current ? { ...current, events: current.events.filter((e) => e.slug !== slug) } : current
  );
}

export function downloadText(filename: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
