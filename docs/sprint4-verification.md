# Sprint 4 — final quality assurance
**Project:** 961-Dev • **Baseline:** GitHub snapshot `8573745607b82ea4696c0f3e116b65d7c6404269` • **Date:** 7 December 2026

## Executive summary
Sprint 4 is a testing and regression-hardening sprint, not a feature expansion. The 961-Dev identity, six published projects, all learning content, existing routes, database history and assessment model are preserved. PHP remains coming soon.

The delivered archive is a reviewable **release candidate**, not a deployed release. Source access was provided through the ZIP; the live GitHub repositories and Supabase environment were not available. No production data, GitHub branches, pull requests or Jira statuses were changed. The final team acceptance and real Supabase staging checks remain required.

## Final local verification results

| Check | Result |
|---|---|
| Dependency installation, ESLint, TypeScript and production build | PASS |
| Static content/structure checks | 60 passed |
| Redirect validation | 15 cases passed |
| SQL migrations, content, RLS and data integrity | 48 checks passed; all 19 migration files applied |
| Project content and progression | All 6 projects, 83 missions, 18 questions and 72 choices exercised/validated in the SQL suite |
| Chromium regression | 25 checks passed, including all 12 Counter App missions, 3-question assessment and 100% persistence after refresh and reauthentication |
| React mission checkpoint archive integrity | 43 ZIPs passed |
| npm production dependency advisory audit | 0 reported vulnerabilities |

The logs and screenshots in `docs/qa-evidence/` document the final local test run. Screenshots use a synthetic learner and test-only data. GitHub CI and hosted Supabase staging have not been run.

## Confirmed defects and fixes

| ID | Jira scope | Severity | Finding and fix |
|---|---|---|---|
| QA-01 | TA-316, TA-318 | High | Internal destination validation allowed control-character variants and used inconsistent rules. A central same-origin URL validator now rejects unsafe destinations and is used by login, registration, modal and confirmation flows. |
| QA-02 | TA-316 | Medium | Successful sign-up with an immediate session stayed on the registration form. It now closes the modal and navigates to the requested protected page; login/register switches retain the destination. |
| QA-03 | TA-316, TA-322 | Medium | The standalone login/register pages opened a second form in a modal and could create duplicate element IDs. Dedicated pages now link to one another; modal switching remains inside the modal; per-form IDs and validation descriptions associate labels/errors. |
| QA-04 | TA-316 | Medium | An invalid email confirmation redirected to login without explaining the failure. The login form now displays an actionable message and valid confirmations use a validated internal destination. |
| QA-05 | TA-322 | Medium | Auth forms used light-only text/input styles; the shared modal was always white. Theme-aware form styling, error contrast, consistent storage handling, and keyboard-visible navigation preserve the existing design. |
| QA-06 | TA-316, TA-318 | Medium | Direct database profile writes could bypass the app's two-to-80-character validation. The Sprint 4 migration validates newly inserted or changed non-null display names, without changing existing rows. |
| QA-07 | TA-320 | Medium | A concurrent guided assessment submission with the same score could be incorrectly labelled as a new completion. The grading function now derives the duplicate flag from the actual INSERT row count, preserving the first stored score. The ordinary duplicate path is covered; parallel real-DB testing is still required. |
| QA-08 | TA-319, TA-321 | Medium | Enrollment, mission completion and assessment mutations did not explicitly invalidate the account dashboard. All affected actions now revalidate the account page. The account login redirect retains its return path. |
| QA-09 | TA-322 | Low | The shared layout produced nested main landmarks on individual pages. The outer wrapper is now a div; individual pages retain their semantic main landmark. |
| QA-10 | TA-323, TA-325 | Low | README described an obsolete two-file patch rather than the actual project. Updated setup, test commands and release gates; added automated regression workflow and integrity audit. |

## Test method and boundaries

- **Static:** original Sprint 3 checker and ZIP integrity validation, plus real seeded database image paths.
- **Database:** PGlite executes the actual PostgreSQL migration SQL, with a minimal local Auth identity shim and separate PostgreSQL roles. This tests real SQL triggers, constraints, column permissions, RLS, and grading functions, not mocked success values.
- **Browser:** production-mode Next.js and headless Chromium. A local, disposable test-only HTTP adapter handles the small Auth/PostgREST subset used by the app and passes data operations through the migrated PostgreSQL engine. Test sessions are synthetic, not real Supabase Auth.
- **Dependency audit:** npm registry production dependency advisory audit; a clean result is not proof against all vulnerabilities.

## Sprint 4 Jira coverage

| Story | Local evidence | Remaining for formal acceptance |
|---|---|---|
| TA-316 Authentication, Profile, Enrollment | Registration validation and local session flow, profile edit, guarded pages, duplicate enrollment SQL | Actual email delivery/confirmation, hosted Supabase Auth, real account lifecycle |
| TA-317 Catalog, Missions, Content | Six overview pages; seeded content audit; all 83 missions in SQL; 43 React checkpoint archives; complete Counter App browser flow | Review all lesson content manually; complete UI journeys on remaining projects |
| TA-318 Authorization and Supabase Security | Two isolated PostgreSQL test identities; protected routes; denied direct writes; answer-key permissions | Hosted Supabase API/RLS audit and actual authentication/session checks |
| TA-319 Progress Persistence and Data Integrity | All six journeys retain completion under identity switching; read-only anomaly query | Real staging refresh/reauthentication; multi-client concurrency; audited existing data |
| TA-320 Assessment | Six secure RPCs exercised (three questions, 12 choices each), locking, incomplete/duplicate answers, first saved result | Real staging assessment and concurrent submission tests |
| TA-321 Dashboard and Continue Learning | Account profile, empty and completed learner states; Counter App progress | Real learner dashboard walkthrough and network error states |
| TA-322 Responsive Design, Theme and Accessibility | Chromium desktop/mobile smoke, theme, keyboard modal behavior | Safari/Firefox, real devices and comprehensive accessibility/contrast audit |
| TA-323 Static, Build and Integration | npm ci, lint, type check, production build, local health/startup, automated scripts | Run hosted CI after branch push; deploy using real environment variables |
| TA-324 Defect Management | Fixes made in source snapshot and retested; migration is additive | Peer review, record actual bugs in Jira, review deployment migration |
| TA-325 Final Acceptance and Reporting | Report, automated logs, screenshots, local tests | Both developers' review/approval, GitHub links and hosted staging evidence |

## Mentor acceptance criterion

The original criterion calls for five sequential React missions, a three-question assessment, and retained 100% progress. Counter App now has **12 missions**, so the test exercises the first five in sequence and continues to all 12; no mission or assessment lock is bypassed. All six projects together contain 83 missions (React: 12 + 14 + 17; HTML/CSS/JS: 14 + 11 + 15).

## Reproduce the checks

From the repository root with Node.js 22.18+ (Node.js 24.22.3 used here):

```sh
npm ci
npm run lint
npm run typecheck
npm test
npm audit --omit=dev
```

For a completely disposable browser regression on Linux/macOS:

```sh
npx playwright-core install chromium
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=qa-local-test-key npm run build
npm run test:browser
```

PowerShell:
```powershell
npx playwright-core install chromium
$env:NEXT_PUBLIC_SUPABASE_URL = "http://127.0.0.1:54321"
$env:NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "qa-local-test-key"
npm run build
npm run test:browser
Remove-Item Env:NEXT_PUBLIC_SUPABASE_URL, Env:NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
```

Set `CHROMIUM_PATH` if using a separately installed Chromium executable. The browser script binds both the fixture and the app to loopback only (ports 54321 and 3100). The fixture is **not** a replacement for Supabase or production-grade Auth and must not be deployed. Test screenshots go to the ignored `qa-evidence/` directory. The GitHub Actions workflow repeats these checks on PRs; it has not been run remotely.

## Staging and release gate
1. Create a branch from the real latest main. Review source changes against your repo (the archive was based on commit 8573745). Never overwrite a newer main.
2. Run `npm ci` and test against a dedicated staging Supabase project. Use the publishable key; never share a service-role key or a real user password.
3. Review `supabase/migrations/20261207120000_sprint4_profile_and_assessment_integrity.sql`. Apply via the team's normal reviewed staging migration process. Existing migrations must not be edited and production must not be reset.
4. If email confirmation is enabled, configure the Supabase Auth Site URL and allowed redirect URLs for staging and production. The confirmation template should direct the user to the `/auth/confirm` route with `token_hash={{ .TokenHash }}&type=email`; preserve the desired internal destination where your template configuration supports it. Verify email confirmation with an actual test email, then verify invalid and expired tokens.
5. With two disposable, consented staging test accounts, repeat registration, sign-in, sign-out, six enrollments, mission advancement, duplicate attempts, assessment and isolation. Complete Counter App's 12 missions and verify the same 100% after refresh and reauthentication.
6. Execute the two read-only SQL files in `supabase/qa/` as a permitted administrator. Investigate any nonzero anomaly count rather than modifying historical records automatically.
7. Confirm both reviewers approve testing evidence and fixes; capture PR/CI references, resolve blockers, and mark Jira issues Done only after their acceptance criteria pass.

**No production deployment, production database changes, GitHub push, or Jira completion status is claimed.**
