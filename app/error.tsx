"use client";

import Link from "next/link";
import { useEffect } from "react";
import { RotateCcw } from "lucide-react";
import { PageDecor } from "@/components/page-decor";

export default function Error({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="page-section page-shell">
      <PageDecor />
      <div className="page-frame">
        <div className="mx-auto max-w-xl rounded-[18px] border border-line bg-surface/95 p-7 shadow-panel sm:p-10">
          <p className="inline-flex items-center gap-2.5 label-mono text-danger">
            <span
              className="size-2 rounded-full bg-danger"
              aria-hidden="true"
            />
            Something went wrong
          </p>
          <h1 className="mt-4 text-3xl font-semibold tracking-[-0.035em] text-ink sm:text-4xl">
            Unable to load this page.
          </h1>
          <p className="mt-4 text-base leading-7 text-ink-muted">
            An unexpected error occurred. Try again, or head back to the home
            page.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <button type="button" onClick={reset} className="btn-primary h-11">
              <RotateCcw size={15} aria-hidden="true" />
              Try again
            </button>
            <Link href="/" className="btn-secondary h-11">
              Back to home
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
