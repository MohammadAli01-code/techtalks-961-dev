import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ProjectEnrollmentButton from "@/components/guided-projects/ProjectEnrollmentButton";
import { getGuidedLearningPath } from "@/lib/guided-projects/guided-server";
import { isProjectEnrolled } from "@/lib/guided-projects/enrollment";
import { availableReactGuidedProjects, isActiveReactProject } from "@/lib/guided-projects/react-projects";

type Props = { params: Promise<{ projectSlug: string }> };

export default async function ReactProjectOverview({ params }: Props) {
  const { projectSlug } = await params;
  if (!isActiveReactProject(projectSlug)) notFound();

  const config = availableReactGuidedProjects[projectSlug];
  const base = `/projects/${projectSlug}`;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) redirect(`/login?next=${encodeURIComponent(base)}`);

  const { projectId, missions, levels: levelRecords } = await getGuidedLearningPath(projectSlug);
  const enrolled = await isProjectEnrolled(data.claims.sub, projectId);
  const { data: progress, error: progressError } = await supabase
    .from("mission_progress")
    .select("mission_id")
    .eq("user_id", data.claims.sub)
    .in("mission_id", missions.map((mission) => mission.id));
  if (progressError) throw new Error("Unable to load your learning progress.");

  const finished = new Set((progress ?? []).map((record) => record.mission_id));
  const completed = missions.filter((mission) => finished.has(mission.id)).length;
  const percent = missions.length ? Math.round((completed / missions.length) * 100) : 0;
  const next = missions.find((mission) => !finished.has(mission.id));
  const nextHref = next
    ? `${base}/levels/${next.level}/missions/${next.number}`
    : `${base}/assessment`;

  const numbers = Object.keys(levelRecords).map(Number).sort((a, b) => a - b);
  const levels = numbers.map((number) => {
    const level = levelRecords[number];
    const levelMissions = missions.filter((mission) => mission.level === number);
    const done = levelMissions.filter((mission) => finished.has(mission.id)).length;
    return {
      ...level,
      missions: levelMissions,
      completed: done,
      status: done === levelMissions.length ? "completed" : enrolled && levelMissions.some((mission) => mission.id === next?.id) ? "available" : "locked",
    };
  });

  let savedScore: { correct_answers: number; total_questions: number } | null = null;
  if (completed === missions.length) {
    const { data: assessment, error: assessmentError } = await supabase
      .from("assessments").select("id").eq("project_id", projectId).maybeSingle();
    if (assessmentError) throw new Error("Unable to load your assessment status.");
    if (assessment) {
      const { data: result, error: scoreError } = await supabase
        .from("assessment_progress")
        .select("correct_answers,total_questions")
        .eq("user_id", data.claims.sub)
        .eq("assessment_id", assessment.id)
        .maybeSingle();
      if (scoreError) throw new Error("Unable to load your assessment status.");
      savedScore = result;
    }
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-slate-50 text-slate-900 transition-colors duration-300 dark:bg-[#080d1e] dark:text-white">
      <div aria-hidden="true" className="pointer-events-none absolute -right-40 top-20 h-96 w-96 rounded-full bg-blue-400/10 blur-3xl dark:bg-blue-600/10" />
      <div aria-hidden="true" className="pointer-events-none absolute -left-40 top-[700px] h-96 w-96 rounded-full bg-cyan-400/10 blur-3xl dark:bg-cyan-500/10" />

      <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <nav aria-label="Breadcrumb">
          <Link href="/projects" className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-cyan-300">
            ← Back to Projects
          </Link>
        </nav>

        <section className="mt-9 grid items-center gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-12">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-4 py-1.5 text-xs font-bold text-emerald-700 dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-300">{config.difficulty} Level</span>
              <span className="font-mono text-xs font-semibold uppercase tracking-widest text-blue-600 dark:text-cyan-300">Guided React Project</span>
            </div>
            <h1 className="mt-6 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-[3.4rem]">
              Build Your Own
              <span className="mt-1 block bg-gradient-to-r from-blue-600 to-cyan-500 bg-clip-text text-transparent dark:from-blue-400 dark:to-cyan-300">{config.title}</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-8 text-slate-600 dark:text-slate-300">{config.tagline}</p>
            <p className="mt-4 max-w-xl text-sm leading-7 text-slate-500 dark:text-slate-400">{config.description}</p>

            <div className="mt-7 grid max-w-sm grid-cols-3 gap-3">
              {[
                { label: "Levels", value: levels.length },
                { label: "Missions", value: missions.length },
                { label: "Completed", value: `${percent}%` },
              ].map((item) => (
                <div key={item.label} className="rounded-xl border border-slate-200 bg-white/80 p-3 dark:border-slate-700/70 dark:bg-[#151d34]">
                  <p className="text-xl font-extrabold text-blue-600 dark:text-cyan-300">{item.value}</p>
                  <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">{item.label}</p>
                </div>
              ))}
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a href="#levels" className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-bold text-white hover:bg-blue-700 dark:bg-cyan-400 dark:text-slate-950 dark:hover:bg-cyan-300">Explore Learning Levels ↓</a>
              <a href="#preview" className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-bold text-slate-700 hover:border-blue-400 dark:border-slate-700 dark:bg-[#151d34] dark:text-slate-200 dark:hover:border-cyan-400">View Final Result</a>
              {!enrolled ? (
                <ProjectEnrollmentButton slug={projectSlug} id="enrollment" />
              ) : (
                <Link href={nextHref} className="inline-flex items-center justify-center rounded-xl border border-blue-200 bg-blue-50 px-6 py-3.5 text-sm font-bold text-blue-700 hover:bg-blue-100 dark:border-cyan-400/30 dark:bg-cyan-400/10 dark:text-cyan-200">
                  {next ? "Continue Learning →" : savedScore ? "Review Assessment →" : "Take Final Assessment →"}
                </Link>
              )}
            </div>
          </div>

          <section id="preview" aria-label="Finished React application preview" className="scroll-mt-24">
            <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white p-3 shadow-xl shadow-slate-200/50 dark:border-slate-700/70 dark:bg-[#151d34] dark:shadow-black/20 sm:p-4">
              <div className="mb-4 flex items-center justify-between gap-3 px-2">
                <div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-rose-400" /><span className="h-2.5 w-2.5 rounded-full bg-amber-400" /><span className="h-2.5 w-2.5 rounded-full bg-emerald-400" /></div>
                <span className="font-mono text-xs text-slate-400">react-project-preview.tsx</span>
              </div>
              <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700">
                <Image src={config.preview} alt={`Finished ${config.title} application`} width={1200} height={750} priority className="h-auto w-full" />
              </div>
              <p className="mt-4 text-center text-xs text-slate-500 dark:text-slate-400">The final result you will build across {levels.length} levels</p>
            </div>
          </section>
        </section>

        <section className="mt-20 rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-700/70 dark:bg-[#151d34] sm:p-8">
          <div className="grid gap-8 md:grid-cols-[0.65fr_1fr]">
            <div><p className="font-mono text-xs font-bold uppercase tracking-widest text-blue-600 dark:text-cyan-300">What you will achieve</p><h2 className="mt-3 text-2xl font-extrabold sm:text-3xl">Learn by Building</h2><p className="mt-4 text-sm leading-7 text-slate-600 dark:text-slate-400">Each React concept appears when you need it, so you can see how your code helps build the finished application.</p></div>
            <ul className="grid gap-4 sm:grid-cols-2">{config.outcomes.map((outcome) => <li key={outcome} className="flex items-start gap-3"><span aria-hidden="true" className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-600 dark:bg-cyan-400/10 dark:text-cyan-300">✓</span><span className="text-sm leading-6 text-slate-700 dark:text-slate-300">{outcome}</span></li>)}</ul>
          </div>
        </section>

        <section id="levels" className="mt-20 scroll-mt-24">
          <div className="mb-8"><p className="font-mono text-xs font-bold uppercase tracking-widest text-blue-600 dark:text-cyan-300">Your learning journey</p><h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">{levels.length} Levels. One Complete App.</h2><p className="mt-4 max-w-2xl text-sm leading-7 text-slate-600 dark:text-slate-400">Follow the missions in order. Expand a level to preview its mission roadmap and track your progress.</p></div>
          <div className="space-y-4">
            {levels.map((level) => (
              <details key={level.number} className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition-colors open:border-blue-300 dark:border-slate-700/70 dark:bg-[#151d34] dark:open:border-cyan-400/40">
                <summary className="flex cursor-pointer list-none items-center gap-4 p-5 marker:hidden [&::-webkit-details-marker]:hidden sm:gap-6 sm:p-6">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-blue-50 font-mono text-xl font-extrabold text-blue-600 dark:bg-cyan-400/10 dark:text-cyan-300">{String(level.number).padStart(2,"0")}</div>
                  <div className="min-w-0 flex-1"><p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-blue-600 dark:text-cyan-300">Level {level.number}</p><h3 className="text-base font-bold sm:text-xl">{level.name}</h3><p className="mt-2 hidden text-sm leading-6 text-slate-500 dark:text-slate-400 sm:block">{level.description}</p></div>
                  <span className="hidden rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300 sm:inline-flex">{level.completed}/{level.missions.length} Missions</span>
                  <span className={`rounded-full px-3 py-1.5 text-xs font-bold ${level.status === "completed" ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300" : level.status === "available" ? "bg-blue-100 text-blue-700 dark:bg-cyan-400/10 dark:text-cyan-300" : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"}`}>{level.status === "completed" ? "Completed" : level.status === "available" ? "In Progress" : "Locked"}</span>
                  <span aria-hidden="true" className="text-xl text-blue-600 transition-transform group-open:rotate-180 dark:text-cyan-300">↓</span>
                </summary>
                <div className="border-t border-slate-200 px-5 pb-7 pt-6 dark:border-slate-700/70 sm:px-8">
                  <div className="mb-7 rounded-xl bg-blue-50 p-4 dark:bg-[#101b31]"><p className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-cyan-300">Level Objective</p><p className="mt-2 text-sm leading-7 text-slate-700 dark:text-slate-300">{level.goal}</p></div>
                  <p className="mb-6 text-sm font-bold">Mission Roadmap</p>
                  <ol className="relative ml-5 space-y-7 border-l-2 border-blue-200 pl-9 dark:border-cyan-400/30">
                    {level.missions.map((mission,index) => {
                      const done = finished.has(mission.id);
                      const available = enrolled && mission.id === next?.id;
                      return <li key={mission.id} className="relative">
                        <span className={`absolute -left-[55px] top-0 flex h-9 w-9 items-center justify-center rounded-full border-2 font-mono text-xs font-bold ${done ? "border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10" : available ? "border-blue-500 bg-white text-blue-600 dark:border-cyan-400 dark:bg-[#151d34]" : "border-slate-300 bg-slate-100 text-slate-500 dark:border-slate-600 dark:bg-slate-800"}`}>{index+1}</span>
                        {done || available ? <Link href={`${base}/levels/${mission.level}/missions/${mission.number}`} className="block rounded-lg p-2 hover:bg-blue-50 dark:hover:bg-cyan-400/10"><p className="text-[10px] uppercase tracking-widest text-slate-500 dark:text-slate-400">Mission {mission.number}</p><p className="mt-1 text-sm font-bold">{mission.title}</p><p className="mt-2 text-xs font-semibold text-blue-600 dark:text-cyan-300">{done ? "✓ Completed" : "● Ready to work on"}</p></Link> : <div className="rounded-lg p-2 opacity-60"><p className="text-[10px] uppercase tracking-widest text-slate-500">Mission {mission.number}</p><p className="mt-1 text-sm font-bold">{mission.title}</p><p className="mt-2 text-xs font-semibold text-slate-400">🔒 Locked</p></div>}
                      </li>;
                    })}
                  </ol>
                  {(level.status === "available" || level.status === "completed") && <Link href={`${base}/levels/${level.number}`} className="mt-8 inline-flex rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-5 py-3 text-sm font-bold text-white dark:from-cyan-300 dark:to-cyan-400 dark:text-slate-950">Open Level Roadmap →</Link>}
                </div>
              </details>
            ))}
          </div>
          {savedScore && <p className="mt-7 rounded-2xl border border-emerald-300 bg-emerald-50 p-6 text-emerald-800 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-200">Project completed · Final assessment: {savedScore.correct_answers}/{savedScore.total_questions}</p>}
        </section>
      </div>
    </main>
  );
}
