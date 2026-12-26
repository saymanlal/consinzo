"use client";

import { createContext, useContext } from "react";
import type { OrganizerEvent } from "./api";

export const TABS = [
  { id: "overview", label: "Overview", scoped: false },
  { id: "events", label: "Events", scoped: false },
  { id: "registrations", label: "Registrations", scoped: true },
  { id: "schedule", label: "Schedule", scoped: true },
  { id: "prizes", label: "Prizes", scoped: true },
  { id: "announcements", label: "Announcements", scoped: true },
  { id: "integrity", label: "Integrity", scoped: true },
  { id: "activity", label: "Activity", scoped: false },
] as const;

export type TabId = (typeof TABS)[number]["id"];

export type EditorStep = "basics" | "format" | "schedule" | "registration" | "challenges" | "rules" | "review";
export type EditorState = { mode: "create" } | { mode: "edit"; slug: string; step?: EditorStep } | null;

export interface OrganizerContextValue {
  events: OrganizerEvent[];
  notify: (kind: "success" | "error", text: string) => void;
  /** Switches tab, optionally choosing the event the tab should show. */
  openTab: (tab: TabId, slug?: string) => void;
  openEditor: (state: EditorState) => void;
}

export const OrganizerContext = createContext<OrganizerContextValue | null>(null);

export function useOrganizer(): OrganizerContextValue {
  const value = useContext(OrganizerContext);
  if (!value) throw new Error("useOrganizer must be used inside the organiser dashboard.");
  return value;
}
