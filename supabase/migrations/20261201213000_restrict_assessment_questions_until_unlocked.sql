-- EPIC 6: Do not expose assessment questions/options to accounts with
-- unfinished project missions. Preserve secure grading functions and scores.
-- Apply only after backing up production and testing the application routes.
BEGIN;

DROP POLICY IF EXISTS "Read assessment questions" ON public.assessment_questions;
CREATE POLICY "Read unlocked assessment questions"
ON public.assessment_questions FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.assessments a
    JOIN public.project_enrollments e
      ON e.project_id = a.project_id AND e.user_id = (SELECT auth.uid())
    WHERE a.id = assessment_id
      AND EXISTS (
        SELECT 1 FROM public.levels l
        JOIN public.missions m ON m.level_id = l.id
        WHERE l.project_id = a.project_id
      )
      AND NOT EXISTS (
        SELECT 1 FROM public.levels l
        JOIN public.missions m ON m.level_id = l.id
        WHERE l.project_id = a.project_id
          AND NOT EXISTS (
            SELECT 1 FROM public.mission_progress mp
            WHERE mp.user_id = (SELECT auth.uid()) AND mp.mission_id = m.id
          )
      )
  )
);

DROP POLICY IF EXISTS "Read assessment options" ON public.assessment_options;
CREATE POLICY "Read options for unlocked assessments"
ON public.assessment_options FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.assessment_questions q
    WHERE q.id = question_id
  )
);

COMMIT;
