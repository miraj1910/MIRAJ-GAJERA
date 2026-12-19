import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, FolderOpen } from "lucide-react";
import { SectionHeading } from "@/components/section-heading";
import type { Project } from "@/lib/project-types";

export function RepositoryTabs({ projects = [] }: { projects?: Project[] }) {
  return (
    <section id="projects" className="content-rail page-shell">
      <SectionHeading
        as="h1"
        index="02"
        label="Projects"
        title={
          <>
            Selected <span className="text-accent">work.</span>
          </>
        }
        description="A growing collection of web and embedded projects — each one built to be practical, fast, and easy to understand."
      />

      {projects.length > 0 ? (
        <div className="project-grid mt-11">
          {projects.map((project, index) => (
            <article
              key={project.id}
              data-spotlight
              className="spotlight-card group overflow-hidden rounded border border-line bg-surface transition duration-300 hover:-translate-y-1 hover:border-accent/45 hover:shadow-lift"
            >
              <Link
                href={`/projects/${project.slug}`}
                className="focus-ring flex h-full flex-col rounded"
              >
                <div className="relative aspect-[16/10] overflow-hidden border-b border-line bg-soft">
                  <Image
                    src={project.images[0]}
                    alt={`${project.title} project preview`}
                    fill
                    priority={index === 0}
                    sizes="(min-width: 1280px) 420px, (min-width: 768px) 45vw, 100vw"
                    className="object-cover transition duration-500 group-hover:scale-[1.03]"
                  />
                  <span className="absolute left-4 top-4 rounded-[2px] border border-line bg-surface/90 px-2 py-1 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-ink-soft backdrop-blur-sm">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-6">
                  <div className="flex items-start justify-between gap-4">
                    <h2 className="break-words text-[1.3rem] font-semibold leading-snug tracking-[-0.02em] text-ink">
                      {project.title}
                    </h2>
                    <span
                      aria-hidden="true"
                      className="grid size-9 shrink-0 place-items-center rounded-full border border-line text-ink-muted transition duration-300 group-hover:border-accent group-hover:bg-accent group-hover:text-white"
                    >
                      <ArrowUpRight size={16} />
                    </span>
                  </div>

                  <p className="mt-3 break-words text-[15px] leading-7 text-ink-muted">
                    {project.shortDescription}
                  </p>

                  {project.techStack.length > 0 ? (
                    <div className="mt-5 flex flex-wrap gap-2">
                      {project.techStack.slice(0, 3).map((technology) => (
                        <span
                          key={technology}
                          className="rounded-[2px] border border-line bg-soft px-2 py-1 font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-ink-soft"
                        >
                          {technology}
                        </span>
                      ))}
                    </div>
                  ) : null}

                  <div className="mt-auto flex items-center gap-2 pt-6 font-mono text-xs font-medium uppercase tracking-[0.1em] text-accent">
                    View project
                    <span
                      aria-hidden="true"
                      className="h-px w-6 bg-accent/50 transition-all duration-300 group-hover:w-9"
                    />
                  </div>
                </div>
              </Link>
            </article>
          ))}
        </div>
      ) : (
        <div className="mt-11 flex min-h-[240px] flex-col items-center justify-center rounded border border-dashed border-line-strong/50 bg-surface/60 px-6 py-12 text-center">
          <span className="grid size-11 place-items-center rounded-full border border-line bg-surface text-ink-muted">
            <FolderOpen size={18} aria-hidden="true" />
          </span>
          <h2 className="mt-5 text-xl font-semibold tracking-[-0.02em] text-ink">
            No projects yet
          </h2>
          <p className="mt-2 max-w-sm text-sm leading-6 text-ink-muted">
            New work is on the way. Check back soon.
          </p>
        </div>
      )}
    </section>
  );
}
