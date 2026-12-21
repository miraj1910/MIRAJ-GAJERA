import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageDecor } from "@/components/page-decor";
import { ProjectSheet } from "@/components/project-sheet";
import { getProjectBySlug, getProjects } from "@/lib/projects";

// Slugs come from the same runtime JSON store. Render per request so renamed
// projects resolve correctly instead of using build-time params.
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
  const projects = await getProjects();
  const projectIndex = projects.findIndex((item) => item.slug === slug);

  if (projectIndex === -1) {
    notFound();
  }

  const project = projects[projectIndex];
  const extraImages = project.images.slice(3);

  return (
    <section className="page-section page-shell">
      <PageDecor />

      <div className="page-frame">
        <Link
          href="/projects"
          className="focus-ring inline-flex w-fit items-center gap-2 rounded-full border border-line bg-surface/90 px-4 py-2.5 label-mono text-[11px] text-ink-muted shadow-[0_10px_22px_-18px_rgba(17,24,19,0.45)] transition hover:border-accent/50 hover:text-accent"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          Back to projects
        </Link>

        <div className="mt-6">
          <ProjectSheet
            project={project}
            index={projectIndex + 1}
            total={projects.length}
            variant="detail"
            headingLevel="h1"
          />
        </div>

        {extraImages.length > 0 ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {extraImages.map((image, index) => (
              <figure
                key={`${image}-${index}`}
                className="relative aspect-[4/3] overflow-hidden rounded-[14px] border border-line bg-soft shadow-[0_18px_34px_-26px_rgba(17,24,19,0.4)]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={image}
                  alt={`${project.title} screenshot ${index + 4}`}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover grayscale transition duration-500 hover:grayscale-0"
                />
              </figure>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
