-- Sprint 4: enforce profile validation at the database boundary and correctly
-- identify duplicate concurrent guided-assessment submissions.
BEGIN;
CREATE FUNCTION public.validate_profile_name()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF NEW.display_name IS NOT NULL THEN
    NEW.display_name := btrim(NEW.display_name);
    IF char_length(NEW.display_name) NOT BETWEEN 2 AND 80 THEN
      RAISE EXCEPTION 'Display name must contain between 2 and 80 characters.' USING ERRCODE = '23514';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER validate_profile_name
BEFORE INSERT OR UPDATE OF display_name ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.validate_profile_name();

CREATE OR REPLACE FUNCTION public.submit_guided_assessment(p_project_slug text,p_option_ids bigint[])
RETURNS TABLE(correct_answers integer,total_questions integer,already_completed boolean)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $func$
DECLARE
  uid uuid:=auth.uid();
  pid bigint;
  aid bigint;
  total integer;
  matched integer;
  unique_questions integer;
  score integer;
  old_correct integer;
  old_total integer;
  inserted_rows integer;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  IF p_project_slug NOT IN ('quiz-application','ecommerce-frontend','counter-app','todo-list','expense-tracker') OR p_project_slug IS NULL THEN
    RAISE EXCEPTION 'Unsupported project';
  END IF;
  SELECT p.id,a.id INTO pid,aid
  FROM public.projects p JOIN public.technologies tech ON tech.id=p.technology_id
  JOIN public.assessments a ON a.project_id=p.id
  WHERE p.slug=p_project_slug AND ((p_project_slug IN ('counter-app','todo-list','expense-tracker') AND tech.slug='react')
    OR (p_project_slug IN ('quiz-application','ecommerce-frontend') AND tech.slug='html-css-js'));
  IF aid IS NULL THEN RAISE EXCEPTION 'Assessment unavailable'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.project_enrollments e WHERE e.project_id=pid AND e.user_id=uid) THEN
    RAISE EXCEPTION 'Enrollment required';
  END IF;
  SELECT count(*) INTO total FROM public.assessment_questions WHERE assessment_id=aid;
  IF total<>3 THEN RAISE EXCEPTION 'Assessment configuration invalid'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.missions m JOIN public.levels l ON l.id=m.level_id WHERE l.project_id=pid)
    OR EXISTS(
      SELECT 1 FROM public.missions m JOIN public.levels l ON l.id=m.level_id
      WHERE l.project_id=pid AND NOT EXISTS(
        SELECT 1 FROM public.mission_progress mp WHERE mp.mission_id=m.id AND mp.user_id=uid
      )
    ) THEN RAISE EXCEPTION 'Complete all missions before submitting'; END IF;

  SELECT ap.correct_answers,ap.total_questions INTO old_correct,old_total
  FROM public.assessment_progress ap WHERE ap.user_id=uid AND ap.assessment_id=aid;
  IF FOUND THEN
    IF old_correct IS NULL OR old_total IS NULL THEN RAISE EXCEPTION 'Existing result needs review'; END IF;
    RETURN QUERY SELECT old_correct,old_total,true;
    RETURN;
  END IF;

  IF p_option_ids IS NULL OR cardinality(p_option_ids)<>total THEN
    RAISE EXCEPTION 'Answer every question';
  END IF;
  SELECT count(*),count(distinct q.id),count(*) FILTER(WHERE o.is_correct)
  INTO matched,unique_questions,score
  FROM unnest(p_option_ids) AS s(option_id)
  JOIN public.assessment_options o ON o.id=s.option_id
  JOIN public.assessment_questions q ON q.id=o.question_id
  WHERE q.assessment_id=aid;
  IF matched<>total OR unique_questions<>total THEN RAISE EXCEPTION 'Invalid answers'; END IF;

  INSERT INTO public.assessment_progress(user_id,assessment_id,correct_answers,total_questions)
  VALUES(uid,aid,score,total)
  ON CONFLICT(user_id,assessment_id) DO NOTHING;
  GET DIAGNOSTICS inserted_rows = ROW_COUNT;
  SELECT ap.correct_answers,ap.total_questions INTO old_correct,old_total
  FROM public.assessment_progress ap WHERE ap.user_id=uid AND ap.assessment_id=aid;
  IF old_correct IS NULL THEN RAISE EXCEPTION 'Could not save result'; END IF;
  RETURN QUERY SELECT old_correct,old_total,(inserted_rows=0);
END;
$func$;
REVOKE ALL ON FUNCTION public.submit_guided_assessment(text,bigint[]) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.submit_guided_assessment(text,bigint[]) TO authenticated;
COMMIT;
