import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function NotFound() {
  return (
    <section className="content-rail page-shell">
      <div className="mx-auto max-w-2xl rounded border border-line bg-surface p-7 shadow-panel sm:p-10">
        <p className="label-mono text-accent">Error 404</p>
        <h1 className="mt-4 text-3xl font-semibold tracking-[-0.035em] text-ink sm:text-4xl">
          Page not found.
        </h1>
        <p className="mt-4 text-base leading-7 text-ink-muted">
          The page you&apos;re looking for doesn&apos;t exist or has been moved.
        </p>
        <Link href="/" className="btn-primary mt-8 h-11">
          Back to home
          <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
