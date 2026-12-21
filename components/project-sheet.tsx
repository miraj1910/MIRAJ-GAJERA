/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import type { Project } from "@/lib/project-types";

const MONTHS = [
  "jan",
  "feb",
  "mar",
  "apr",
  "may",
  "jun",
  "jul",
  "aug",
  "sep",
  "oct",
  "nov",
  "dec"
];

function formatMonth(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return `${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

type ProjectSheetProps = {
  project: Project;
  /** 1-based position in the project set. */
  index: number;
  total: number;
  /** "index" keeps notes short; "detail" uses the full description + highlights. */
  variant?: "index" | "detail";
  /** Makes the title and preview plates link to the project detail page. */
  titleHref?: string;
  headingLevel?: "h1" | "h2";
};

export function ProjectSheet({
  project,
  index,
  total,
  variant = "index",
  titleHref,
  headingLevel: Heading = "h2"
}: ProjectSheetProps) {
  const images = (
    project.images.length > 0
      ? project.images
      : ["/uploads/projects/placeholder.svg"]
  ).slice(0, 3);
  const parts = project.techStack.filter(Boolean);
  const refs = [
    project.liveUrl ? { label: "site", href: project.liveUrl } : null,
    project.githubUrl ? { label: "repo", href: project.githubUrl } : null
  ].filter((ref): ref is { label: string; href: string } => Boolean(ref));

  const ongoing = refs.length > 0;
  const dateLabel = `${formatMonth(project.createdAt) || "—"}${
    ongoing ? "-present" : ""
  }`;
  const statusLabel = ongoing ? "still going" : "done";
  const notes =
    variant === "detail"
      ? project.fullDescription || project.shortDescription
      : project.shortDescription || project.fullDescription;
  const title = titleHref ? (
    <Link href={titleHref}>{project.title}</Link>
  ) : (
    project.title
  );

  return (
    <article
      className="project-sheet"
      aria-labelledby={`project-sheet-title-${project.slug}`}
    >
      <div className="project-sheet__frame">
        <div
          className="project-sheet__rail project-sheet__rail--top"
          aria-hidden="true"
        >
          {[1, 2, 3, 4, 5, 6].map((number) => (
            <span key={number}>{number}</span>
          ))}
        </div>
        <div
          className="project-sheet__rail project-sheet__rail--left"
          aria-hidden="true"
        >
          {["a", "b", "c", "d"].map((letter) => (
            <span key={letter}>{letter}</span>
          ))}
        </div>

        <div className="project-sheet__inner">
          <div className="project-sheet__stage">
            <div className="project-sheet__strip">
              {images.map((src, imageIndex) => (
                <figure
                  key={`${src}-${imageIndex}`}
                  className="project-sheet__media"
                >
                  {titleHref ? (
                    <Link
                      href={titleHref}
                      className="focus-ring block h-full w-full"
                      aria-label={`Open ${project.title} project details`}
                    >
                      <img
                        src={src}
                        alt={`${project.title} preview ${imageIndex + 1}`}
                        loading={imageIndex === 0 ? "eager" : "lazy"}
                        decoding="async"
                      />
                    </Link>
                  ) : (
                    <img
                      src={src}
                      alt={`${project.title} preview ${imageIndex + 1}`}
                      loading={imageIndex === 0 ? "eager" : "lazy"}
                      decoding="async"
                    />
                  )}
                </figure>
              ))}
            </div>
          </div>

          <aside className="project-sheet__panel">
            <table className="project-sheet__parts">
              <caption className="sr-only">
                Parts and technologies for {project.title}
              </caption>
              <thead>
                <tr>
                  <th scope="col">item</th>
                  <th scope="col">part</th>
                </tr>
              </thead>
              <tbody>
                {(parts.length > 0 ? parts : ["—"]).map((part, partIndex) => (
                  <tr key={`${part}-${partIndex}`}>
                    <td>{partIndex + 1}</td>
                    <td>{part}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <section className="project-sheet__notes">
              <p className="project-sheet__label">notes</p>
              <p className="project-sheet__notes-body">{notes}</p>
              {variant === "detail" && project.features.length > 0 ? (
                <ul className="project-sheet__highlights">
                  {project.features.map((feature) => (
                    <li key={feature}>{feature}</li>
                  ))}
                </ul>
              ) : null}
            </section>

            <div className="project-sheet__titleblock">
              <div className="project-sheet__title-cell">
                <p className="project-sheet__label">title</p>
                <Heading
                  id={`project-sheet-title-${project.slug}`}
                  className="project-sheet__title"
                >
                  {title}
                </Heading>
              </div>

              <dl className="project-sheet__meta">
                <div className="project-sheet__cell">
                  <dt className="project-sheet__label">date</dt>
                  <dd>{dateLabel}</dd>
                </div>
                <div className="project-sheet__cell">
                  <dt className="project-sheet__label">status</dt>
                  <dd>{statusLabel}</dd>
                </div>
                <div className="project-sheet__cell">
                  <dt className="project-sheet__label">sheet</dt>
                  <dd>
                    {pad(index)} of {pad(total)}
                  </dd>
                </div>
                <div className="project-sheet__cell">
                  <dt className="project-sheet__label">ref</dt>
                  <dd>
                    {refs.length > 0 ? (
                      <span className="project-sheet__ref">
                        {refs.map((ref) => (
                          <a
                            key={ref.label}
                            href={ref.href}
                            target="_blank"
                            rel="noreferrer"
                          >
                            {ref.label} <span aria-hidden="true">↗</span>
                          </a>
                        ))}
                      </span>
                    ) : (
                      <span className="project-sheet__ref-empty">—</span>
                    )}
                  </dd>
                </div>
              </dl>
            </div>
          </aside>
        </div>
      </div>
    </article>
  );
}
