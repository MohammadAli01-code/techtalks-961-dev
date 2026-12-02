import { createClient } from "@/lib/supabase/server";
import { getPortfolioLearningPath } from "./portfolio-server";

export type AssessmentOption = {
  id: number;
  number: number;
  text: string;
};

export type AssessmentQuestion = {
  id: number;
  number: number;
  text: string;
  options: AssessmentOption[];
};

/** Load Portfolio assessment metadata/progress first; release questions only after unlock. */
export async function getPortfolioAssessment() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) throw new Error("Please sign in to access the assessment.");

  const { projectId, missions } = await getPortfolioLearningPath();
  const { data: assessment, error: assessmentError } = await supabase
    .from("assessments").select("id,title").eq("project_id", projectId).single();
  if (assessmentError || !assessment) throw new Error("Unable to load the final assessment.");

  const missionIds = missions.map((mission) => mission.id);
  const { data: progress, error: progressError } = missionIds.length
    ? await supabase.from("mission_progress").select("mission_id")
      .eq("user_id", user.id).in("mission_id", missionIds)
    : { data: [] as { mission_id: number }[], error: null };
  if (progressError || !progress) throw new Error("Unable to verify your learning progress.");

  const finished = new Set(progress.map((row) => row.mission_id));
  const isUnlocked = missions.length > 0 && missions.every((mission) => finished.has(mission.id));
  const { data: completion, error: completionError } = await supabase
    .from("assessment_progress").select("assessment_id,completed_at")
    .eq("user_id", user.id).eq("assessment_id", assessment.id).maybeSingle();
  if (completionError) throw new Error("Unable to verify assessment completion.");

  const base = {
    assessmentId: assessment.id,
    assessmentTitle: assessment.title,
    isUnlocked,
    isCompleted: Boolean(completion),
    completedAt: completion?.completed_at ?? null,
    completedMissions: finished.size,
    totalMissions: missions.length,
  };

  if (!isUnlocked || completion) return { ...base, questions: [] as AssessmentQuestion[] };

  const { data: questionRows, error: questionsError } = await supabase
    .from("assessment_questions").select("id,question_number,question_text")
    .eq("assessment_id", assessment.id).order("question_number", { ascending: true });
  if (questionsError || questionRows?.length !== 3) {
    throw new Error("The final assessment is not configured correctly.");
  }

  const { data: optionRows, error: optionsError } = await supabase
    .from("assessment_options").select("id,question_id,option_number,option_text")
    .in("question_id", questionRows.map((question) => question.id))
    .order("option_number", { ascending: true });
  if (optionsError || optionRows?.length !== 12) {
    throw new Error("Unable to load the assessment options.");
  }

  const questions: AssessmentQuestion[] = questionRows.map((question) => ({
    id: question.id,
    number: question.question_number,
    text: question.question_text,
    options: optionRows.filter((option) => option.question_id === question.id).map((option) => ({
      id: option.id, number: option.option_number, text: option.option_text,
    })),
  }));
  if (questions.some((question) => question.options.length !== 4)) {
    throw new Error("Some assessment questions are missing options.");
  }

  return { ...base, questions };
}
