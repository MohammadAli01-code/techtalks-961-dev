-- 961-Dev Sprint 3: READ-ONLY production content and permission audit.
-- Run in Supabase SQL Editor with an authorized administrator account.
-- No inserts, updates, deletes, or schema changes are performed.

-- 1. Every published journey must have 5 levels, expected missions,
-- an assessment with exactly 3 questions, and 12 options (3 correct).
WITH expected (slug, technology_slug, expected_missions) AS (
  VALUES
    ('personal-portfolio', 'html-css-js', 14),
    ('quiz-application', 'html-css-js', 11),
    ('ecommerce-frontend', 'html-css-js', 15),
    ('counter-app', 'react', 12),
    ('todo-list', 'react', 14),
    ('expense-tracker', 'react', 17)
), snapshot AS (
  SELECT e.slug, e.expected_missions, p.id AS project_id,
    (SELECT count(*) FROM public.levels l WHERE l.project_id = p.id) AS level_count,
    (SELECT count(*) FROM public.missions m JOIN public.levels l ON l.id = m.level_id
       WHERE l.project_id = p.id) AS mission_count,
    (SELECT count(*) FROM public.mission_tasks mt
       JOIN public.missions m ON m.id = mt.mission_id
       JOIN public.levels l ON l.id = m.level_id
       WHERE l.project_id = p.id) AS task_count,
    (SELECT count(*) FROM public.assessments a WHERE a.project_id = p.id) AS assessment_count,
    (SELECT count(*) FROM public.assessment_questions q
       JOIN public.assessments a ON a.id = q.assessment_id
       WHERE a.project_id = p.id) AS question_count,
    (SELECT count(*) FROM public.assessment_options o
       JOIN public.assessment_questions q ON q.id = o.question_id
       JOIN public.assessments a ON a.id = q.assessment_id
       WHERE a.project_id = p.id) AS option_count,
    (SELECT count(*) FROM public.assessment_options o
       JOIN public.assessment_questions q ON q.id = o.question_id
       JOIN public.assessments a ON a.id = q.assessment_id
       WHERE a.project_id = p.id AND o.is_correct) AS correct_count
  FROM expected e
  LEFT JOIN public.technologies t ON t.slug = e.technology_slug
  LEFT JOIN public.projects p ON p.slug = e.slug AND p.technology_id = t.id
)
SELECT slug, expected_missions, level_count, mission_count, task_count,
  assessment_count, question_count, option_count, correct_count,
  CASE WHEN project_id IS NULL OR level_count <> 5
      OR mission_count <> expected_missions OR task_count < mission_count
      OR assessment_count <> 1 OR question_count <> 3
      OR option_count <> 12 OR correct_count <> 3
    THEN 'INVESTIGATE' ELSE 'PASS' END AS audit_status
FROM snapshot ORDER BY slug;

-- 2. Mission instructions, hint pairs, expected output, and task coverage.
-- If any rows are returned, review those mission records before release.
SELECT p.slug AS project_slug, l.level_number, m.mission_number, m.title,
  (SELECT count(*) FROM public.mission_tasks mt WHERE mt.mission_id = m.id) AS tasks,
  concat_ws(', ',
    CASE WHEN nullif(trim(m.summary), '') IS NULL THEN 'missing summary' END,
    CASE WHEN nullif(trim(m.instructions), '') IS NULL THEN 'missing instructions' END,
    CASE WHEN nullif(trim(m.hint_1), '') IS NULL THEN 'missing hint 1' END,
    CASE WHEN nullif(trim(m.hint_2), '') IS NULL THEN 'missing hint 2' END,
    CASE WHEN nullif(trim(m.final_answer), '') IS NULL THEN 'missing solution' END,
    CASE WHEN nullif(trim(m.expected_result), '') IS NULL THEN 'missing expected result' END,
    CASE WHEN NOT EXISTS (SELECT 1 FROM public.mission_tasks mt WHERE mt.mission_id = m.id)
      THEN 'no mission tasks' END
  ) AS missing_content
FROM public.projects p
JOIN public.levels l ON l.project_id = p.id
JOIN public.missions m ON m.level_id = l.id
WHERE p.slug IN (
  'personal-portfolio','quiz-application','ecommerce-frontend',
  'counter-app','todo-list','expense-tracker'
)
AND (nullif(trim(m.summary), '') IS NULL
  OR nullif(trim(m.instructions), '') IS NULL
  OR nullif(trim(m.hint_1), '') IS NULL
  OR nullif(trim(m.hint_2), '') IS NULL
  OR nullif(trim(m.final_answer), '') IS NULL
  OR nullif(trim(m.expected_result), '') IS NULL
  OR NOT EXISTS (SELECT 1 FROM public.mission_tasks mt WHERE mt.mission_id = m.id))
ORDER BY p.slug, l.level_number, m.mission_number;

-- 3. Question option integrity: every question needs 4 choices and
-- exactly 1 correct choice. Expect zero result rows.
SELECT p.slug, q.question_number, count(o.id) AS options,
  count(o.id) FILTER (WHERE o.is_correct) AS correct_options
FROM public.projects p
JOIN public.assessments a ON a.project_id = p.id
JOIN public.assessment_questions q ON q.assessment_id = a.id
LEFT JOIN public.assessment_options o ON o.question_id = q.id
WHERE p.slug IN (
  'personal-portfolio','quiz-application','ecommerce-frontend',
  'counter-app','todo-list','expense-tracker'
)
GROUP BY p.slug, q.id, q.question_number
HAVING count(o.id) <> 4 OR count(o.id) FILTER (WHERE o.is_correct) <> 1
ORDER BY p.slug, q.question_number;

-- 4. All learner progress tables must enforce RLS. Expect TRUE for each.
SELECT tablename, rowsecurity AS rls_enabled
FROM pg_tables WHERE schemaname = 'public'
AND tablename IN (
 'project_enrollments','task_progress','mission_progress','assessment_progress',
 'assessment_questions','assessment_options'
)
ORDER BY tablename;

-- 5. The answer key must not be selectable by authenticated users.
-- Expected: authenticated_can_read_answer_key = FALSE and
-- authenticated_can_read_option_text = TRUE.
SELECT
  has_column_privilege('authenticated', 'public.assessment_options', 'is_correct', 'SELECT')
    AS authenticated_can_read_answer_key,
  has_column_privilege('authenticated', 'public.assessment_options', 'option_text', 'SELECT')
    AS authenticated_can_read_option_text,
  has_column_privilege('anon', 'public.assessment_options', 'is_correct', 'SELECT')
    AS anonymous_can_read_answer_key;
