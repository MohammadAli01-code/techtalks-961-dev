-- READ-ONLY. Run as an authorized database administrator on staging,
-- and on production only if approved. Returns aggregate anomaly counts,
-- not learner identifiers or answers. Every count should be zero.
WITH anomalies AS (
  SELECT 'completed_mission_missing_task' AS problem, count(*) AS affected
  FROM public.mission_progress mp
  WHERE NOT EXISTS (SELECT 1 FROM public.mission_tasks t WHERE t.mission_id=mp.mission_id)
     OR EXISTS (
       SELECT 1 FROM public.mission_tasks t
       WHERE t.mission_id=mp.mission_id AND NOT EXISTS (
         SELECT 1 FROM public.task_progress tp WHERE tp.user_id=mp.user_id AND tp.task_id=t.id
       )
     )
  UNION ALL
  SELECT 'completed_mission_without_enrollment', count(*)
  FROM public.mission_progress mp JOIN public.missions m ON m.id=mp.mission_id
  JOIN public.levels l ON l.id=m.level_id
  WHERE NOT EXISTS (SELECT 1 FROM public.project_enrollments e WHERE e.user_id=mp.user_id AND e.project_id=l.project_id)
  UNION ALL
  SELECT 'completed_mission_skipped_predecessor', count(*)
  FROM public.mission_progress mp JOIN public.missions m ON m.id=mp.mission_id
  JOIN public.levels l ON l.id=m.level_id
  WHERE EXISTS (
    SELECT 1 FROM public.levels el JOIN public.missions em ON em.level_id=el.id
    WHERE el.project_id=l.project_id
      AND (el.level_number<l.level_number OR (el.level_number=l.level_number AND em.mission_number<m.mission_number))
      AND NOT EXISTS (SELECT 1 FROM public.mission_progress prev WHERE prev.user_id=mp.user_id AND prev.mission_id=em.id)
  )
  UNION ALL
  SELECT 'assessment_without_all_missions', count(*)
  FROM public.assessment_progress ap JOIN public.assessments a ON a.id=ap.assessment_id
  WHERE NOT EXISTS (SELECT 1 FROM public.levels l JOIN public.missions m ON m.level_id=l.id WHERE l.project_id=a.project_id)
     OR EXISTS (
       SELECT 1 FROM public.levels l JOIN public.missions m ON m.level_id=l.id
       WHERE l.project_id=a.project_id AND NOT EXISTS (
         SELECT 1 FROM public.mission_progress mp WHERE mp.user_id=ap.user_id AND mp.mission_id=m.id
       )
     )
  UNION ALL
  SELECT 'assessment_score_needs_review', count(*)
  FROM public.assessment_progress
  WHERE correct_answers IS NULL OR total_questions IS NULL OR total_questions<>3
     OR correct_answers<0 OR correct_answers>total_questions
  UNION ALL
  SELECT 'assessment_without_enrollment', count(*)
  FROM public.assessment_progress ap JOIN public.assessments a ON a.id=ap.assessment_id
  WHERE NOT EXISTS (SELECT 1 FROM public.project_enrollments e WHERE e.user_id=ap.user_id AND e.project_id=a.project_id)
)
SELECT * FROM anomalies ORDER BY problem;
