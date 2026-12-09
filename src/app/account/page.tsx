
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ProfileCard from "./ProfileCard";
import LearningProgress from "./LearningProgress";

// Available programming paths.
const technologies = [
  {
    name: "React",
    icon: "⚛",
    description: "Build interactive interfaces using reusable components.",
    href: "/projects#react",
  },
  {
    name: "HTML / CSS / JavaScript",
    icon: "</>",
    description: "Build responsive websites using core web technologies.",
    href: "/projects#html-css-js",
  },
  {
    name: "PHP",
    icon: "<?",
    description: "Explore backend programming and server-side development.",
    href: null,
  },
];

export default async function AccountPage({ searchParams }: PageProps<"/account">) {
  const passwordUpdated = (await searchParams).password === "updated";
  const supabase = await createClient();

  // Verify the authenticated user on the server.
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login?next=%2Faccount");
  }

  // Retrieve the authenticated user's profile.
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", user.id)
    .maybeSingle();

  // Use registration metadata as a fallback.
  const metadataName =
    typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name.trim()
      : "";

  const displayName =
    profile?.display_name?.trim() || metadataName || "Developer";

  const email = user.email || "Email unavailable";

  // Format the real account creation date.
  const joinedDate = new Date(user.created_at);

  const memberSince = Number.isNaN(joinedDate.getTime())
    ? "Unavailable"
    : joinedDate.toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
      });

  const firstName = displayName.split(/\s+/)[0];

  return (
    <main className="relative isolate min-h-screen overflow-hidden bg-[#f6f8fd] px-4 py-8 text-slate-900 transition-colors duration-300 dark:bg-[#080d1e] dark:text-white sm:px-6 sm:py-10 lg:px-8 lg:py-12">
      {/* Shared 961-Dev background treatment; purely decorative. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.045] dark:opacity-[0.11]"
        style={{
          backgroundImage:
            "linear-gradient(to right, #64748b 1px, transparent 1px), linear-gradient(to bottom, #64748b 1px, transparent 1px)",
          backgroundSize: "52px 52px",
          maskImage: "linear-gradient(to bottom, black, transparent 82%)",
        }}
      />
      <div aria-hidden="true" className="pointer-events-none absolute -left-40 top-8 h-96 w-96 rounded-full bg-[#0066FF]/[0.07] blur-[110px] dark:bg-blue-500/10" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-40 top-[28rem] h-96 w-96 rounded-full bg-cyan-400/[0.07] blur-[110px] dark:bg-cyan-400/[0.06]" />

      <div className="relative z-10 mx-auto max-w-7xl space-y-7 sm:space-y-8">
        {passwordUpdated && <p role="status" className="rounded-lg border border-emerald-500 p-4 text-sm">Your password was updated. Please log out and sign in with your new password.</p>}
        {/* Overview / welcome section. */}
        <header className="relative overflow-hidden rounded-[26px] border border-slate-200/90 bg-white px-6 py-8 shadow-[0_16px_46px_rgba(22,50,95,0.055)] dark:border-white/10 dark:bg-[#11182b] dark:shadow-[0_18px_50px_rgba(0,0,0,0.19)] sm:px-9 sm:py-10 lg:px-11">
          <div aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0066FF] via-blue-400 to-cyan-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-24 h-72 w-72 rounded-full bg-[#0066FF]/[0.055] blur-[25px] dark:bg-cyan-400/[0.045]" />
          <div className="relative flex items-center justify-between gap-6">
            <div className="min-w-0 flex-1">
              <div className="mb-5 flex flex-wrap items-center gap-3">
                <span className="font-mono text-xs font-semibold tracking-wide text-[#0066FF] dark:text-cyan-300">
                  {"// developer.workspace"}
                </span>
                <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:border-emerald-400/20 dark:bg-emerald-400/[0.09] dark:text-emerald-300">
                  <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Active session
                </span>
              </div>

              <h1 className="break-words text-3xl font-extrabold leading-[1.15] tracking-[-0.035em] sm:text-4xl lg:text-[2.7rem]">
                Welcome back, {" "}
                <span className="text-[#0066FF] dark:text-cyan-300">{firstName}</span>
                <span className="text-[#0066FF] dark:text-cyan-300">.</span>
              </h1>
              <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-600 dark:text-slate-300 sm:text-[15px]">
                Manage your developer profile, explore projects, and continue
                building your programming skills.
              </p>
            </div>

            {/* Decorative developer mark; not an interactive control. */}
            <div aria-hidden="true" className="hidden h-28 w-28 shrink-0 items-center justify-center rounded-[28px] border border-blue-100 bg-gradient-to-br from-blue-50 via-white to-cyan-50 shadow-[0_10px_35px_rgba(0,102,255,0.06)] dark:border-cyan-300/10 dark:from-[#172c52] dark:via-[#12203b] dark:to-[#0d1b36] lg:flex">
              <span className="font-mono text-[33px] font-bold tracking-[-0.1em] text-[#0066FF] dark:text-cyan-300">
                {"</>"}
              </span>
            </div>
          </div>
        </header>

        {/* Profile and saved learner data share the same visual surface system. */}
        <div className="grid min-w-0 items-start gap-6 xl:grid-cols-12 xl:gap-7">
          <div className="min-w-0 xl:col-span-4">
            <ProfileCard
              displayName={displayName}
              email={email}
              memberSince={memberSince}
              profileAvailable={Boolean(profile) && !profileError}
            />
          </div>
          <div className="min-w-0 xl:col-span-8">
            <LearningProgress userId={user.id} />
          </div>
        </div>

        {/* Available programming paths — same content and links as before. */}
        <section aria-labelledby="technology-heading" className="rounded-[26px] border border-slate-200/90 bg-white p-5 shadow-[0_12px_40px_rgba(22,50,95,0.04)] dark:border-white/10 dark:bg-[#11182b] dark:shadow-none sm:p-7 lg:p-8">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div className="min-w-0">
              <p className="font-mono text-xs font-semibold tracking-wide text-[#0066FF] dark:text-cyan-300">
                {"// explore.stack"}
              </p>
              <h2 id="technology-heading" className="mt-2.5 text-xl font-extrabold tracking-tight sm:text-2xl">
                What Will You Build Next?
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                Choose your technology and start your next challenge.
              </p>
            </div>
            <Link
              href="/projects"
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-bold text-[#0066FF] transition hover:border-blue-300 hover:bg-blue-100 dark:border-cyan-400/20 dark:bg-cyan-400/[0.08] dark:text-cyan-300 dark:hover:bg-cyan-400/[0.14]"
            >
              View Project Catalog →
            </Link>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {technologies.map((technology) => {
              const content = (
                <>
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-blue-100 bg-blue-50 font-mono text-lg font-extrabold text-[#0066FF] dark:border-cyan-400/15 dark:bg-cyan-400/[0.08] dark:text-cyan-300">
                      {technology.icon}
                    </span>
                    {technology.href ? (
                      <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-base text-slate-500 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300">
                        ↗
                      </span>
                    ) : (
                      <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 dark:border-amber-500/20 dark:bg-amber-400/10 dark:text-amber-300">
                        Coming Soon
                      </span>
                    )}
                  </div>
                  <h3 className="mt-6 text-base font-extrabold tracking-tight">{technology.name}</h3>
                  <p className="mt-2 flex-1 text-sm leading-6 text-slate-600 dark:text-slate-300">
                    {technology.description}
                  </p>
                  <p className="mt-6 flex items-center gap-2 border-t border-slate-200 pt-4 text-xs font-bold text-[#0066FF] dark:border-white/10 dark:text-cyan-300">
                    {technology.href ? "Explore Projects →" : "Planned for a future release"}
                  </p>
                </>
              );

              const technologyCard = "group flex h-full min-w-0 flex-col rounded-2xl border border-slate-200 bg-[#f9fbff] p-5 transition-all duration-200 dark:border-white/10 dark:bg-[#0c1529]/70 sm:p-6";
              return technology.href ? (
                <Link
                  key={technology.name}
                  href={technology.href}
                  className={`${technologyCard} hover:-translate-y-1 hover:border-[#0066FF]/40 hover:bg-blue-50/60 hover:shadow-[0_14px_32px_rgba(0,102,255,0.08)] dark:hover:border-cyan-400/30 dark:hover:bg-[#10213c]`}
                >
                  {content}
                </Link>
              ) : (
                <div key={technology.name} className={technologyCard}>
                  {content}
                </div>
              );
            })}
          </div>
        </section>

        <div className="border-t border-slate-200 py-4 text-center dark:border-white/10">
          <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
            {"< Learn. Build. Grow. />"}
          </p>
        </div>
      </div>
    </main>
  );
}
