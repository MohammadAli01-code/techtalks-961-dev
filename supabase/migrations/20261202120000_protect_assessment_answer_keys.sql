-- EPIC 8: keep secure server-side grading while preventing authenticated
-- learners from requesting the is_correct answer-key column via PostgREST.
-- This migration changes column permissions only; no rows or scores change.
BEGIN;

-- The original schema granted full-table SELECT to authenticated learners.
-- RLS protects which rows are visible, not which columns can be requested.
REVOKE SELECT ON TABLE public.assessment_options FROM authenticated, anon, PUBLIC;

-- Public question display needs only these four non-sensitive columns.
-- Grading SECURITY DEFINER functions can still read is_correct as their owner.
GRANT SELECT (id, question_id, option_number, option_text)
ON TABLE public.assessment_options TO authenticated;

COMMIT;
