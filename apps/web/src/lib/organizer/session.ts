import { requireAdminRole } from "../auth";
import { ORGANIZER_ROLES, toOrganizerActor } from "./events";

/** Resolves the signed-in organiser, or throws 401/403. */
export async function requireOrganizer() {
  const user = await requireAdminRole(ORGANIZER_ROLES);
  return { user, actor: toOrganizerActor(user) };
}

export const PRIVATE_NO_STORE = { "Cache-Control": "private, no-store" } as const;
