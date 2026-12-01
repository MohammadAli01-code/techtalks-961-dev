"use client";

import { useEffect, useRef, type KeyboardEvent } from "react";

type Props = {
  isSubmitting: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: () => void;
};

/** Accessible, keyboard-managed confirmation used by all final assessments. */
export default function ConfirmAssessmentDialog({
  isSubmitting,
  error,
  onCancel,
  onConfirm,
}: Props) {
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previouslyFocused = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.querySelector<HTMLButtonElement>("button:not([disabled])")?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, []);

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape" && !isSubmitting) {
      event.preventDefault();
      onCancel();
      return;
    }
    if (event.key !== "Tab") return;
    const buttons = Array.from(dialogRef.current?.querySelectorAll<HTMLButtonElement>("button:not([disabled])") ?? []);
    if (!buttons.length) return;
    const first = buttons[0];
    const last = buttons[buttons.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/75 p-4 backdrop-blur-sm" role="presentation">
      <div
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="assessment-confirm-title"
        aria-describedby="assessment-confirm-description"
        onKeyDown={handleKeyDown}
        className="w-full max-w-md rounded-3xl border border-blue-200 bg-white p-5 shadow-2xl dark:border-cyan-400/30 dark:bg-[#121d35] sm:p-7"
      >
        <p className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-blue-600 dark:text-cyan-300">Confirm your submission</p>
        <h2 id="assessment-confirm-title" className="mt-3 text-xl font-extrabold sm:text-2xl">Submit all three answers?</h2>
        <p id="assessment-confirm-description" className="mt-4 text-sm leading-7 text-slate-600 dark:text-slate-300">
          Your first assessment result will be saved and cannot be replaced. Please review your selections before continuing.
        </p>
        {error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm font-medium text-rose-700 dark:bg-rose-400/10 dark:text-rose-200">{error}</p>}
        <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button type="button" disabled={isSubmitting} onClick={onCancel} className="min-h-12 rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800">Review answers</button>
          <button type="button" disabled={isSubmitting} onClick={onConfirm} className="min-h-12 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-50 dark:bg-cyan-400 dark:text-slate-950 dark:hover:bg-cyan-300">{isSubmitting ? "Saving…" : "Confirm & Submit"}</button>
        </div>
      </div>
    </div>
  );
}
