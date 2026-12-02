#!/usr/bin/env node
// Offline preflight checks. This is NOT a substitute for live Supabase RLS/E2E tests.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { fileURLToPath } from "node:url";
import { dirname } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
let failures = 0;
function check(ok, description) {
  process.stdout.write(`${ok ? "PASS" : "FAIL"}  ${description}\n`);
  if (!ok) failures++;
}

for (const path of [
  "src/app/account/LearningProgress.tsx",
  "src/app/account/loading.tsx",
  "src/lib/learner-dashboard/server.ts",
  "src/components/guided-projects/MissionWorkspace.tsx",
  "src/components/guided-projects/AssessmentResults.tsx",
  "src/components/guided-projects/ConfirmAssessmentDialog.tsx",
  "src/app/projects/[projectSlug]/assessment/page.tsx",
  "src/app/projects/personal-portfolio/assessment/page.tsx",
  "supabase/migrations/20261202120000_protect_assessment_answer_keys.sql",
  "supabase/qa/sprint3_read_only_integrity.sql",
]) check(existsSync(join(root, path)), `Required file exists: ${path}`);

for (const [slug, imageFolder, count] of [
  ["counter-app", "react-counter", 12],
  ["todo-list", "react-todo", 14],
  ["expense-tracker", "react-expense", 17],
]) {
  const imageDirectory = join(root, "public/project-assets", imageFolder);
  const checkpointsDirectory = join(root, "public/react-reference", slug);
  const images = existsSync(imageDirectory) ? readdirSync(imageDirectory).filter((p) => /^mission-\d{2}\.png$/.test(p)) : [];
  const checkpoints = existsSync(checkpointsDirectory) ? readdirSync(checkpointsDirectory).filter((p) => /^mission-\d{2}\.zip$/.test(p)) : [];
  check(images.length === count, `${slug}: expected-result images (${images.length}/${count})`);
  check(checkpoints.length === count, `${slug}: complete checkpoint ZIPs (${checkpoints.length}/${count})`);
  for (let i=1; i<=count; i++) {
    const base = `mission-${String(i).padStart(2, "0")}`;
    check(existsSync(join(imageDirectory, `${base}.png`)) && existsSync(join(checkpointsDirectory, `${base}.zip`)), `${slug}: ${base} assets`);
  }
}

const migration = join(root, "supabase/migrations/20261202120000_protect_assessment_answer_keys.sql");
if (existsSync(migration)) {
  const source = readFileSync(migration, "utf8");
  check(/REVOKE SELECT ON TABLE public\.assessment_options/i.test(source), "Answer-key migration revokes table-level read access");
  check(/GRANT SELECT \(id, question_id, option_number, option_text\)/i.test(source), "Answer-key migration grants non-sensitive display fields only");
}

process.stdout.write(`\nStatic checks: ${failures ? `${failures} FAIL` : "ALL PASS"}\n`);
process.exitCode = failures ? 1 : 0;
