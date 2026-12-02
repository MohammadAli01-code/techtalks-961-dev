import { createClient } from "@/lib/supabase/server";
import { getGuidedLearningPath } from "./guided-server";
import type { GuidedProjectSlug } from "./project-config";

/** Load assessment questions only after official mission completion. */
export async function getGuidedAssessment(slug: GuidedProjectSlug) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) throw new Error("Sign in required.");

  const { projectId, missions } = await getGuidedLearningPath(slug);
  const { data: assessment, error: assessmentError } = await supabase
    .from("assessments").select("id,title").eq("project_id", projectId).single();
  if (assessmentError || !assessment) throw new Error("Assessment unavailable.");

  const missionIds = missions.map((mission) => mission.id);
  const { data: progress, error: progressError } = missionIds.length
    ? await supabase.from("mission_progress").select("mission_id")
      .eq("user_id", user.id).in("mission_id", missionIds)
    : { data: [] as { mission_id: number }[], error: null };
  if (progressError || !progress) throw new Error("Cannot read mission progress.");

  const finished = new Set(progress.map((item) => item.mission_id));
  const isUnlocked = missions.length > 0 && missions.every((mission) => finished.has(mission.id));

  const { data: result, error: resultError } = await supabase
    .from("assessment_progress").select("correct_answers,total_questions,completed_at")
    .eq("user_id", user.id).eq("assessment_id", assessment.id).maybeSingle();
  if (resultError) throw new Error("Cannot load assessment result.");

  const base = {
    assessmentTitle: assessment.title,
    isUnlocked,
    completedMissions: finished.size,
    totalMissions: missions.length,
    isCompleted: Boolean(result),
    completedAt: result?.completed_at ?? null,
    savedScore: result?.correct_answers != null && result.total_questions != null
      ? { correctAnswers: result.correct_answers, totalQuestions: result.total_questions }
      : null,
  };

  // Do not even serialize questions in the page payload while locked.
  // Database RLS separately enforces this for direct Supabase API requests.
  if (!isUnlocked || result) return { ...base, questions: [] as AssessmentQuestion[] };

  const { data: questions, error: questionError } = await supabase
    .from("assessment_questions").select("id,question_number,question_text")
    .eq("assessment_id", assessment.id).order("question_number");
  if (questionError || questions?.length !== 3) throw new Error("Assessment questions unavailable.");

  const { data: options, error: optionError } = await supabase
    .from("assessment_options").select("id,question_id,option_number,option_text")
    .in("question_id", questions.map((question) => question.id)).order("option_number");
  if (optionError || options?.length !== 12) throw new Error("Assessment options unavailable.");

  const parsed: AssessmentQuestion[] = questions.map((question) => ({
    id: question.id,
    number: question.question_number,
    text: question.question_text,
    options: options.filter((option) => option.question_id === question.id).map((option) => ({
      id: option.id, number: option.option_number, text: option.option_text,
    })),
  }));
  if (parsed.some((question) => question.options.length !== 4)) {
    throw new Error("Incomplete assessment options.");
  }

  return { ...base, questions: parsed };
}

type AssessmentQuestion = {
  id: number;
  number: number;
  text: string;
  options: { id: number; number: number; text: string }[];
};
