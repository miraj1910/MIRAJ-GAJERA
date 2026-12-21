import { FolderOpen } from "lucide-react";
import { PageDecor } from "@/components/page-decor";
import { ProjectSheet } from "@/components/project-sheet";
import { SectionHeading } from "@/components/section-heading";
import type { Project } from "@/lib/project-types";

export function RepositoryTabs({ projects = [] }: { projects?: Project[] }) {
  return (
    <section id="projects" className="page-section page-shell">
      <PageDecor />

      <div className="page-frame">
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
          <div className="mt-10 space-y-8">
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
          <div className="mt-10 flex min-h-[260px] flex-col items-center justify-center rounded-[18px] border border-line bg-surface/90 px-6 py-14 text-center shadow-panel">
            <span className="grid size-12 place-items-center rounded-full bg-accent-soft text-accent">
              <FolderOpen size={20} aria-hidden="true" />
            </span>
            <h2 className="mt-5 text-xl font-semibold tracking-[-0.02em] text-ink">
              No projects yet
            </h2>
            <p className="mt-2 max-w-sm text-sm leading-6 text-ink-muted">
              New work is on the way. Check back soon.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
