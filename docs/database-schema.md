# 961-Dev — Current Supabase Data Model (Sprint 3)

> Source of truth: `supabase/migrations/*.sql` applied in timestamp order. This document summarizes the intended state after migration `20261202120000_protect_assessment_answer_keys.sql`; it is not evidence that a migration has been applied. Verify live schema with Supabase.

## Purpose and active content

The MVP contains **six published guided projects**: three HTML/CSS/JavaScript projects (Personal Portfolio, Quiz Application, E-commerce Frontend) and three React projects (Counter App, Todo List, Expense Tracker). PHP is intentionally deferred. Each published journey has five sequential levels, multiple ordered missions, task checklists, and a three-question final assessment.

## Tables and relationships

| Table | Primary role | Important relationships |
|---|---|---|
| `profiles` | Application profile and display name | `id` references `auth.users(id)` |
| `technologies` | React, HTML/CSS/JS and deferred PHP catalog | Parent of `projects` |
| `projects` | Title, slug, technology and difficulty | `technology_id → technologies` |
| `project_enrollments` | Learner starts a project exactly once | `(user_id, project_id)` composite primary key; references `auth.users`, `projects` |
| `levels` | Five ordered levels per published project | `project_id → projects`; unique `(project_id, level_number)` |
| `missions` | Mission explanations, instructions, hints, solutions and visual expectations | `level_id → levels`; unique `(level_id, mission_number)` |
| `mission_tasks` | Individually numbered checklist instructions | `mission_id → missions`; unique `(mission_id, task_number)` |
| `task_progress` | Saved learner checkbox state | `(user_id, task_id)` composite primary key; references profiles and mission tasks |
| `mission_progress` | Official completion of an entire mission | `(user_id, mission_id)` composite primary key; references profiles and missions |
| `assessments` | One final assessment per project | Unique `project_id → projects` |
| `assessment_questions` | Ordered MCQ prompts | `assessment_id → assessments`; unique `(assessment_id, question_number)` |
| `assessment_options` | Four options per question, plus private answer key | `question_id → assessment_questions`; unique `(question_id, option_number)` |
| `assessment_progress` | Saved final score and project-completion evidence | `(user_id, assessment_id)` composite primary key; includes `correct_answers`, `total_questions`, `completed_at` |

**Progress semantics:** Checked tasks alone do not make a mission complete. A mission becomes complete when `mission_progress` contains that learner/mission pair. The project-level *mission percentage* is completed mission records divided by configured project missions, rounded to a whole percent. Project status becomes **Completed** when an official `assessment_progress` row exists, independent of the score.

## Server-side authorization and RLS

- Server actions derive the learner from Supabase Auth, never from a client-supplied user ID.
- `profiles`, `project_enrollments`, `task_progress`, `mission_progress` and `assessment_progress` restrict reading and/or writing to the owner through RLS. Enrollment is required before task and mission progress inserts.
- A trigger prevents completion of a mission before the preceding mission, and a separate trigger requires all checklist tasks to be recorded first. Another trigger blocks unchecking tasks after mission completion.
- Assessment questions and options are readable only after an enrolled learner completes every project mission (assessment read policies installed by the December 1 finalization migration).
- Answer grading occurs only in security-definer PostgreSQL functions: `submit_portfolio_assessment(bigint[])` and `submit_guided_assessment(text,bigint[])`. Direct assessment progress inserts by normal users are revoked.
- **Sensitive column protection:** The December 2 permission migration revokes authenticated full-table `SELECT` on `assessment_options`, then grants column-level `SELECT` only for `id`, `question_id`, `option_number`, and `option_text`. The `is_correct` key must not be readable through direct client API calls; grading functions owned by the database retain private access.
- `missions` rows, including hints and `final_answer`, are currently readable by authenticated users through the content-table policy. The Next.js mission routes enforce enrollment and sequential access, but **this does not equal database-level secrecy for future mission solutions**. If hiding future solutions from direct API clients is a product requirement, implement a separate access strategy before claiming that property.

## Application integration

- `src/lib/learner-dashboard/server.ts`: RLS-scoped enrolled-project retrieval and aggregate learner statistics.
- `src/app/account/LearningProgress.tsx`: live project cards, completion bars and current mission links.
- `src/lib/guided-projects/guided-server.ts`: shared HTML/React guided content retrieval, excluding Portfolio's dedicated loader.
- `src/app/projects/personal-portfolio/portfolio-server.ts`: Portfolio content retrieval.
- `src/app/projects/guided-completion-actions.ts` and `portfolio-completion-actions.ts`: completion and prerequisite checks.
- `src/app/projects/guided-assessment-actions.ts` and `personal-portfolio/assessment-actions.ts`: grading calls.

## Release verification

1. Apply and verify database migrations in timestamp order. A `supabase db push --dry-run --remote` reports the migration list only; it does not execute SQL.
2. Run the **read-only** checks in `supabase/qa/sprint3_read_only_integrity.sql` through the Supabase SQL Editor.
3. Test RLS with **two different authenticated learners**, including locked assessments and direct API requests for `assessment_options.is_correct`.
4. Verify all six user journeys and refresh/sign-out/sign-in persistence as described in `docs/sprint3-final-verification.md`.
5. Record actual evidence in Jira. Do not mark live tests passed based on source-code inspection alone.
