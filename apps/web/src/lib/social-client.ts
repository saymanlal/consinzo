import type { ConnectionKind, ProfileConnectionPage, ProfileSocialGraph } from "./social";
import type { ProfileReactionKind } from "./store";

/** Browser-side calls for the social graph API. Safe to import from client components. */

export interface SocialViewerFlags {
  isAuthenticated: boolean;
  isSelf: boolean;
}

export type SocialState = ProfileSocialGraph & { viewer: SocialViewerFlags };

export const socialKey = (username: string) => ["profile-social", username] as const;
export const connectionsKey = (username: string, kind: ConnectionKind) =>
  ["profile-connections", username, kind] as const;

export class SocialApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code: string
  ) {
    super(message);
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch {
    throw new SocialApiError("Network error. Check your connection and try again.", 0, "NETWORK");
  }
  const json = (await res.json().catch(() => null)) as
    | (T & { error?: { code?: string; message?: string } })
    | null;
  if (!res.ok || !json) {
    throw new SocialApiError(
      json?.error?.message ?? "Something went wrong. Try again.",
      res.status,
      json?.error?.code ?? "UNKNOWN"
    );
  }
  return json;
}

const base = (username: string) => `/api/v1/profiles/${encodeURIComponent(username)}`;

export function fetchSocialState(username: string): Promise<SocialState> {
  return request<SocialState>(`${base(username)}/social`);
}

export function requestFollow(username: string, follow: boolean): Promise<ProfileSocialGraph> {
  return request<ProfileSocialGraph>(`${base(username)}/follow`, {
    method: follow ? "PUT" : "DELETE",
  });
}

export function requestReaction(
  username: string,
  reaction: ProfileReactionKind,
  active: boolean
): Promise<ProfileSocialGraph> {
  return request<ProfileSocialGraph>(`${base(username)}/reactions`, {
    method: active ? "PUT" : "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reaction }),
  });
}

export function fetchConnections(
  username: string,
  kind: ConnectionKind,
  cursor: string | null
): Promise<ProfileConnectionPage> {
  const params = new URLSearchParams({ type: kind });
  if (cursor) params.set("cursor", cursor);
  return request<ProfileConnectionPage>(`${base(username)}/connections?${params}`);
}
