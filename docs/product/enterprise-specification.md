# CONSINZO — Enterprise & Institutional Specification

## Enterprise Capabilities (Target Architecture)
- **Organization Workspaces:** Company & university accounts with member roles (`org_admin`, `reviewer`, `faculty`, `member`, `student`).
- **Private Assessments:** Custom challenge selection, time-bounded candidate evaluations, hidden-suite scoring, and shareable result reports.
- **Institutional Cohorts:** University/bootcamp assignments, cohort progress tracking, and placement-readiness portfolios.
- **Commercial Intake:** Dedicated `/enterprise`, `/institutions`, and `/pricing` pages backed by `/api/v1/inquiries` (persisted in Supabase / local store).
- **Configurable Plans:** `Community`, `Professional`, `Teams`, `Enterprise`, `Institutional` managed via `subscription_plans` table without hardcoded pricing logic.
