import Link from "next/link";

export type SavedAssessmentScore = {
  correctAnswers: number;
  totalQuestions: number;
};

type Props = {
  projectName: string;
  overviewHref: string;
  totalMissions: number;
  result: SavedAssessmentScore | null;
  savedNow: boolean;
};

// Render only official, database-backed assessment results. The score is
// obtained from assessment_progress on page load, or returned by the
// database-backed grading action immediately after submission.
export default function AssessmentResults({
  projectName,
  overviewHref,
  totalMissions,
  result,
  savedNow,
}: Props) {
  const scoreIsValid =
    result !== null &&
    Number.isInteger(result.correctAnswers) &&
    Number.isInteger(result.totalQuestions) &&
    result.totalQuestions > 0 &&
    result.correctAnswers >= 0 &&
    result.correctAnswers <= result.totalQuestions;

  const correct = scoreIsValid ? result.correctAnswers : null;
  const total = scoreIsValid ? result.totalQuestions : null;
  const incorrect = correct !== null && total !== null ? total - correct : null;
  const percent = correct !== null && total !== null
    ? Math.round((correct / total) * 100)
    : null;

  const feedback =
    correct === null || total === null
      ? null
      : correct === total
        ? "Excellent work! You answered every question correctly. Keep using these skills in your next project."
        : correct >= Math.ceil(total * 2 / 3)
          ? "Well done! You understand most of the concepts. Review the project lessons to strengthen the topics you missed."
          : "You completed the project! Revisit the lessons and reference solutions to reinforce the concepts before your next challenge.";

  return (
    <section
      aria-labelledby="assessment-completed-heading"
      aria-live="polite"
      className="mt-8 rounded-3xl border border-emerald-200 bg-white p-5 shadow-sm dark:border-emerald-400/20 dark:bg-[#121d35] sm:p-8 lg:p-10"
    >
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-3xl text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300" aria-hidden="true">
        ✓
      </div>
      <p className="mt-6 font-mono text-xs font-bold uppercase tracking-[0.16em] text-emerald-700 dark:text-emerald-300">
        Project status: Completed
      </p>
      <h2 id="assessment-completed-heading" className="mt-3 text-2xl font-extrabold leading-tight sm:text-3xl">
        Congratulations! Your {projectName} project is complete.
      </h2>
      <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-600 dark:text-slate-300 sm:text-base">
        You completed all {totalMissions} guided missions and submitted your final assessment.
        Project completion does not require a minimum assessment score.
        Your submitted result is saved to your account.
      </p>

      {scoreIsValid && correct !== null && incorrect !== null && total !== null && percent !== null ? (
        <>
          <div role="group" aria-label="Your assessment results" className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="min-w-0 rounded-2xl border border-blue-200 bg-blue-50 p-5 dark:border-cyan-400/20 dark:bg-cyan-400/10">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">Assessment score</p>
              <p className="mt-2 font-mono text-3xl font-extrabold text-blue-700 dark:text-cyan-300 sm:text-4xl">
                {correct} <span className="text-lg text-slate-500 dark:text-slate-400">/ {total}</span>
              </p>
              <p className="mt-1 text-sm font-semibold text-blue-700 dark:text-cyan-300">{percent}%</p>
            </div>
            <div className="min-w-0 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 dark:border-emerald-400/20 dark:bg-emerald-400/10">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">Correct answers</p>
              <p className="mt-2 font-mono text-3xl font-extrabold text-emerald-700 dark:text-emerald-300 sm:text-4xl">{correct}</p>
            </div>
            <div className="min-w-0 rounded-2xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-400/20 dark:bg-amber-400/10">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">Incorrect answers</p>
              <p className="mt-2 font-mono text-3xl font-extrabold text-amber-800 dark:text-amber-300 sm:text-4xl">{incorrect}</p>
            </div>
          </div>
          <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-white/10 dark:bg-slate-800/40">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Assessment feedback</h3>
            <p className="mt-2 text-sm leading-7 text-slate-700 dark:text-slate-300">{feedback}</p>
            <p className="mt-2 text-xs leading-6 text-slate-500 dark:text-slate-400">
              This feedback reflects your overall score; individual answers are not disclosed.
            </p>
          </div>
        </>
      ) : (
        <p role="status" className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-200">
          Your project completion is recorded, but the saved assessment score is unavailable.
          Please refresh this page or contact support if it remains missing.
        </p>
      )}
      {savedNow && (
        <p role="status" className="mt-5 text-sm font-semibold text-emerald-700 dark:text-emerald-300">
          Assessment submitted and saved successfully.
        </p>
      )}
      <nav aria-label="Next steps" className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <Link href="/account" className="inline-flex min-h-12 items-center justify-center rounded-xl bg-blue-600 px-5 py-3 text-center text-sm font-bold text-white transition hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-cyan-400 dark:text-slate-950 dark:hover:bg-cyan-300 dark:focus-visible:outline-cyan-300">
          Go to learner dashboard
        </Link>
        <Link href="/projects" className="inline-flex min-h-12 items-center justify-center rounded-xl border border-blue-200 bg-blue-50 px-5 py-3 text-center text-sm font-bold text-blue-800 transition hover:bg-blue-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-cyan-400/30 dark:bg-cyan-400/10 dark:text-cyan-200 dark:hover:bg-cyan-400/20">
          Explore more projects
        </Link>
        <Link href={overviewHref} className="inline-flex min-h-12 items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-3 text-center text-sm font-bold text-slate-700 transition hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-slate-600 dark:bg-slate-800/40 dark:text-slate-200 dark:hover:bg-slate-800">
          Review completed project
        </Link>
      </nav>
    </section>
  );
}
