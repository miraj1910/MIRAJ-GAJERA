import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Github } from "lucide-react";
import { getProjectBySlug } from "@/lib/projects";

// Slugs come from the same runtime JSON store. Render per request so renamed
// and deleted projects resolve correctly instead of using build-time params.
export const dynamic = "force-dynamic";

export async function generateMetadata({
  params
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);

  if (!project) {
    return {
      title: "Project Not Found"
    };
  }

  return {
    title: project.title,
    description: project.shortDescription,
    openGraph: {
      title: project.title,
      description: project.shortDescription,
      images: project.images[0] ? [project.images[0]] : undefined
    }
  };
}

export default async function ProjectDetailPage({
  params
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);

  if (!project) {
    notFound();
  }

  return (
    <section className="content-rail page-shell">
      <Link
        href="/projects"
        className="focus-ring inline-flex w-fit items-center gap-2 self-start label-mono text-ink-muted transition hover:text-accent"
      >
        <ArrowLeft size={15} aria-hidden="true" />
        Back to projects
      </Link>

      <header className="mt-7 border-b border-line pb-8">
        <p className="label-mono text-accent">Project detail</p>
        <h1 className="mt-4 break-words text-[clamp(2.25rem,5.5vw,4.5rem)] font-semibold leading-[1.02] tracking-[-0.045em] text-ink">
          {project.title}
        </h1>
        <p className="mt-5 max-w-2xl text-[17px] leading-8 text-ink-muted sm:text-lg">
          {project.shortDescription}
        </p>
      </header>

      <div className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <article
          data-spotlight
          className="spotlight-card surface-card self-start overflow-hidden"
        >
          <div className="blueprint-grid relative aspect-[16/10] border-b border-line bg-soft">
            <Image
              src={project.images[0]}
              alt={`${project.title} primary screenshot`}
              fill
              priority
              sizes="(min-width: 1024px) 800px, 100vw"
              className="object-contain"
            />
          </div>
          <div className="p-6 sm:p-9">
            <h2 className="text-xl font-semibold tracking-[-0.02em] text-ink">
              Overview
            </h2>
            <p className="mt-4 max-w-prose whitespace-pre-line text-[17px] leading-8 text-ink-soft">
              {project.fullDescription}
            </p>
          </div>
        </article>

        <div className="space-y-6">
          <div data-spotlight className="spotlight-card surface-card p-6">
            <h2 className="label-mono text-ink-muted">Tech stack</h2>
            {project.techStack.length > 0 ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {project.techStack.map((technology) => (
                  <span
                    key={technology}
                    className="rounded-[2px] border border-accent/25 bg-accent-soft px-2.5 py-1 font-mono text-xs font-medium uppercase tracking-[0.06em] text-accent-strong"
                  >
                    {technology}
                  </span>
                ))}
              </div>
            ) : (
              <p className="mt-4 text-sm leading-6 text-ink-muted">
                No technologies listed yet.
              </p>
            )}
          </div>

          <div data-spotlight className="spotlight-card surface-card p-6">
            <h2 className="label-mono text-ink-muted">Highlights</h2>
            {project.features.length > 0 ? (
              <ul className="mt-4 space-y-3">
                {project.features.map((feature) => (
                  <li
                    key={feature}
                    className="flex gap-3 text-[15px] leading-7 text-ink-soft"
                  >
                    <span
                      aria-hidden="true"
                      className="mt-[11px] size-1.5 shrink-0 rounded-full bg-accent"
                    />
                    <span className="break-words">{feature}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-sm leading-6 text-ink-muted">
                No highlights added yet.
              </p>
            )}
          </div>

          <div data-spotlight className="spotlight-card surface-card p-6">
            <h2 className="label-mono text-ink-muted">Links</h2>
            <div className="mt-4 flex flex-col gap-3">
              {project.liveUrl ? (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-primary h-11 w-full"
                >
                  Live demo
                  <ArrowUpRight size={15} aria-hidden="true" />
                </a>
              ) : null}
              {project.githubUrl ? (
                <a
                  href={project.githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-secondary h-11 w-full"
                >
                  <Github size={15} aria-hidden="true" />
                  GitHub repo
                </a>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      {project.images.length > 1 ? (
        <div className="mt-14">
          <div className="flex items-center gap-4 border-b border-line pb-5">
            <h2 className="text-xl font-semibold tracking-[-0.02em] text-ink">
              Screenshots
            </h2>
            <span className="label-mono text-ink-muted">
              {String(project.images.length - 1).padStart(2, "0")}
            </span>
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {project.images.slice(1).map((image, index) => (
              <div
                key={`${image}-${index}`}
                data-spotlight
                className="spotlight-card relative aspect-video overflow-hidden rounded border border-line bg-soft"
              >
                <Image
                  src={image}
                  alt={`${project.title} screenshot ${index + 2}`}
                  fill
                  sizes="(min-width: 768px) 50vw, 100vw"
                  className="object-contain"
                />
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}
