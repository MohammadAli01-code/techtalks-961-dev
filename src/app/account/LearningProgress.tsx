import Link from "next/link";
import {
  getLearnerDashboard,
  type DashboardProject,
} from "@/lib/learner-dashboard/server";

function statusClass(status: DashboardProject["status"]) {
  if (status === "Completed") {
    return "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-400/25 dark:bg-emerald-400/10 dark:text-emerald-200";
  }
  if (status === "Assessment ready") {
    return "border-cyan-200 bg-cyan-50 text-cyan-800 dark:border-cyan-400/25 dark:bg-cyan-400/10 dark:text-cyan-200";
  }
  if (status === "Content unavailable") {
    return "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-400/25 dark:bg-amber-400/10 dark:text-amber-200";
  }
  return "border-blue-200 bg-blue-50 text-blue-700 dark:border-cyan-400/20 dark:bg-cyan-400/10 dark:text-cyan-200";
}

function ProjectCard({ project }: { project: DashboardProject }) {
  return (
    <article className="group relative flex h-full min-w-0 flex-col overflow-hidden rounded-[22px] border border-slate-200 bg-[#f9fbff] p-5 transition-all duration-200 hover:border-blue-300 hover:shadow-[0_12px_30px_rgba(0,102,255,0.065)] dark:border-white/10 dark:bg-[#0c1529]/75 dark:hover:border-cyan-400/25 dark:hover:shadow-none sm:p-5">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#0066FF]/80 via-blue-400/70 to-cyan-400/60" />

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h4 className="break-words text-[15px] font-extrabold leading-6 tracking-tight sm:text-base">
            {project.title}
          </h4>
          <p className="mt-2 text-xs font-medium capitalize leading-5 text-slate-500 dark:text-slate-400">
            {project.difficulty} · {project.completedMissions} of {project.totalMissions} missions completed
          </p>
        </div>
        <span className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-1 text-[11px] font-bold ${statusClass(project.status)}`}>
          {project.status}
        </span>
      </div>

      <div className="mt-5 flex items-center justify-between gap-3 text-xs font-bold">
        <span className="text-slate-600 dark:text-slate-300">Mission progress</span>
        <span className="font-mono text-sm font-extrabold tabular-nums text-[#0066FF] dark:text-cyan-300">
          {project.progressPercent}%
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={`${project.title} mission completion`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={project.progressPercent}
        aria-valuetext={`${project.completedMissions} of ${project.totalMissions} missions completed`}
        className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700/80"
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#0066FF] to-cyan-400 motion-safe:transition-[width] motion-safe:duration-500"
          style={{ width: `${project.progressPercent}%` }}
        />
      </div>

      <div className="mt-4 flex-1 space-y-3">
        {project.savedScore && (
          <p className="rounded-xl border border-emerald-200/80 bg-emerald-50/80 px-3 py-2.5 text-xs font-bold leading-5 text-emerald-800 dark:border-emerald-400/15 dark:bg-emerald-400/[0.07] dark:text-emerald-200">
            Saved assessment: {project.savedScore.correct}/{project.savedScore.total}
            {project.savedScore.total > 0 ? ` (${Math.round(project.savedScore.correct / project.savedScore.total * 100)}%)` : ""}
          </p>
        )}
        {project.nextMission && !project.completed && (
          <p className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs leading-5 text-slate-600 dark:border-white/10 dark:bg-white/[0.035] dark:text-slate-300 sm:text-sm sm:leading-6">
            Next: Level {project.nextMission.levelNumber}, Mission {project.nextMission.missionNumber}
            {" — "}{project.nextMission.title}
          </p>
        )}
        {project.status === "Assessment ready" && (
          <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">
            All missions are complete. Take the final assessment to finish this project.
          </p>
        )}
        {project.completed && !project.savedScore && (
          <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">
            Your project completion is saved; the score for this older result is unavailable.
          </p>
        )}
      </div>

      <Link
        href={project.actionHref}
        className="mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#0066FF] px-4 py-2.5 text-center text-sm font-bold text-white shadow-[0_8px_20px_rgba(0,102,255,0.14)] transition hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-cyan-400 dark:text-[#071328] dark:shadow-none dark:hover:bg-cyan-300"
      >
        {project.actionLabel}
        <span aria-hidden="true">→</span>
      </Link>
    </article>
  );
}

function DashboardError() {
  return (
    <section
      aria-labelledby="learning-progress-heading"
      className="relative min-w-0 overflow-hidden rounded-[26px] border border-slate-200/90 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#11182b] sm:p-7"
    >
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0066FF] to-cyan-400" />
      <h2 id="learning-progress-heading" className="text-xl font-extrabold">Learning Progress</h2>
      <p role="alert" className="mt-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-5 text-sm text-amber-900 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-200">
        Your saved progress could not be loaded. Please refresh the page and try again.
      </p>
    </section>
  );
}

const statItem =
  "relative min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-[#f9fbff] px-4 py-4 dark:border-white/10 dark:bg-white/[0.035] sm:px-4 sm:py-5";

export default async function LearningProgress({ userId }: { userId: string }) {
  let dashboard: Awaited<ReturnType<typeof getLearnerDashboard>>;
  try {
    dashboard = await getLearnerDashboard(userId);
  } catch (error) {
    console.error("Unable to load the authenticated learner dashboard:", error);
    return <DashboardError />;
  }

  const { projects, stats } = dashboard;
  const unfinished = projects.filter((project) => !project.completed);
  const completed = projects.filter((project) => project.completed);

  return (
    <section
      aria-labelledby="learning-progress-heading"
      className="relative min-w-0 overflow-hidden rounded-[26px] border border-slate-200/90 bg-white p-5 shadow-[0_12px_40px_rgba(22,50,95,0.04)] dark:border-white/10 dark:bg-[#11182b] dark:shadow-none sm:p-7"
    >
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0066FF] via-blue-400 to-cyan-400" />
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="font-mono text-xs font-semibold tracking-wide text-[#0066FF] dark:text-cyan-300">
            {"// learning.progress"}
          </p>
          <h2 id="learning-progress-heading" className="mt-2.5 text-xl font-extrabold tracking-tight sm:text-2xl">
            Learning Progress
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
            Your progress is saved to your account.
          </p>
        </div>
        <Link
          href="/projects"
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-sm font-bold text-[#0066FF] transition hover:bg-blue-100 dark:border-cyan-400/20 dark:bg-cyan-400/[0.08] dark:text-cyan-300 dark:hover:bg-cyan-400/[0.14]"
        >
          Explore projects <span aria-hidden="true">→</span>
        </Link>
      </div>

      {projects.length === 0 ? (
        <div className="mt-6 rounded-[22px] border border-dashed border-blue-200 bg-blue-50/50 px-5 py-9 text-center dark:border-cyan-400/20 dark:bg-cyan-400/[0.035] sm:px-8">
          <span aria-hidden="true" className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-blue-100 bg-white text-[#0066FF] dark:border-cyan-400/15 dark:bg-[#152644] dark:text-cyan-300">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="m8 5-7 7 7 7M16 5l7 7-7 7M14 3l-4 18" />
            </svg>
          </span>
          <p className="mx-auto max-w-md text-sm leading-7 text-slate-600 dark:text-slate-300">
            You haven&apos;t enrolled in a published guided project yet. Choose one to begin learning.
          </p>
          <Link
            href="/projects"
            className="mt-5 inline-flex min-h-11 items-center justify-center rounded-xl bg-[#0066FF] px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            Explore Projects
          </Link>
        </div>
      ) : (
        <>
          {/* Existing live statistics, with a more scannable visual layout. */}
          <div aria-label="Overall learner statistics" className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className={statItem}>
              <div aria-hidden="true" className="mb-3 h-1 w-7 rounded-full bg-[#0066FF]" />
              <p className="text-xs font-semibold leading-5 text-slate-600 dark:text-slate-300">Enrolled</p>
              <p className="mt-1.5 font-mono text-2xl font-extrabold tabular-nums text-[#0066FF] dark:text-cyan-300 sm:text-[27px]">{stats.enrolled}</p>
            </div>
            <div className={statItem}>
              <div aria-hidden="true" className="mb-3 h-1 w-7 rounded-full bg-cyan-500" />
              <p className="text-xs font-semibold leading-5 text-slate-600 dark:text-slate-300">In progress</p>
              <p className="mt-1.5 font-mono text-2xl font-extrabold tabular-nums sm:text-[27px]">{stats.inProgress}</p>
            </div>
            <div className={statItem}>
              <div aria-hidden="true" className="mb-3 h-1 w-7 rounded-full bg-emerald-500" />
              <p className="text-xs font-semibold leading-5 text-slate-600 dark:text-slate-300">Completed projects</p>
              <p className="mt-1.5 font-mono text-2xl font-extrabold tabular-nums text-emerald-700 dark:text-emerald-300 sm:text-[27px]">{stats.completed}</p>
            </div>
            <div className={statItem}>
              <div aria-hidden="true" className="mb-3 h-1 w-7 rounded-full bg-blue-400" />
              <p className="text-xs font-semibold leading-5 text-slate-600 dark:text-slate-300">Missions completed</p>
              <p className="mt-1.5 font-mono text-2xl font-extrabold tabular-nums sm:text-[27px]">
                {stats.missionsCompleted}<span className="text-sm text-slate-500 dark:text-slate-400"> / {stats.missionsAvailable}</span>
              </p>
            </div>
          </div>

          <div className="mt-4 rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50 to-cyan-50/50 px-4 py-4 dark:border-cyan-400/10 dark:from-[#11223d] dark:to-[#102538] sm:px-5">
            <p className="text-xs leading-6 text-slate-600 dark:text-slate-300">
              Overall mission progress: <span className="font-bold tabular-nums text-[#0066FF] dark:text-cyan-300">{stats.overallProgressPercent}%</span> across your enrolled projects.
              {stats.notStarted > 0 ? ` ${stats.notStarted} project(s) not started.` : ""}
            </p>
            <div
              role="progressbar"
              aria-label="Overall mission progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={stats.overallProgressPercent}
              className="mt-3 h-2 overflow-hidden rounded-full bg-blue-200/70 dark:bg-slate-700"
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#0066FF] to-cyan-400 motion-safe:transition-[width] motion-safe:duration-500"
                style={{ width: `${stats.overallProgressPercent}%` }}
              />
            </div>
          </div>

          {unfinished.length > 0 && (
            <section aria-labelledby="active-learning-heading" className="mt-8">
              <div className="border-b border-slate-200 pb-4 dark:border-white/10">
                <h3 id="active-learning-heading" className="text-base font-extrabold tracking-tight sm:text-lg">Continue learning</h3>
                <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-300">
                  Pick up at the first mission you haven&apos;t finished.
                </p>
              </div>
              <div className="mt-4 grid gap-4 lg:grid-cols-2 xl:grid-cols-2">
                {unfinished.map((project) => <ProjectCard key={project.id} project={project} />)}
              </div>
            </section>
          )}
          {completed.length > 0 && (
            <section aria-labelledby="completed-projects-heading" className="mt-8">
              <div className="border-b border-slate-200 pb-4 dark:border-white/10">
                <h3 id="completed-projects-heading" className="text-base font-extrabold tracking-tight sm:text-lg">Completed projects</h3>
                <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-300">
                  Your final assessments are saved and can be revisited.
                </p>
              </div>
              <div className="mt-4 grid gap-4 lg:grid-cols-2 xl:grid-cols-2">
                {completed.map((project) => <ProjectCard key={project.id} project={project} />)}
              </div>
            </section>
          )}
        </>
      )}
    </section>
  );
}
