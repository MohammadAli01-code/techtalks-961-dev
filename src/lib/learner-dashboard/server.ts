import { createClient } from "@/lib/supabase/server";
import { supportedGuidedProjects } from "@/lib/guided-projects/project-config";

/** The Portfolio uses its own route; all others share the guided-project config. */
const publishedProjectSlugs = new Set(["personal-portfolio", ...supportedGuidedProjects]);

type DatabaseProject = {
  id: number;
  slug: string;
  title: string;
  difficulty: string;
};
type DatabaseLevel = { id: number; project_id: number; level_number: number };
type DatabaseMission = { id: number; level_id: number; mission_number: number; title: string };

type NextMission = {
  levelNumber: number;
  missionNumber: number;
  title: string;
};

export type DashboardProject = {
  id: number;
  slug: string;
  title: string;
  difficulty: string;
  completedMissions: number;
  totalMissions: number;
  progressPercent: number;
  status: "Not started" | "In progress" | "Assessment ready" | "Completed" | "Content unavailable";
  completed: boolean;
  nextMission: NextMission | null;
  actionHref: string;
  actionLabel: string;
  savedScore: { correct: number; total: number } | null;
};

export type DashboardData = {
  projects: DashboardProject[];
  stats: {
    enrolled: number;
    inProgress: number;
    notStarted: number;
    completed: number;
    missionsCompleted: number;
    missionsAvailable: number;
    overallProgressPercent: number;
  };
};

function dataFailure(context: string, details?: string): never {
  console.error(`Learner dashboard ${context}:`, details ?? "Required data missing");
  throw new Error("Unable to load your saved learning progress. Please try again.");
}

/**
 * Server-only dashboard source of truth. All queries use the authenticated
 * user's Supabase session and the current user's RLS-scoped progress records.
 * Mission progress, NOT checked task counts, determines official completion.
 */
export async function getLearnerDashboard(userId: string): Promise<DashboardData> {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user || user.id !== userId) {
    throw new Error("Sign in to view your learning progress.");
  }

  const { data: enrollments, error: enrollmentsError } = await supabase
    .from("project_enrollments")
    .select("project_id, enrolled_at")
    .eq("user_id", user.id)
    .order("enrolled_at", { ascending: false });
  if (enrollmentsError) dataFailure("enrollments", enrollmentsError.message);

  const enrolledIds = [...new Set((enrollments ?? []).map((row) => row.project_id))];
  const empty: DashboardData = {
    projects: [],
    stats: {
      enrolled: 0, inProgress: 0, notStarted: 0, completed: 0,
      missionsCompleted: 0, missionsAvailable: 0, overallProgressPercent: 0,
    },
  };
  if (enrolledIds.length === 0) return empty;

  const [projectsResult, levelsResult, assessmentsResult] = await Promise.all([
    supabase.from("projects").select("id, slug, title, difficulty").in("id", enrolledIds),
    supabase.from("levels").select("id, project_id, level_number").in("project_id", enrolledIds),
    supabase.from("assessments").select("id, project_id").in("project_id", enrolledIds),
  ]);
  if (projectsResult.error || levelsResult.error || assessmentsResult.error ||
      !projectsResult.data || !levelsResult.data || !assessmentsResult.data) {
    dataFailure("project structure", projectsResult.error?.message ?? levelsResult.error?.message ?? assessmentsResult.error?.message);
  }

  const projects: DatabaseProject[] = projectsResult.data.filter((project) =>
    publishedProjectSlugs.has(project.slug),
  );
  const levels: DatabaseLevel[] = levelsResult.data;
  const levelIds = levels.map((level) => level.id);
  const missionsResult = levelIds.length
    ? await supabase.from("missions").select("id, level_id, mission_number, title").in("level_id", levelIds)
    : { data: [] as DatabaseMission[], error: null };
  if (missionsResult.error || !missionsResult.data) {
    dataFailure("mission list", missionsResult.error?.message);
  }
  const missions: DatabaseMission[] = missionsResult.data;
  const missionIds = missions.map((mission) => mission.id);
  const assessmentIds = assessmentsResult.data.map((assessment) => assessment.id);

  const [missionProgressResult, assessmentProgressResult] = await Promise.all([
    missionIds.length
      ? supabase.from("mission_progress").select("mission_id").eq("user_id", user.id).in("mission_id", missionIds)
      : Promise.resolve({ data: [] as { mission_id: number }[], error: null }),
    assessmentIds.length
      ? supabase.from("assessment_progress")
        .select("assessment_id, correct_answers, total_questions")
        .eq("user_id", user.id).in("assessment_id", assessmentIds)
      : Promise.resolve({ data: [] as {
          assessment_id: number; correct_answers: number | null; total_questions: number | null
        }[], error: null }),
  ]);
  if (missionProgressResult.error || assessmentProgressResult.error ||
      !missionProgressResult.data || !assessmentProgressResult.data) {
    dataFailure("saved progress", missionProgressResult.error?.message ?? assessmentProgressResult.error?.message);
  }

  const levelById = new Map(levels.map((level) => [level.id, level]));
  const completedMissionIds = new Set(missionProgressResult.data.map((row) => row.mission_id));
  const assessmentIdByProject = new Map(assessmentsResult.data.map((item) => [item.project_id, item.id]));
  const resultsByAssessmentId = new Map(assessmentProgressResult.data.map((item) => [item.assessment_id, item]));
  const enrollmentOrder = new Map((enrollments ?? []).map((row, index) => [row.project_id, index]));

  const cards: DashboardProject[] = projects
    .sort((left, right) => (enrollmentOrder.get(left.id) ?? 0) - (enrollmentOrder.get(right.id) ?? 0))
    .map((project) => {
      const ordered = missions
        .filter((mission) => levelById.get(mission.level_id)?.project_id === project.id)
        .sort((left, right) => {
          const leftLevel = levelById.get(left.level_id)?.level_number ?? 0;
          const rightLevel = levelById.get(right.level_id)?.level_number ?? 0;
          return leftLevel - rightLevel || left.mission_number - right.mission_number;
        });
      const completedMissions = ordered.filter((mission) => completedMissionIds.has(mission.id)).length;
      const totalMissions = ordered.length;
      const progressPercent = totalMissions ? Math.round(completedMissions / totalMissions * 100) : 0;
      const firstIncomplete = ordered.find((mission) => !completedMissionIds.has(mission.id));
      const nextMission = firstIncomplete ? {
        levelNumber: levelById.get(firstIncomplete.level_id)!.level_number,
        missionNumber: firstIncomplete.mission_number,
        title: firstIncomplete.title,
      } : null;
      const assessmentId = assessmentIdByProject.get(project.id);
      const result = assessmentId === undefined ? undefined : resultsByAssessmentId.get(assessmentId);
      // A persisted completion record is authoritative, even for legacy scores.
      const completed = result !== undefined;
      const savedScore = result?.correct_answers != null && result.total_questions != null
        ? { correct: result.correct_answers, total: result.total_questions }
        : null;
      const base = `/projects/${project.slug}`;
      let status: DashboardProject["status"] = "Not started";
      let actionHref = base;
      let actionLabel = "Start Learning";
      if (totalMissions === 0) {
        status = "Content unavailable";
        actionLabel = "View Project";
      } else if (completed) {
        status = "Completed";
        actionHref = `${base}/assessment`;
        actionLabel = "View Results";
      } else if (completedMissions === totalMissions) {
        status = "Assessment ready";
        actionHref = `${base}/assessment`;
        actionLabel = "Take Assessment";
      } else if (nextMission) {
        status = completedMissions ? "In progress" : "Not started";
        actionHref = `${base}/levels/${nextMission.levelNumber}/missions/${nextMission.missionNumber}`;
        actionLabel = completedMissions ? "Continue Learning" : "Start Learning";
      }
      return {
        id: project.id, slug: project.slug, title: project.title, difficulty: project.difficulty,
        completedMissions, totalMissions, progressPercent, status, completed, nextMission,
        actionHref, actionLabel, savedScore,
      };
    });

  const missionsCompleted = cards.reduce((sum, card) => sum + card.completedMissions, 0);
  const missionsAvailable = cards.reduce((sum, card) => sum + card.totalMissions, 0);
  return {
    projects: cards,
    stats: {
      enrolled: cards.length,
      inProgress: cards.filter((card) => !card.completed && card.completedMissions > 0).length,
      notStarted: cards.filter((card) => card.status === "Not started").length,
      completed: cards.filter((card) => card.completed).length,
      missionsCompleted,
      missionsAvailable,
      overallProgressPercent: missionsAvailable ? Math.round(missionsCompleted / missionsAvailable * 100) : 0,
    },
  };
}
