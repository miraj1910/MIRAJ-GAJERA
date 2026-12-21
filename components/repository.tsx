import { FolderOpen } from "lucide-react";
import { ProjectSheet } from "@/components/project-sheet";
import { SectionHeading } from "@/components/section-heading";
import type { Project } from "@/lib/project-types";

export function RepositoryTabs({ projects = [] }: { projects?: Project[] }) {
  return (
    <section id="projects" className="content-rail page-shell">
      <SectionHeading
        as="h1"
        index="01"
        label="Projects"
        title={
          <>
            Selected <span className="text-accent">work.</span>
          </>
        }
        description="A growing collection of web and embedded projects — each one built to be practical, fast, and easy to understand."
      />

      {projects.length > 0 ? (
        <div className="mt-11 space-y-10">
          {projects.map((project, index) => (
            <ProjectSheet
              key={project.id}
              project={project}
              index={index + 1}
              total={projects.length}
              titleHref={`/projects/${project.slug}`}
            />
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
