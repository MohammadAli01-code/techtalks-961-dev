# 961-Dev
Guided, practical programming projects for aspiring Lebanese developers. Learners authenticate, enroll, complete guided missions sequentially, submit a final three-question assessment, and retain progress on their dashboard.

## Current MVP
- React: Counter App, Todo List, Expense Tracker
- HTML/CSS/JavaScript: Personal Portfolio, Quiz Application, E-commerce Frontend
- PHP: coming soon (not part of the current release)
- Next.js App Router, TypeScript, Tailwind CSS and Supabase Auth/PostgreSQL

## Local development
Use Node.js 22.18+ (Node 24 was used for QA).
1. Run `npm ci`.
2. Copy `.env.example` to `.env.local`. Set the **public** Supabase URL and publishable key for a dedicated development/test project; never place service-role keys in frontend variables.
3. Apply the migrations in chronological order to a test Supabase database. If using the Supabase CLI, start the local stack and run migrations locally (Docker required). For an existing database, review the new Sprint 4 migration and apply it through your normal reviewed migration process; do not reset production.
4. Set Auth's Site URL and allowed redirect URLs for the applicable environment. The custom confirmation endpoint is `/auth/confirm`, expecting `token_hash` and `type=email`. If email verification is enabled, configure the email template to target that endpoint with those values; see `docs/sprint4-verification.md`.
5. Run `npm run dev` and open http://localhost:3000.
6. For password recovery and post-Sprint 4 release settings, see [the release handoff](docs/post-sprint4-release.md).

## Verification
```sh
npm run lint
npm run typecheck
npm test
npm run build
npm start
```
The test command includes the original static asset checks, internal redirect tests, and an isolated PostgreSQL migration and RLS regression across all six projects. It uses disposable PGlite data and does not access your Supabase project.

For local browser regression, install Chromium (or use a Playwright-managed installation), build with the fixture variables, then run `npm run test:browser` with `CHROMIUM_PATH` pointing to the installed executable. See the detailed QA report for the exact commands and limitations. The local fixture is only for testing; never deploy it or build production with its values.

## Release process
Review the QA report, rerun the real Supabase staging tests with two designated test accounts, review the migration and code changes in a feature-branch PR, then confirm all acceptance criteria before merging to main. No credentials are included in this source archive.
