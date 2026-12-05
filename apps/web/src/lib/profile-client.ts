/** Browser-side profile updates shared by the profile editor and the avatar picker. */

export interface ProfilePatch {
  displayName?: string;
  handleExtension?: string;
  bio?: string;
  city?: string;
  country?: string;
  githubUrl?: string;
  websiteUrl?: string;
  xUrl?: string;
  linkedinUrl?: string;
  avatarUrl?: string;
}

export type ProfileFieldErrors = Partial<Record<keyof ProfilePatch, string>>;

export class ProfileSaveError extends Error {
  constructor(
    message: string,
    public readonly fieldErrors: ProfileFieldErrors = {}
  ) {
    super(message);
  }
}

/** PATCHes the signed-in user's profile. Throws ProfileSaveError with per-field messages. */
export async function saveProfile(patch: ProfilePatch): Promise<ProfilePatch> {
  let res: Response;
  try {
    res = await fetch("/api/v1/profiles", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
  } catch {
    throw new ProfileSaveError("Network error. Check your connection and try again.");
  }
  const json = (await res.json().catch(() => null)) as {
    profile?: ProfilePatch;
    error?: { message?: string; details?: { fieldErrors?: Record<string, string[]> } };
  } | null;

  if (!res.ok || !json?.profile) {
    const fieldErrors: ProfileFieldErrors = {};
    for (const [field, messages] of Object.entries(json?.error?.details?.fieldErrors ?? {})) {
      if (messages?.[0]) fieldErrors[field as keyof ProfilePatch] = messages[0];
    }
    const hasFieldErrors = Object.keys(fieldErrors).length > 0;
    throw new ProfileSaveError(
      res.status === 401
        ? "Your session expired. Sign in again to save."
        : hasFieldErrors
          ? "Some fields need attention."
          : (json?.error?.message ?? "Could not save. Try again."),
      fieldErrors
    );
  }
  return json.profile;
}
