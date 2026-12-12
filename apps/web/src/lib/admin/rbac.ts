import type { RoleName } from "@consinzo/shared";

export const ALL_ADMIN_PERMISSIONS = [
  "overview:read",
  "users:read",
  "users:invite",
  "users:edit",
  "users:support",
  "users:moderate",
  "users:delete",
  "users:points",
  "users:impersonate",
  "users:roles",
  "users:admin_roles",
  "audit:read",
  "content:read",
  "content:write",
  "content:publish",
  "content:rollback",
  "submissions:read",
  "submissions:regrade",
  "runners:read",
  "runners:control",
  "competitions:read",
  "competitions:manage",
  "organizers:manage",
  "certificates:manage",
  "inbox:read",
  "inbox:manage",
  "announcements:manage",
  "flags:manage",
  "security:read",
  "security:act",
  "exports:non_pii",
  "exports:pii",
] as const;

export type AdminPermission = (typeof ALL_ADMIN_PERMISSIONS)[number];

export const ADMIN_PANEL_ROLES: readonly RoleName[] = [
  "super_admin",
  "admin",
  "platform_admin",
  "content_manager",
  "challenge_manager",
  "content_editor",
  "ecosystem_manager",
  "moderator",
  "security_reviewer",
  "support",
  "organizer",
  "competition_organizer",
];

export const ROLE_PERMISSION_MATRIX: Record<RoleName, readonly AdminPermission[]> = {
  user: [],
  developer: [],
  organizer: [
    "overview:read",
    "competitions:read",
    "competitions:manage",
    "certificates:manage",
  ],
  competition_organizer: [
    "overview:read",
    "competitions:read",
    "competitions:manage",
    "certificates:manage",
  ],
  support: [
    "overview:read",
    "users:read",
    "users:support",
    "inbox:read",
    "inbox:manage",
    "announcements:manage",
  ],
  moderator: [
    "overview:read",
    "users:read",
    "users:moderate",
    "audit:read",
    "submissions:read",
    "competitions:read",
    "competitions:manage",
    "security:read",
  ],
  security_reviewer: [
    "overview:read",
    "users:read",
    "users:moderate",
    "audit:read",
    "submissions:read",
    "competitions:read",
    "competitions:manage",
    "security:read",
  ],
  content_manager: [
    "overview:read",
    "content:read",
    "content:write",
    "content:publish",
    "content:rollback",
    "submissions:read",
  ],
  challenge_manager: [
    "overview:read",
    "content:read",
    "content:write",
    "content:publish",
    "content:rollback",
    "submissions:read",
  ],
  content_editor: [
    "overview:read",
    "content:read",
    "content:write",
  ],
  ecosystem_manager: [
    "overview:read",
    "content:read",
    "content:write",
    "runners:read",
  ],
  admin: [
    "overview:read",
    "users:read",
    "users:invite",
    "users:edit",
    "users:support",
    "users:moderate",
    "users:points",
    "users:impersonate",
    "users:roles",
    "audit:read",
    "content:read",
    "content:write",
    "content:publish",
    "content:rollback",
    "submissions:read",
    "submissions:regrade",
    "runners:read",
    "runners:control",
    "competitions:read",
    "competitions:manage",
    "organizers:manage",
    "certificates:manage",
    "inbox:read",
    "inbox:manage",
    "announcements:manage",
    "flags:manage",
    "security:read",
    "exports:non_pii",
  ],
  platform_admin: [
    "overview:read",
    "users:read",
    "users:invite",
    "users:edit",
    "users:support",
    "users:moderate",
    "users:points",
    "users:impersonate",
    "users:roles",
    "audit:read",
    "content:read",
    "content:write",
    "content:publish",
    "content:rollback",
    "submissions:read",
    "submissions:regrade",
    "runners:read",
    "runners:control",
    "competitions:read",
    "competitions:manage",
    "organizers:manage",
    "certificates:manage",
    "inbox:read",
    "inbox:manage",
    "announcements:manage",
    "flags:manage",
    "security:read",
    "exports:non_pii",
  ],
  super_admin: [...ALL_ADMIN_PERMISSIONS],
};

export function isAdminRole(roles: readonly RoleName[]): boolean {
  return roles.some((r) => ADMIN_PANEL_ROLES.includes(r));
}

export function getPermissionsForRoles(roles: readonly RoleName[]): AdminPermission[] {
  const perms = new Set<AdminPermission>();
  for (const role of roles) {
    const list = ROLE_PERMISSION_MATRIX[role];
    if (!list) continue;
    for (const p of list) perms.add(p);
  }
  return [...perms];
}

export function hasPermission(
  roles: readonly RoleName[],
  permission: AdminPermission
): boolean {
  return roles.some((role) => ROLE_PERMISSION_MATRIX[role]?.includes(permission) ?? false);
}
