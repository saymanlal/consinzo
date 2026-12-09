import crypto from "node:crypto";
import { ConsinzoError, type RoleName } from "@consinzo/shared";
import { getServerEnv } from "./env";
import { readDb, writeDb } from "./store";
import { getSupabaseAdminClient } from "./supabase";

/** Roles an admin can hand out from the console. `developer` is every account's base role. */
export const GRANTABLE_ROLES = [
  "competition_organizer",
  "security_reviewer",
  "challenge_manager",
  "content_editor",
  "ecosystem_manager",
  "platform_admin",
  "super_admin",
] as const satisfies readonly RoleName[];
export type GrantableRole = (typeof GRANTABLE_ROLES)[number];

const ADMIN_TIER: readonly RoleName[] = ["platform_admin", "super_admin"];

/**
 * Grants or removes a role. Only a super admin may change the two admin roles, and nobody
 * can remove their own super admin role (so the platform is never left without one by a slip).
 */
export async function setUserRole(input: {
  actor: { id: string; roles: RoleName[] };
  username: string;
  role: GrantableRole;
  grant: boolean;
}): Promise<{ userId: string; username: string; roles: RoleName[] }> {
  const username = input.username.trim().replace(/^@/, "").toLowerCase();
  if (!/^[a-z0-9_-]{3,32}$/.test(username)) {
    throw new ConsinzoError("VALIDATION_ERROR", "Enter the account's username (3 to 32 characters).", 400);
  }
  if (ADMIN_TIER.includes(input.role) && !input.actor.roles.includes("super_admin")) {
    throw new ConsinzoError("FORBIDDEN", "Only a super admin can change admin roles.", 403);
  }

  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  if (supabase) {
    const [{ data: profile }, { data: roleRow }] = await Promise.all([
      supabase.from("profiles").select("id, username").eq("username", username).maybeSingle(),
      supabase.from("roles").select("id").eq("name", input.role).maybeSingle(),
    ]);
    if (!profile) throw new ConsinzoError("NOT_FOUND", `No account with the username "${username}".`, 404);
    if (!roleRow) {
      throw new ConsinzoError("ROLE_MISSING", `The role "${input.role}" is not in the roles table. Run supabase/seed.sql.`, 500);
    }
    const userId = String(profile.id);
    if (!input.grant && input.role === "super_admin" && userId === input.actor.id) {
      throw new ConsinzoError("FORBIDDEN", "You cannot remove your own super admin role.", 403);
    }

    const { error } = input.grant
      ? await supabase
          .from("user_roles")
          .upsert(
            { user_id: userId, role_id: roleRow.id, granted_by: input.actor.id },
            { onConflict: "user_id,role_id", ignoreDuplicates: true }
          )
      : await supabase.from("user_roles").delete().eq("user_id", userId).eq("role_id", roleRow.id);
    if (error) {
      console.error("[consinzo-role-admin]", error.code, error.message);
      throw new ConsinzoError("ROLE_UPDATE_FAILED", "The role could not be changed.", 500);
    }

    const [{ data: roleRows }] = await Promise.all([
      supabase.from("user_roles").select("roles(name)").eq("user_id", userId),
      supabase.from("admin_audit_logs").insert({
        actor_id: input.actor.id,
        action: input.grant ? "role.granted" : "role.revoked",
        target_type: "profile",
        target_id: userId,
        metadata: { role: input.role, username: profile.username },
      }),
    ]);
    const roles = ((roleRows ?? []) as Array<{ roles: { name?: string } | Array<{ name?: string }> | null }>)
      .map((r) => (Array.isArray(r.roles) ? r.roles[0]?.name : r.roles?.name))
      .filter((n): n is RoleName => Boolean(n));
    return { userId, username: String(profile.username), roles };
  }

  const db = readDb();
  const user = db.users.find((u) => u.username.toLowerCase() === username);
  if (!user) throw new ConsinzoError("NOT_FOUND", `No account with the username "${username}".`, 404);
  if (!input.grant && input.role === "super_admin" && user.id === input.actor.id) {
    throw new ConsinzoError("FORBIDDEN", "You cannot remove your own super admin role.", 403);
  }
  const next = new Set<RoleName>(user.roles);
  if (input.grant) next.add(input.role);
  else next.delete(input.role);
  if (next.size === 0) next.add("developer");
  user.roles = [...next];
  db.adminAuditLogs.unshift({
    id: crypto.randomUUID(),
    actorId: input.actor.id,
    action: input.grant ? "role.granted" : "role.revoked",
    targetType: "profile",
    targetId: user.id,
    metadata: { role: input.role, username: user.username },
    createdAt: new Date().toISOString(),
  });
  writeDb(db);
  return { userId: user.id, username: user.username, roles: user.roles };
}
