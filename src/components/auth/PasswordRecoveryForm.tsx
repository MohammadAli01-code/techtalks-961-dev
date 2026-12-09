"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function PasswordRecoveryForm() {
  const expired = useSearchParams().get("error") === "recovery_failed";
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setMessage("");
    setFailed(false);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: new URL("/auth/confirm", window.location.origin).href,
      });
      // Keep the response identical for registered and unregistered addresses.
      if (error && error.code !== "user_not_found") throw error;
      setMessage("If an account exists for this email, a reset link will arrive shortly. Check your spam folder too.");
    } catch {
      setFailed(true);
      setMessage("Unable to request a reset right now. Please wait a moment and try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="mx-auto w-full max-w-md px-4 py-8">
      <h1 className="mb-2 text-center text-2xl font-bold">Reset your password</h1>
      <p className="mb-6 text-center text-slate-600 dark:text-slate-300">
        Enter the email address associated with your account.
      </p>
      {expired && (
        <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          This reset link is invalid or expired. Request a new one below.
        </p>
      )}
      <form onSubmit={submit} className="space-y-4">
        <label htmlFor="recovery-email" className="block">Email Address</label>
        <input id="recovery-email" type="email" autoComplete="email" required
          value={email} onChange={event => setEmail(event.target.value)}
          className="w-full rounded-lg border border-slate-300 bg-white p-3 text-slate-900 dark:border-slate-600 dark:bg-slate-900 dark:text-white" />
        <button type="submit" disabled={pending}
          className="w-full rounded-lg bg-blue-600 p-3 font-semibold text-white disabled:opacity-60">
          {pending ? "Sending…" : "Send reset link"}
        </button>
      </form>
      {message && <p role={failed ? "alert" : "status"} className="mt-4 rounded-lg border border-border p-3 text-sm">{message}</p>}
      <p className="mt-5 text-center"><Link href="/login" className="text-blue-700 underline dark:text-cyan-300">Back to login</Link></p>
    </section>
  );
}
