/** Route-level loading state for slow profile/dashboard retrieval. */
export default function AccountLoading() {
  return (
    <main aria-busy="true" className="relative min-h-screen bg-[#f6f8fd] px-4 py-8 text-slate-900 dark:bg-[#080d1e] dark:text-white sm:px-6 sm:py-10 lg:px-8 lg:py-12">
      <div className="mx-auto max-w-7xl space-y-7 sm:space-y-8">
        <p role="status" className="text-sm font-semibold text-[#0066FF] dark:text-cyan-300">Loading your account and saved progress…</p>
        <div aria-hidden="true" className="space-y-7 motion-safe:animate-pulse sm:space-y-8">
          {/* Welcome header */}
          <div className="rounded-[26px] border border-slate-200 bg-white p-7 dark:border-white/10 dark:bg-[#11182b] sm:p-10">
            <div className="h-4 w-48 max-w-full rounded-full bg-slate-200 dark:bg-slate-700" />
            <div className="mt-6 h-10 w-[26rem] max-w-full rounded-xl bg-slate-200 dark:bg-slate-700" />
            <div className="mt-4 h-4 w-[30rem] max-w-full rounded-full bg-slate-100 dark:bg-slate-800" />
          </div>
          {/* Profile + progress workspace */}
          <div className="grid items-start gap-6 xl:grid-cols-12 xl:gap-7">
            <div className="rounded-[26px] border border-slate-200 bg-white p-6 dark:border-white/10 dark:bg-[#11182b] xl:col-span-4">
              <div className="h-6 w-32 rounded-lg bg-slate-200 dark:bg-slate-700" />
              <div className="mt-6 h-28 rounded-2xl bg-slate-100 dark:bg-slate-800" />
              <div className="mt-6 space-y-3">
                <div className="h-16 rounded-2xl bg-slate-100 dark:bg-slate-800" />
                <div className="h-16 rounded-2xl bg-slate-100 dark:bg-slate-800" />
                <div className="h-16 rounded-2xl bg-slate-100 dark:bg-slate-800" />
              </div>
            </div>
            <div className="rounded-[26px] border border-slate-200 bg-white p-6 dark:border-white/10 dark:bg-[#11182b] xl:col-span-8">
              <div className="h-6 w-44 rounded-lg bg-slate-200 dark:bg-slate-700" />
              <div className="mt-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
                {Array.from({ length: 4 }).map((_, index) => (
                  <div key={index} className="h-28 rounded-2xl bg-slate-100 dark:bg-slate-800" />
                ))}
              </div>
              <div className="mt-5 h-20 rounded-2xl bg-slate-100 dark:bg-slate-800" />
              <div className="mt-7 grid gap-4 lg:grid-cols-2">
                <div className="h-52 rounded-2xl bg-slate-100 dark:bg-slate-800" />
                <div className="h-52 rounded-2xl bg-slate-100 dark:bg-slate-800" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
