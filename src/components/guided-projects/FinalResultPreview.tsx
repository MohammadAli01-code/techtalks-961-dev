"use client";

import Image from "next/image";
import { useId, useRef, useState } from "react";

export type FinalResultImage = {
  src: string;
  alt: string;
  caption: string;
};

type Props = {
  projectName: string;
  images: readonly FinalResultImage[];
};

/**
 * A real, keyboard-accessible preview for the "View Final Result" action.
 * A native modal dialog handles Escape, focus trapping, and returning focus
 * to the opener. The surrounding server component stays server-rendered.
 */
export default function FinalResultPreview({ projectName, images }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const headingId = useId();
  const [activeIndex, setActiveIndex] = useState(0);
  const image = images[activeIndex];

  if (!image) return null;

  const open = () => {
    setActiveIndex(0);
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  };

  const navigate = (direction: -1 | 1) => {
    setActiveIndex((current) => (current + direction + images.length) % images.length);
  };

  return (
    <>
      <button
        type="button"
        onClick={open}
        aria-haspopup="dialog"
        className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-bold text-slate-700 transition-colors hover:border-blue-400 hover:text-blue-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 dark:border-slate-700 dark:bg-[#151d34] dark:text-slate-200 dark:hover:border-cyan-400 dark:focus-visible:outline-cyan-300"
      >
        View Final Result
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={headingId}
        onClose={() => setActiveIndex(0)}
        className="fixed inset-0 m-auto max-h-[92dvh] w-[min(95vw,1080px)] max-w-none overflow-y-auto rounded-3xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/80 backdrop:backdrop-blur-sm dark:border-slate-700 dark:bg-[#0d152a] dark:text-white"
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-200 bg-white px-5 py-4 dark:border-slate-700 dark:bg-[#0d152a] sm:px-7">
          <div>
            <h2 id={headingId} className="text-lg font-extrabold sm:text-xl">
              {projectName} — Final Result
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Screenshot preview of the completed project
            </p>
          </div>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close final result preview"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-xl font-bold text-slate-700 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500 dark:border-slate-700 dark:bg-[#151d34] dark:text-white dark:hover:bg-slate-800 dark:focus-visible:outline-cyan-300"
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>

        <div className="px-4 pb-6 pt-5 sm:px-7">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-950">
            <Image
              src={image.src}
              alt={image.alt}
              width={1600}
              height={1000}
              sizes="(max-width: 1100px) 95vw, 1080px"
              className="max-h-[65dvh] h-auto w-full object-contain"
            />
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300" aria-live="polite">
              {image.caption}
              {images.length > 1 && (
                <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">
                  ({activeIndex + 1} of {images.length})
                </span>
              )}
            </p>
            {images.length > 1 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigate(-1)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500 dark:border-slate-600 dark:hover:bg-slate-800 dark:focus-visible:outline-cyan-300"
                  aria-label="Previous screenshot"
                >
                  ← Previous
                </button>
                <button
                  type="button"
                  onClick={() => navigate(1)}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500 dark:bg-cyan-400 dark:text-slate-950 dark:hover:bg-cyan-300"
                  aria-label="Next screenshot"
                >
                  Next →
                </button>
              </div>
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}
