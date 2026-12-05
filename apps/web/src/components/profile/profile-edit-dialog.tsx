"use client";

import React, { useId, useState } from "react";
import { Loader2 } from "lucide-react";
import { Modal } from "@/components/modal";
import { HANDLE_EXTENSIONS } from "@/lib/handle-extensions";
import {
  ProfileSaveError,
  saveProfile,
  type ProfileFieldErrors,
  type ProfilePatch,
} from "@/lib/profile-client";
import { isSafeWebUrl, normalizeProfileUrl } from "@/lib/safe-url";

export interface EditableProfile {
  username: string;
  displayName: string;
  handleExtension: string;
  bio: string;
  city: string;
  country: string;
  githubUrl: string;
  websiteUrl: string;
  xUrl: string;
  linkedinUrl: string;
}

const BIO_MAX = 400;

const inputClass =
  "cz-focus mt-1 h-9 w-full rounded-lg border bg-black/50 px-3 text-sm text-white placeholder:text-zinc-600";

function Field({
  label,
  error,
  hint,
  children,
}: {
  label: string;
  error?: string;
  hint?: React.ReactNode;
  children: (props: { id: string; "aria-invalid": boolean; "aria-describedby"?: string }) => React.ReactNode;
}) {
  const id = useId();
  const noteId = `${id}-note`;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-xs font-medium text-zinc-300">
          {label}
        </label>
        {hint && <span className="text-[11px] text-zinc-500">{hint}</span>}
      </div>
      {children({ id, "aria-invalid": Boolean(error), "aria-describedby": error ? noteId : undefined })}
      {error && (
        <p id={noteId} className="mt-1 text-[11px] text-rose-300">
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * Profile details editor, opened over the page. Edits live in a local draft, so closing
 * without saving leaves the profile exactly as it was.
 */
export function ProfileEditDialog({
  profile,
  onSaved,
  onClose,
}: {
  profile: EditableProfile;
  onSaved: (patch: ProfilePatch) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(profile);
  const [errors, setErrors] = useState<ProfileFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof EditableProfile>(key: K, value: EditableProfile[K]) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setErrors((e) => (e[key as keyof ProfilePatch] ? { ...e, [key]: undefined } : e));
  };
  const border = (key: keyof ProfilePatch) => (errors[key] ? "border-rose-400/60" : "border-white/15");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    const patch: ProfilePatch = {
      displayName: draft.displayName.trim(),
      handleExtension: draft.handleExtension,
      bio: draft.bio.trim(),
      city: draft.city.trim(),
      country: draft.country.trim(),
      githubUrl: normalizeProfileUrl(draft.githubUrl, "https://github.com"),
      linkedinUrl: normalizeProfileUrl(draft.linkedinUrl, "https://www.linkedin.com/in"),
      xUrl: normalizeProfileUrl(draft.xUrl, "https://x.com"),
      websiteUrl: normalizeProfileUrl(draft.websiteUrl),
    };

    const found: ProfileFieldErrors = {};
    if ((patch.displayName ?? "").length < 2) found.displayName = "Use at least 2 characters.";
    for (const key of ["githubUrl", "linkedinUrl", "xUrl", "websiteUrl"] as const) {
      if (patch[key] && !isSafeWebUrl(patch[key]!)) found[key] = "That does not look like a web address.";
    }
    if (Object.keys(found).length > 0) {
      setErrors(found);
      return;
    }

    setSaving(true);
    try {
      await saveProfile(patch);
      onSaved(patch);
      onClose();
    } catch (err) {
      if (err instanceof ProfileSaveError) {
        setErrors(err.fieldErrors);
        setFormError(err.message);
      } else {
        setFormError("Could not save. Try again.");
      }
      setSaving(false);
    }
  }

  const formId = "profile-edit-form";

  return (
    <Modal
      title="Edit profile"
      description="Shown on your public profile."
      onClose={onClose}
      footer={
        <>
          {formError && (
            <p role="alert" className="mr-auto text-xs text-rose-300">
              {formError}
            </p>
          )}
          <button
            type="button"
            onClick={onClose}
            className="cz-focus cursor-pointer rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-zinc-300 transition hover:border-white/30 hover:text-white"
          >
            Cancel
          </button>
          <button
            type="submit"
            form={formId}
            disabled={saving}
            className="cz-focus inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-zinc-200 disabled:cursor-wait disabled:opacity-60"
          >
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Save changes
          </button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} noValidate className="space-y-4">
        <Field label="Display name" error={errors.displayName}>
          {(a) => (
            <input
              {...a}
              maxLength={60}
              value={draft.displayName}
              onChange={(e) => set("displayName", e.target.value)}
              className={`${inputClass} ${border("displayName")}`}
            />
          )}
        </Field>

        <div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs font-medium text-zinc-300">Handle extension</span>
            <span className="font-mono text-[11px] font-semibold text-cyan-300">
              @{draft.username}
              {draft.handleExtension}
            </span>
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1.5" role="radiogroup" aria-label="Handle extension">
            {HANDLE_EXTENSIONS.map((item) => {
              const active = draft.handleExtension === item.ext;
              return (
                <button
                  key={item.ext || "none"}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  title={item.ecosystem}
                  onClick={() => set("handleExtension", item.ext)}
                  className={`cz-focus cursor-pointer rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium transition ${
                    active
                      ? "border-cyan-400 bg-cyan-400/20 text-white"
                      : "border-white/15 bg-white/[0.03] text-zinc-400 hover:border-white/30 hover:text-zinc-200"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        <Field
          label="Bio"
          error={errors.bio}
          hint={`${draft.bio.length}/${BIO_MAX}`}
        >
          {(a) => (
            <textarea
              {...a}
              rows={3}
              maxLength={BIO_MAX}
              value={draft.bio}
              onChange={(e) => set("bio", e.target.value)}
              placeholder="What you build, audit or research"
              className={`cz-focus mt-1 w-full resize-y rounded-lg border bg-black/50 px-3 py-2 text-sm text-white placeholder:text-zinc-600 ${border("bio")}`}
            />
          )}
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="City" error={errors.city}>
            {(a) => (
              <input
                {...a}
                maxLength={80}
                value={draft.city}
                onChange={(e) => set("city", e.target.value)}
                className={`${inputClass} ${border("city")}`}
              />
            )}
          </Field>
          <Field label="Country" error={errors.country}>
            {(a) => (
              <input
                {...a}
                maxLength={80}
                value={draft.country}
                onChange={(e) => set("country", e.target.value)}
                className={`${inputClass} ${border("country")}`}
              />
            )}
          </Field>
          <Field label="GitHub" error={errors.githubUrl}>
            {(a) => (
              <input
                {...a}
                value={draft.githubUrl}
                onChange={(e) => set("githubUrl", e.target.value)}
                placeholder="username or link"
                className={`${inputClass} ${border("githubUrl")}`}
              />
            )}
          </Field>
          <Field label="LinkedIn" error={errors.linkedinUrl}>
            {(a) => (
              <input
                {...a}
                value={draft.linkedinUrl}
                onChange={(e) => set("linkedinUrl", e.target.value)}
                placeholder="username or link"
                className={`${inputClass} ${border("linkedinUrl")}`}
              />
            )}
          </Field>
          <Field label="X" error={errors.xUrl}>
            {(a) => (
              <input
                {...a}
                value={draft.xUrl}
                onChange={(e) => set("xUrl", e.target.value)}
                placeholder="@handle or link"
                className={`${inputClass} ${border("xUrl")}`}
              />
            )}
          </Field>
          <Field label="Website" error={errors.websiteUrl}>
            {(a) => (
              <input
                {...a}
                value={draft.websiteUrl}
                onChange={(e) => set("websiteUrl", e.target.value)}
                placeholder="example.dev"
                className={`${inputClass} ${border("websiteUrl")}`}
              />
            )}
          </Field>
        </div>
      </form>
    </Modal>
  );
}
