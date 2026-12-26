"use client";

import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Megaphone, Pencil, Trash2 } from "lucide-react";
import { Button, Input, Textarea } from "@consinzo/ui";
import { formatInZone } from "@/lib/organizer/event-model";
import { OVERVIEW_KEY, api, errorMessage, type OrganizerEvent } from "./api";
import { useOrganizer } from "./context";
import { ConfirmDialog, EmptyState, Field, IconButton, Panel, PanelHeader, Spinner } from "./ui";

type Announcement = OrganizerEvent["announcements"][number];

export function AnnouncementsPanel({ event }: { event: OrganizerEvent }) {
  const { notify } = useOrganizer();
  const queryClient = useQueryClient();
  const base = `/api/v1/organizer/events/${event.slug}/announcements`;
  const zone = event.timezone ?? "UTC";
  const [editing, setEditing] = useState<Announcement | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [deleting, setDeleting] = useState<Announcement | null>(null);

  function reset() {
    setEditing(null);
    setTitle("");
    setBody("");
  }

  const save = useMutation({
    mutationFn: () =>
      api<{ announcement: Announcement }>(editing ? `${base}/${editing.id}` : base, {
        method: editing ? "PATCH" : "POST",
        body: { title: title.trim(), body: body.trim() },
      }),
    onSuccess: () => {
      notify("success", editing ? "Announcement updated." : "Announcement posted.");
      reset();
      return queryClient.invalidateQueries({ queryKey: OVERVIEW_KEY });
    },
    onError: (err) => notify("error", errorMessage(err)),
  });

  const remove = useMutation({
    mutationFn: (id: string) => api<{ deleted: boolean }>(`${base}/${id}`, { method: "DELETE" }),
    onSuccess: (_result, id) => {
      notify("success", "Announcement deleted.");
      if (editing?.id === id) reset();
      setDeleting(null);
      return queryClient.invalidateQueries({ queryKey: OVERVIEW_KEY });
    },
    onError: (err) => {
      notify("error", errorMessage(err));
      setDeleting(null);
    },
  });

  const valid = title.trim().length >= 3 && body.trim().length >= 5;

  return (
    <>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        <Panel className="h-fit">
          <PanelHeader
            title={editing ? "Edit announcement" : "New announcement"}
            icon={<Megaphone className="h-4 w-4 text-blue-700" />}
            description="Schedule changes, rule clarifications and reminders for everyone taking part."
          />
          <form
            className="space-y-4 px-5 py-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (valid) save.mutate();
            }}
          >
            <Field label="Title" required>
              <Input value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} placeholder="Venue change for day 2" />
            </Field>
            <Field label="Message" required hint={`${body.length} / 2000`}>
              <Textarea rows={6} maxLength={2000} value={body} onChange={(e) => setBody(e.target.value)} />
            </Field>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={!valid || save.isPending}>
                {save.isPending && <Spinner className="h-3.5 w-3.5" />}
                {editing ? "Save changes" : "Post announcement"}
              </Button>
              {editing && (
                <Button variant="outline" onClick={reset} disabled={save.isPending}>
                  Stop editing
                </Button>
              )}
            </div>
          </form>
        </Panel>

        <Panel>
          <PanelHeader title={`Posted (${event.announcements.length})`} description="Newest first." />
          {event.announcements.length === 0 ? (
            <EmptyState icon={<Megaphone className="h-7 w-7" />} title="Nothing posted yet">
              Announcements you post for this event are listed here.
            </EmptyState>
          ) : (
            <ul className="divide-y divide-zinc-200">
              {event.announcements.map((a) => (
                <li key={a.id} className="flex items-start gap-3 px-5 py-4">
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-medium text-zinc-950">{a.title}</h3>
                    <p className="mt-1 whitespace-pre-wrap break-words text-sm text-zinc-700">{a.body}</p>
                    <time dateTime={a.createdAt} className="mt-1.5 block text-xs text-zinc-500">
                      {formatInZone(a.createdAt, zone)} ({zone.replace(/_/g, " ")})
                    </time>
                  </div>
                  <div className="flex shrink-0">
                    <IconButton
                      label={`Edit ${a.title}`}
                      onClick={() => {
                        setEditing(a);
                        setTitle(a.title);
                        setBody(a.body);
                      }}
                    >
                      <Pencil className="h-4 w-4" />
                    </IconButton>
                    <IconButton label={`Delete ${a.title}`} className="text-red-600 hover:bg-red-50" onClick={() => setDeleting(a)}>
                      <Trash2 className="h-4 w-4" />
                    </IconButton>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      {deleting && (
        <ConfirmDialog
          title={`Delete "${deleting.title}"?`}
          confirmLabel="Delete announcement"
          danger
          busy={remove.isPending}
          onClose={() => setDeleting(null)}
          onConfirm={() => remove.mutate(deleting.id)}
        >
          Participants will no longer see it.
        </ConfirmDialog>
      )}
    </>
  );
}
