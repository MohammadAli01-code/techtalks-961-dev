# 961-Dev â€” Sprint 3 Final Integration Verification

**Scope:** EPIC 7 Tasks 10â€“11, EPIC 8 Tasks 12â€“14.
**Repository baseline:** Based on the supplied 961-Dev archives and previously completed patches through `aa84115`. Validate against the latest GitHub `main` before merging.
**Rule:** Never mark a test passed until it has actually been executed. No production data should be modified for testing unless a designated test account is used.

## What was already implemented

- Six guided paths: Personal Portfolio, Quiz Application, E-commerce Frontend, Counter App, Todo List, Expense Tracker.
- Database-backed enrollment, task and mission progress, sequential unlocking, final assessments and persisted assessment results.
- Learner account page, progress cards, and Start / Continue / View Results routes.
- Shared assessment interface and grading RPC; loading and error handling on most guided routes.

## This finalization patch adds

1. Server-only dashboard retrieval module (`src/lib/learner-dashboard/server.ts`): authenticated ownership verification, batched RLS-scoped reads, aggregate stats, correct next-mission link, clear status and persisted results.
2. Dashboard UI update (`src/app/account/LearningProgress.tsx`): overall statistics, active vs completed sections, progress bars, saved scores, current mission labels, empty/error states, responsive dark/light styling.
3. Account route loading skeleton (`src/app/account/loading.tsx`).
4. Answer-key permission migration (`supabase/migrations/20261202120000_protect_assessment_answer_keys.sql`): authenticated learners may read only option display fields, never `is_correct`. Server-side grading retains access.
5. Read-only production integrity audit (`supabase/qa/sprint3_read_only_integrity.sql`) and offline asset preflight (`scripts/verify-sprint3-static.mjs`).

## Before applying changes

1. Confirm the feature branch is created from the latest clean `main`.
2. Review the diff of the four code/migration files against your current branch.
3. Confirm a recent **production backup** before any database migration.
4. On your machine run:

```powershell
node .\scripts\verify-sprint3-static.mjs
npm run lint
npx tsc --noEmit
npm run build
npx supabase db push --dry-run --remote
```

The dry run should identify only `20261202120000_protect_assessment_answer_keys.sql` if all earlier migrations are already applied. It DOES NOT validate the SQL. Review carefully, back up production, then apply separately.

## Read-only content and security checks

Open `supabase/qa/sprint3_read_only_integrity.sql` in the Supabase SQL Editor and run its SELECT statements with an authorized administrator. Expected:

- Six project rows, five levels per project, and missions **14 / 11 / 15 / 12 / 14 / 17**, in project order.
- Three assessment questions, twelve options, three correct options per project.
- No rows returned by the missing-content query or invalid-options query. If rows appear, investigate rather than overriding data.
- RLS enabled on `project_enrollments`, `task_progress`, `mission_progress`, `assessment_progress`, `assessment_questions` and `assessment_options`.
- `authenticated_can_read_answer_key = false`, `authenticated_can_read_option_text = true`, `anonymous_can_read_answer_key = false` after the migration.

**Additional direct API test:** With an authenticated, assessment-unlocked test learner, request `id,option_text` from `assessment_options` (must succeed for unlocked assessment), then request `is_correct` (must be rejected with a privilege error). With a learner whose assessment is locked, both question and option rows must be inaccessible. Check with a second learner that no other user's `mission_progress`, `task_progress`, `project_enrollments` or `assessment_progress` can be read or written.

## Task 14 â€” Complete learner journey (test both fresh and returning accounts)

Use a dedicated test learner. Fill in Pass/Fail and evidence links only after execution.

| # | Test case | Expected result | Status | Evidence |
|---|---|---|---|---|
| 1 | Register new learner and sign in | Auth creates own profile, account page loads | Not run | â€” |
| 2 | Browse technology catalog, search/filter difficulty | Correct live project results and links | Not run | â€” |
| 3 | Enroll in a project twice | One enrollment row; second click preserves progress | Not run | â€” |
| 4 | Open future mission URL before prerequisite | Redirect to first unfinished mission; no unauthorized completion | Not run | â€” |
| 5 | Check some task items, refresh page | Saved checks restored, percentage unchanged until mission marked complete | Not run | â€” |
| 6 | Complete all tasks then click Mark as Complete twice | One official mission record, next mission unlocks once | Not run | â€” |
| 7 | Logout, log back in, revisit mission | Official progress and checkbox state persist | Not run | â€” |
| 8 | Check dashboard with 0%, partial, 100% missions | Real totals and weighted mission progress from database | Not run | â€” |
| 9 | Continue Learning from dashboard | Opens first unfinished mission, not necessarily mission 1 | Not run | â€” |
| 10 | Try assessment early and query API directly | Questions hidden; submission rejected | Not run | â€” |
| 11 | Complete all missions and open assessment | Exactly three questions, each with four available options | Not run | â€” |
| 12 | Submit missing answer, then valid answers | Missing selection rejected; valid submission saved, loading/errors visible | Not run | â€” |
| 13 | Refresh and reauthenticate after assessment | Same real score, incorrect/correct totals, Completed project state | Not run | â€” |
| 14 | Navigate results -> Account -> Explore Projects | All links work; no dead buttons | Not run | â€” |
| 15 | Check keyboard-only flow and narrow mobile viewport | Visible focus, usable dialogs/forms, no horizontal overflow | Not run | â€” |
| 16 | Toggle light/dark on dashboard, catalog and missions | Legible theme and persistent preference | Not run | â€” |

Repeat tests **4â€“13** for each of the six projects. Record the exact test account IDs privately, not in public Jira notes. Include screenshots of 0% / partial / completed dashboard and one persisted assessment result.

## Known scope and release boundary

- PHP is intentionally shown as **Coming Soon**; it is not a broken missing feature.
- React reference apps use their own `localStorage`; **961-Dev learner mission progress** is stored in Supabase. Do not confuse the two persistence systems.
- This ZIP cannot prove browser behavior, production RLS, SQL migration success or authenticated end-to-end flows in your Supabase environment. All remain release gates until tested.
- Do not delete old components or migrations solely because a text search doesn't find an import; verify runtime usage and existing data dependencies first.

## Suggested Jira evidence

- **Task 10 (Dev 1):** link to the dashboard server module; screenshot from Supabase admin read-only audit; test evidence for RLS-scoped retrieval.
- **Task 11 (Dev 2):** screenshots of empty, active, completed and mobile/dark dashboard; persisted results.
- **Task 12 (Dev 1):** migration + read-only audit results, `npm run lint`, `npx tsc --noEmit`, `npm run build` logs.
- **Task 13 (Dev 2):** responsive and navigation test screenshots, bug fixes, build logs.
- **Task 14 (both):** six-project matrix with real Pass/Fail and steps to reproduce any defects. Close only when all critical flows pass.
