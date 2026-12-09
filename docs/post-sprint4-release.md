# 961-Dev post-Sprint 4 release handoff

Baseline: GitHub main at merge commit 5b1ca4494232dbcfe160bae5e397d826bb960c46 (PR #15), supplied as the fresh ZIP.

## Changes

- Password reset requests are available from the login page and shared authentication popup. The response is generic for registered and unknown addresses. Invalid or expired recovery links lead back to the request form.
- A recovery link is verified by Supabase, then redirects to a token-free reset page. A short-lived HttpOnly cookie binds that page and its server action to the verified Supabase session. The action validates matching passwords of at least eight characters, updates the password and asks the user to sign in again. The signed-in account is identified on the form.
- The authentication callback preserves the browser's origin with relative redirects. Session refresh responses forward Supabase's cache-prevention headers.
- Privacy notice linked from registration and the footer, with an optional public contact address.
- Footer and homepage text contrast improved. PHP explicitly marked coming soon in the homepage preview.
- React expected-result guidance explains fresh browser storage, sample data, date, theme and viewport.
- Todo List mission 14 ranks High, Medium, Low explicitly. A migration updates the corresponding stored solution so the copy-code and download paths match.
- Expense Tracker mission 17 contains the transaction table's hidden header within its horizontal scroll area, avoiding page-wide overflow even with an empty month. Month controls and summary cards reflow at widths of 360px and below.

## Apply to your repository (PowerShell)

Download the patch, verify its location, then run these commands from the 961dev repository.

```powershell
git switch main
git pull --ff-only origin main
git status --short
git log -1 --oneline
git switch -c feature/post-sprint4-polish
$patch = Join-Path $HOME "Downloads\961-Dev-PostSprint4-Fixes.patch"
Test-Path $patch
git apply --check $patch
git apply $patch
git status --short
npm ci
npm run lint
npm run typecheck
npm test
npm run build
```

The patch was generated against the baseline above. If `Test-Path` returns False, locate the downloaded file and assign its absolute path to `$patch`. The apply check must pass before applying. If main has additional changes, review the diff and resolve any patch conflicts before proceeding.

Use the real local test Supabase configuration for manual acceptance. To exercise the isolated browser regression, build and run with the fixture variables in a separate PowerShell session:

```powershell
$env:NEXT_PUBLIC_SUPABASE_URL = "http://127.0.0.1:54321"
$env:NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "qa-local-test-key"
npm run build
npx playwright-core install chromium
npm run test:browser
```

The browser fixture listens on 54321, so stop an existing local Supabase service first or use a separate environment. Do not deploy a build made with fixture variables. Close the test terminal to discard session-specific settings.

After local checks:

```powershell
git add .
git diff --cached --check
git commit -m "fix: polish authentication, accessibility and guided tutorials"
git push -u origin feature/post-sprint4-polish
```

Open a PR and review the Netlify deploy preview before merging.

## Required hosted Supabase configuration

1. In Supabase Dashboard, Authentication > URL Configuration, use `https://961dev.netlify.app` as the Site URL. Ensure `https://961dev.netlify.app/auth/confirm` is an allowed redirect URL. Keep any existing legitimate signup redirect URLs. For testing a preview deployment, add its exact callback URL temporarily.
2. In Authentication > Email Templates > Reset password, set subject to **Reset your 961-Dev password** and paste the contents of `supabase/templates/recovery.html`:

```html
<h2>Reset your 961-Dev password</h2>
<p>Use the link below to choose a new password for your account.</p>
<p><a href="{{ .RedirectTo }}?token_hash={{ .TokenHash }}&amp;type=recovery">Reset password</a></p>
<p>If you did not request this change, you can ignore this email.</p>
```

This is the token-hash recovery flow supported by Supabase SSR. See https://supabase.com/docs/guides/auth/passwords and https://supabase.com/docs/guides/auth/auth-email-templates. The existing confirmation template may remain if it already works with type=email and the existing callback.
3. Review the production email provider and account settings. The patch does not enable or change production SMTP, user confirmation, or password policy. Confirm that the provider can send mail to your designated test learner.
4. In Netlify environment variables, optionally add `NEXT_PUBLIC_PRIVACY_CONTACT_EMAIL` with a team-controlled public contact address. If omitted, the notice directs learners to the team through their existing contact. Review the wording and put a monitored address in place before public promotion.
5. Apply the narrowly scoped tutorial-content migration using your normal reviewed production process after taking a fresh database backup. This updates the Todo List mission 14 solution string. It does not delete or modify learner records.

```powershell
npx supabase migration list --remote
npx supabase db push --remote --dry-run
```

Check that the only pending migration is `20261209143000_correct_todo_focus_priority.sql`. After your review and backup, run `npx supabase db push --remote`. Re-run `sprint4_progress_integrity.sql` with the read-only CLI query and confirm zero anomalies. Inspect the Todo List final solution and ZIP on the deployed website.

## Production acceptance still required

Use a disposable learner email owned by the team. Register with email confirmation enabled, click the email from the inbox, confirm the website returns to Netlify, sign in and save progress.
Request a password reset, click the link, confirm the displayed email, submit a new password, verify the old password fails and progress is retained after signing in with the new one. Open the used link again and verify the recovery failure screen. Verify an actual expired link as well, and ensure the response of a signed-in account page is private/no-store.

Run the final learner flow on native Android Chrome, iPhone Safari, Firefox and at 200% browser zoom. Measure slow-mobile performance on the deployed site. Restore the existing production backup only into a separate isolated test database to verify recovery. The backup was not supplied with the repository.

Do not include passwords, production keys, confirmation or recovery URLs, or real learner data in QA evidence.

## Local verification results

| Check | Result |
| --- | --- |
| ESLint, TypeScript, production build | Passed |
| Static content and checkpoint checks | All passed |
| Safe authentication redirects | 15 passed |
| Disposable PostgreSQL migrations, content, permissions and all six learner journeys | 50 passed |
| Production-mode Chromium with synthetic Supabase fixture | 28 passed |
| Todo and Expense final checkpoints | Both TypeScript and Vite builds passed |
| Todo final browser acceptance | Default sample matched; High/Medium/Low order, add/edit/delete/undo, completion, reload and 320/375 px layouts passed |
| Expense final browser acceptance | Default sample matched; empty future month, add/edit/delete, over-budget display, safe CSV escaping, reload and 320/375 px layouts passed |
| Todo copied solution vs downloadable App.tsx | Exact match after applying the new content migration |

The recovery fixture simulates email-token issuance and verification. It verifies UI and server integration, not delivery through a real mail provider. Real Netlify and Supabase validation remains required as described above.
