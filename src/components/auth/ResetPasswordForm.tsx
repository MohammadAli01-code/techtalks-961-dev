"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { resetPassword } from "@/app/reset-password/actions";

export default function ResetPasswordForm({ email }: { email: string }) {
  const [message, action, pending] = useActionState(resetPassword, "");
  const [visible, setVisible] = useState(false);
  const inputClass = "w-full rounded-lg border border-slate-300 bg-white p-3 text-slate-900 dark:border-slate-600 dark:bg-slate-900 dark:text-white";

  return (
    <section className="mx-auto max-w-md px-4 py-8">
      <h1 className="mb-2 text-center text-2xl font-bold">Choose a new password</h1>
      <p className="mb-6 break-words text-center text-slate-600 dark:text-slate-300">
        Resetting the password for {email}.
      </p>
      <form action={action} className="space-y-4">
        <div>
          <label htmlFor="new-password" className="mb-1 block">New password</label>
          <input id="new-password" name="password" type={visible ? "text" : "password"}
            required minLength={8} autoComplete="new-password" aria-describedby="password-help" className={inputClass} />
          <p id="password-help" className="mt-1 text-sm text-slate-600 dark:text-slate-400">At least 8 characters.</p>
        </div>
        <div>
          <label htmlFor="confirm-new-password" className="mb-1 block">Confirm new password</label>
          <input id="confirm-new-password" name="confirmation" type={visible ? "text" : "password"}
            required minLength={8} autoComplete="new-password" className={inputClass} />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={visible} onChange={event => setVisible(event.target.checked)} />
          Show passwords
        </label>
        {message && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{message}</p>}
        <button type="submit" disabled={pending}
          className="w-full rounded-lg bg-blue-600 p-3 font-semibold text-white disabled:opacity-60">
          {pending ? "Saving…" : "Update password"}
        </button>
      </form>
      <p className="mt-5 text-center"><Link href="/forgot-password" className="text-blue-700 underline dark:text-cyan-300">Request a new reset link</Link></p>
    </section>
  );
}
