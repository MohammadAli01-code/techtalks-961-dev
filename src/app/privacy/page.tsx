import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy notice | 961-Dev" };

export default function PrivacyPage() {
  const contact = process.env.NEXT_PUBLIC_PRIVACY_CONTACT_EMAIL;
  return (
    <main className="mx-auto max-w-3xl space-y-7 px-6 py-12">
      <h1 className="text-3xl font-bold">Privacy notice</h1>
      <p className="leading-7 text-slate-700 dark:text-slate-300">
        961-Dev uses account information to help you learn through guided projects and resume your work.
      </p>
      <section className="space-y-2">
        <h2 className="text-xl font-semibold">Information we use</h2>
        <ul className="list-disc space-y-2 pl-6 text-slate-700 dark:text-slate-300">
          <li>Your name, email address, account identifier and account creation date.</li>
          <li>Project enrollments, completed tasks and missions, and assessment results.</li>
          <li>Authentication session cookies and your saved light or dark theme preference.</li>
        </ul>
      </section>
      <section className="space-y-2">
        <h2 className="text-xl font-semibold">How your data is used</h2>
        <p className="leading-7 text-slate-700 dark:text-slate-300">
          Supabase provides authentication and database services. Netlify hosts the application.
          Your account information supports sign-in, progress tracking and assessment grading.
          Access to learner progress is restricted to the associated authenticated account and authorized database administrators.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="text-xl font-semibold">Manage your information</h2>
        <p className="leading-7 text-slate-700 dark:text-slate-300">
          You can edit your display name on the Account page and sign out to end your session.
          To request access to, correction of, or deletion of your account data, contact the 961-Dev team.
          Account information may also remain in database backups until those backups are removed.
        </p>
        {contact ? (
          <p>Contact: <a href={`mailto:${contact}`} className="break-all text-blue-700 underline dark:text-cyan-300">{contact}</a></p>
        ) : (
          <p className="text-slate-700 dark:text-slate-300">Contact the team through the person who introduced you to 961-Dev. Please keep passwords and other private account details out of public messages.</p>
        )}
      </section>
    </main>
  );
}
