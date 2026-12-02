
"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { updateProfile } from "./profile-actions";

type ProfileCardProps = {
  displayName: string;
  email: string;
  memberSince: string;
  profileAvailable: boolean;
};

export default function ProfileCard({
  displayName,
  email,
  memberSince,
  profileAvailable,
}: ProfileCardProps) {
  const router = useRouter();

  // Profile editing and feedback states.
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(displayName);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Generate avatar initials from the authenticated user's name.
  const initials = displayName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");

  // Open the edit form.
  function handleEdit() {
    setName(displayName);
    setError("");
    setSuccess("");
    setIsEditing(true);
  }

  // Cancel editing without saving changes.
  function handleCancel() {
    setName(displayName);
    setError("");
    setSuccess("");
    setIsEditing(false);
  }

  // Validate and save profile changes.
  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSaving) return;

    setError("");
    setSuccess("");

    const trimmedName = name.trim();

    if (trimmedName.length < 2) {
      setError("Please enter a name with at least 2 characters.");
      return;
    }

    if (trimmedName.length > 80) {
      setError("Your name cannot exceed 80 characters.");
      return;
    }

    if (trimmedName === displayName) {
      setIsEditing(false);
      return;
    }

    setIsSaving(true);

    try {
      // Save the authenticated user's profile on the server.
      const result = await updateProfile(trimmedName);

      if (!result.success) {
        setError(result.message);
        return;
      }

      setName(trimmedName);
      setSuccess("Your profile has been updated successfully.");
      setIsEditing(false);

      // Refresh the server-rendered profile and welcome heading.
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section className="relative min-w-0 overflow-hidden rounded-[26px] border border-slate-200/90 bg-white shadow-[0_12px_40px_rgba(22,50,95,0.04)] dark:border-white/10 dark:bg-[#11182b] dark:shadow-none">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0066FF] to-cyan-400" />

      {/* Profile heading and existing edit action. */}
      <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-7 sm:px-7">
        <div className="min-w-0">
          <p className="font-mono text-xs font-semibold tracking-wide text-[#0066FF] dark:text-cyan-300">
            {"// user.profile"}
          </p>
          <h2 className="mt-2.5 text-xl font-extrabold tracking-tight">My Profile</h2>
        </div>

        {!isEditing && (
          <button
            type="button"
            onClick={handleEdit}
            disabled={!profileAvailable || isSaving}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-bold text-[#0066FF] transition hover:border-blue-300 hover:bg-blue-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0066FF] disabled:cursor-not-allowed disabled:opacity-50 dark:border-cyan-400/20 dark:bg-cyan-400/[0.08] dark:text-cyan-300 dark:hover:bg-cyan-400/[0.14]"
          >
            <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="m16 3 5 5L9 20H4v-5L16 3Z" />
              <path d="m13 6 5 5" />
            </svg>
            Edit Profile
          </button>
        )}
      </div>

      {/* The same avatar and membership fields with stronger hierarchy. */}
      <div className="mx-5 mt-6 overflow-hidden rounded-[22px] border border-blue-100 bg-gradient-to-br from-[#f0f6ff] via-[#f6faff] to-[#eaf7ff] p-5 dark:border-cyan-400/10 dark:from-[#142952] dark:via-[#11213f] dark:to-[#102a3d] sm:mx-7">
        <div className="flex items-center gap-4">
          <div className="flex h-[68px] w-[68px] shrink-0 items-center justify-center rounded-2xl border border-white/80 bg-gradient-to-br from-[#0066FF] to-[#22b8df] font-mono text-2xl font-extrabold text-white shadow-[0_10px_22px_rgba(0,102,255,0.22)] dark:border-white/15">
            {initials || "D"}
          </div>
          <div className="min-w-0">
            <p className="font-mono text-xs font-semibold text-[#0066FF] dark:text-cyan-300">
              {"<Developer />"}
            </p>
            <p className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
              961-Dev Member
            </p>
          </div>
        </div>
      </div>

      <div className="px-5 pb-7 sm:px-7">
        {!profileAvailable && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-800 dark:border-amber-500/25 dark:bg-amber-400/10 dark:text-amber-200"
          >
            Your saved profile is currently unavailable. Profile editing
            is temporarily disabled.
          </div>
        )}
        {success && (
          <div
            role="status"
            className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm leading-6 text-emerald-800 dark:border-emerald-400/25 dark:bg-emerald-400/10 dark:text-emerald-200"
          >
            ✓ {success}
          </div>
        )}

        <form onSubmit={handleSave} className="mt-6 space-y-3.5">
          {/* Keep all profile values, validation, and server updates intact. */}
          <div className="rounded-2xl border border-slate-200 bg-[#f9fbff] px-4 py-4 dark:border-white/10 dark:bg-white/[0.035]">
            <div className="flex items-start gap-3">
              <span aria-hidden="true" className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-white text-[#0066FF] dark:border-cyan-400/10 dark:bg-[#172440] dark:text-cyan-300">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 21a8 8 0 0 0-16 0" /><circle cx="12" cy="8" r="4" />
                </svg>
              </span>
              <div className="min-w-0 flex-1">
                <label htmlFor="profile-name" className="text-[11px] font-bold uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400">
                  Full Name
                </label>
                {isEditing ? (
                  <input
                    id="profile-name"
                    type="text"
                    value={name}
                    onChange={(event) => {
                      setName(event.target.value);
                      setError("");
                    }}
                    maxLength={80}
                    required
                    autoFocus
                    autoComplete="name"
                    disabled={isSaving}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? "profile-error" : undefined}
                    placeholder="Enter your full name"
                    className="mt-2 block min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none transition focus:border-[#0066FF] focus:ring-2 focus:ring-[#0066FF]/20 disabled:opacity-60 dark:border-white/15 dark:bg-[#080f20] dark:text-white"
                  />
                ) : (
                  <p className="mt-1.5 break-words text-sm font-bold text-slate-900 dark:text-white">
                    {displayName}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-[#f9fbff] px-4 py-4 dark:border-white/10 dark:bg-white/[0.035]">
            <div className="flex items-start gap-3">
              <span aria-hidden="true" className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-white text-[#0066FF] dark:border-cyan-400/10 dark:bg-[#172440] dark:text-cyan-300">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" />
                </svg>
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400">Email Address</p>
                  <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">read-only</span>
                </div>
                <p className="mt-1.5 break-all text-sm font-semibold text-slate-900 dark:text-white">{email}</p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-[#f9fbff] px-4 py-4 dark:border-white/10 dark:bg-white/[0.035]">
            <div className="flex items-start gap-3">
              <span aria-hidden="true" className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-white text-[#0066FF] dark:border-cyan-400/10 dark:bg-[#172440] dark:text-cyan-300">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="4" width="18" height="17" rx="2" /><path d="M7 2v4M17 2v4M3 10h18" />
                </svg>
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400">Member Since</p>
                <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">{memberSince}</p>
              </div>
            </div>
          </div>

          {error && (
            <div id="profile-error" role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-400/20 dark:bg-red-400/10 dark:text-red-300">
              {error}
            </div>
          )}

          {isEditing && (
            <div className="flex flex-col gap-3 pt-3 sm:flex-row">
              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#0066FF] px-4 py-3 text-sm font-bold text-white shadow-[0_7px_20px_rgba(0,102,255,0.17)] transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSaving && (
                  <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                )}
                {isSaving ? "Saving..." : "Save Changes"}
              </button>
              <button
                type="button"
                onClick={handleCancel}
                disabled={isSaving}
                className="min-h-11 flex-1 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-white/15 dark:bg-white/[0.04] dark:text-slate-200 dark:hover:bg-white/[0.08]"
              >
                Cancel
              </button>
            </div>
          )}
        </form>
      </div>
    </section>
  );
}
