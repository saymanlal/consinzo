# CONSINZO — Competition & Organizer Specification

## Implemented Capabilities
- **Public Competitions (`/competitions`):** Lists coding, security, university, and sponsored contests with registration and team formation (`/api/v1/contests/[slug]/register`, `/teams`).
- **Organizer Dashboard (`/organizer` + `/api/v1/organizer/overview`):** Role-gated (`competition_organizer`, `platform_admin`, `super_admin`) contest creation, lifecycle management (`draft`, `published`, `paused`, `cancelled`, `archived`), rules, team size limits, scoring method (`points`, `icpc-penalty`), announcements (`contest_announcements`), and audit logs.
- **Authorization:** Strictly enforced server-side via `requireAdminRole` and organizer ownership checks (`PATCH /api/v1/contests/[slug]`).
