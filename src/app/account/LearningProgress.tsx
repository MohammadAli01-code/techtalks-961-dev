import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

// Database-backed learning progress. Never infer completion from localStorage
// or the number of checked tasks: only mission_progress is official.
const activeProjects = new Set([
  "personal-portfolio",
  "quiz-application",
  "ecommerce-frontend",
  "counter-app",
  "todo-list",
  "expense-tracker",
]);

type Level = { id: number; project_id: number; level_number: number };
type Mission = { id: number; level_id: number; mission_number: number };

function statusClass(isCompleted: boolean, isAssessmentReady: boolean) {
  if (isCompleted) {
    return "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-200";
  }
  if (isAssessmentReady) {
    return "border-cyan-300 bg-cyan-50 text-cyan-800 dark:border-cyan-400/30 dark:bg-cyan-400/10 dark:text-cyan-200";
  }
  return "border-blue-200 bg-blue-50 text-blue-700 dark:border-cyan-400/20 dark:bg-cyan-400/10 dark:text-cyan-200";
}

function ProgressError() {
  return (
    <p role="alert" className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-5 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
      Your saved learning progress could not be loaded right now. Please refresh this page.
    </p>
  );
}

export default async function LearningProgress({ userId }: { userId: string }) {
  const supabase = await createClient();
  const { data: enrollmentRows, error: enrollmentError } = await supabase
    .from("project_enrollments")
    .select("project_id, enrolled_at")
    .eq("user_id", userId)
    .order("enrolled_at", { ascending: false });

  if (enrollmentError) {
    console.error("Dashboard enrollment loading failed:", enrollmentError.message);
    return <ProgressError />;
  }

  const enrollments = enrollmentRows ?? [];
  const projectIds = [...new Set(enrollments.map((row) => row.project_id))];

  if (projectIds.length === 0) {
    return (
      <section aria-labelledby="learning-progress-heading" className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#11182b]">
        <h2 id="learning-progress-heading" className="text-xl font-bold">Learning Progress</h2>
        <p className="mt-4 text-sm leading-7 text-slate-600 dark:text-slate-300">
          You haven&apos;t started a guided project yet. Pick one to begin your first mission.
        </p>
        <Link href="/projects" className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-[#0066FF] px-5 py-3 text-sm font-bold text-white hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600">
          Explore Projects →
        </Link>
      </section>
    );
  }

  // Fetch only the current learner's enrolled projects and progress. Keep
  // queries grouped rather than fetching data separately for each card.
  const { data: projects, error: projectsError } = await supabase
    .from("projects")
    .select("id, slug, title, difficulty")
    .in("id", projectIds);
  const { data: levels, error: levelsError } = await supabase
    .from("levels")
    .select("id, project_id, level_number")
    .in("project_id", projectIds)
    .order("level_number", { ascending: true });

  if (projectsError || levelsError || !projects || !levels) {
    console.error("Dashboard project loading failed:", projectsError?.message ?? levelsError?.message);
    return <ProgressError />;
  }

  const levelIds = levels.map((level) => level.id);
  const projectList = projects.filter((project) => activeProjects.has(project.slug));
  const missionResult = levelIds.length
    ? await supabase.from("missions").select("id, level_id, mission_number").in("level_id", levelIds)
    : { data: [] as Mission[], error: null };

  if (missionResult.error || !missionResult.data) {
    console.error("Dashboard mission loading failed:", missionResult.error?.message);
    return <ProgressError />;
  }

  const missions = missionResult.data as Mission[];
  const missionIds = missions.map((mission) => mission.id);
  const progressResult = missionIds.length
    ? await supabase.from("mission_progress").select("mission_id").eq("user_id", userId).in("mission_id", missionIds)
    : { data: [] as { mission_id: number }[], error: null };
  const { data: assessments, error: assessmentsError } = await supabase
    .from("assessments")
    .select("id, project_id")
    .in("project_id", projectIds);

  if (progressResult.error || assessmentsError || !progressResult.data || !assessments) {
    console.error("Dashboard progress loading failed:", progressResult.error?.message ?? assessmentsError?.message);
    return <ProgressError />;
  }

  const assessmentIds = assessments.map((assessment) => assessment.id);
  const scoresResult = assessmentIds.length
    ? await supabase.from("assessment_progress").select("assessment_id, correct_answers, total_questions")
      .eq("user_id", userId).in("assessment_id", assessmentIds)
    : { data: [] as { assessment_id: number; correct_answers: number | null; total_questions: number | null }[], error: null };

  if (scoresResult.error || !scoresResult.data) {
    console.error("Dashboard assessment status loading failed:", scoresResult.error?.message);
    return <ProgressError />;
  }

  const completedMissionIds = new Set(progressResult.data.map((item) => item.mission_id));
  const assessmentByProject = new Map(assessments.map((assessment) => [assessment.project_id, assessment.id]));
  const scoreByAssessment = new Map(scoresResult.data.map((score) => [score.assessment_id, score]));
  const levelById = new Map((levels as Level[]).map((level) => [level.id, level]));
  const enrollmentRank = new Map(enrollments.map((item, index) => [item.project_id, index]));

  const cards = projectList
    .sort((a, b) => (enrollmentRank.get(a.id) ?? 0) - (enrollmentRank.get(b.id) ?? 0))
    .map((project) => {
      const sortedMissions = missions
        .filter((mission) => levelById.get(mission.level_id)?.project_id === project.id)
        .sort((a, b) => {
          const levelA = levelById.get(a.level_id)?.level_number ?? 0;
          const levelB = levelById.get(b.level_id)?.level_number ?? 0;
          return levelA - levelB || a.mission_number - b.mission_number;
        });
      const count = sortedMissions.filter((mission) => completedMissionIds.has(mission.id)).length;
      const total = sortedMissions.length;
      const percent = total ? Math.round((count / total) * 100) : 0;
      const nextMission = sortedMissions.find((mission) => !completedMissionIds.has(mission.id));
      const assessmentId = assessmentByProject.get(project.id);
      const savedAssessment = assessmentId === undefined ? undefined : scoreByAssessment.get(assessmentId);
      const completed = savedAssessment !== undefined; // A saved record, not a score threshold.
      const assessmentReady = total > 0 && count === total;
      const hrefBase = `/projects/${project.slug}`;
      const nextLevelNumber = nextMission ? levelById.get(nextMission.level_id)?.level_number : null;
      const href = nextMission && nextLevelNumber
        ? `${hrefBase}/levels/${nextLevelNumber}/missions/${nextMission.mission_number}`
        : assessmentReady
          ? `${hrefBase}/assessment`
          : hrefBase;
      const status = completed ? "Completed" : assessmentReady ? "Assessment ready" : count ? "In progress" : "Not started";
      const actionText = completed ? "View Results" : assessmentReady ? "Take Assessment" : count ? "Continue Project" : "Start Learning";
      const scoreText = savedAssessment && savedAssessment.correct_answers != null && savedAssessment.total_questions != null
        ? `Assessment: ${savedAssessment.correct_answers}/${savedAssessment.total_questions}` : null;

      return { id: project.id, title: project.title, difficulty: project.difficulty, count, total, percent, status, completed, assessmentReady, href, actionText, scoreText };
    });

  return (
    <section aria-labelledby="learning-progress-heading" className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#11182b]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-xs font-semibold text-blue-600 dark:text-cyan-400">{"// learning.progress"}</p>
          <h2 id="learning-progress-heading" className="mt-2 text-xl font-bold">Learning Progress</h2>
        </div>
        <Link href="/projects" className="text-sm font-bold text-blue-700 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600 dark:text-cyan-300">
          Explore projects →
        </Link>
      </div>
      {cards.length === 0 ? (
        <p className="mt-5 text-sm text-slate-600 dark:text-slate-300">No active guided projects are available for your enrollments.</p>
      ) : (
        <div className="mt-6 space-y-4">
          {cards.map((card) => (
            <article key={card.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-white/[0.03] sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-base font-extrabold">{card.title}</h3>
                  <p className="mt-1 text-xs font-medium capitalize text-slate-500 dark:text-slate-400">{card.difficulty} • {card.count} of {card.total} missions completed</p>
                </div>
                <span className={`rounded-full border px-3 py-1.5 text-xs font-bold ${statusClass(card.completed, card.assessmentReady)}`}>{card.status}</span>
              </div>
              <div className="mt-4 flex items-center justify-between gap-3 text-xs font-bold">
                <span className="text-slate-600 dark:text-slate-300">Mission progress</span>
                <span className="tabular-nums text-blue-700 dark:text-cyan-300">{card.percent}%</span>
              </div>
              <div role="progressbar" aria-label={`${card.title} missions completed`} aria-valuenow={card.percent} aria-valuemin={0} aria-valuemax={100} className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                <div className="h-full rounded-full bg-gradient-to-r from-blue-600 to-cyan-400" style={{ width: `${card.percent}%` }} />
              </div>
              {card.scoreText && <p className="mt-3 text-xs font-semibold text-emerald-700 dark:text-emerald-300">{card.scoreText}</p>}
              <Link href={card.href} className="mt-4 inline-flex min-h-11 items-center justify-center rounded-xl bg-[#0066FF] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-cyan-400 dark:text-slate-950 dark:hover:bg-cyan-300">
                {card.actionText} →
              </Link>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
