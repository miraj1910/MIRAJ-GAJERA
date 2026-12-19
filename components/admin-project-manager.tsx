"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Modal } from "@/components/modal";
import type { Project } from "@/lib/project-types";
import {
  maxProjectImageBytes,
  maxProjectImages,
  projectImageAccept
} from "@/lib/upload-limits";

type FormState = {
  id?: string;
  slug: string;
  title: string;
  shortDescription: string;
  fullDescription: string;
  techStack: string;
  features: string;
  liveUrl: string;
  githubUrl: string;
};

type ProjectFieldConfig = {
  field: keyof FormState;
  label: string;
  placeholder?: string;
  required?: boolean;
  input: typeof AdminInput | typeof AdminTextarea;
};

type ApiResponseBody = {
  error?: unknown;
  errors?: unknown;
};

type StatusMessage = {
  text: string;
  tone: "success" | "error";
};

const emptyForm: FormState = {
  slug: "",
  title: "",
  shortDescription: "",
  fullDescription: "",
  techStack: "",
  features: "",
  liveUrl: "",
  githubUrl: ""
};

const projectFields: ProjectFieldConfig[] = [
  { field: "title", label: "Title", input: AdminInput },
  {
    field: "slug",
    label: "Slug",
    placeholder: "portfolio-website",
    required: false,
    input: AdminInput
  },
  { field: "shortDescription", label: "Short Description", input: AdminTextarea },
  { field: "fullDescription", label: "Full Description", input: AdminTextarea },
  {
    field: "techStack",
    label: "Tech Stack",
    placeholder: "React, Next.js, RTOS",
    input: AdminInput
  },
  {
    field: "features",
    label: "Features",
    placeholder: "One feature per line",
    required: false,
    input: AdminTextarea
  },
  {
    field: "liveUrl",
    label: "Live URL",
    placeholder: "https://example.com",
    input: AdminInput
  },
  {
    field: "githubUrl",
    label: "GitHub URL",
    placeholder: "https://github.com/...",
    required: false,
    input: AdminInput
  }
];

async function readApiResponse(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text.trim()) return null;

  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

function getApiErrorMessage(
  body: unknown,
  fallback: string,
  status?: number
) {
  if (body && typeof body === "object") {
    const responseBody = body as ApiResponseBody;

    if (typeof responseBody.error === "string" && responseBody.error.trim()) {
      return responseBody.error;
    }

    if (
      responseBody.errors &&
      typeof responseBody.errors === "object" &&
      !Array.isArray(responseBody.errors)
    ) {
      const messages = Object.values(responseBody.errors).filter(
        (value): value is string => typeof value === "string" && Boolean(value.trim())
      );

      if (messages.length) return messages.join(" ");
    }
  }

  return status ? `${fallback} (HTTP ${status}).` : fallback;
}

function isProjectResponse(value: unknown): value is Project {
  return value !== null && typeof value === "object" && "id" in value;
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function AdminProjectManager({
  initialProjects
}: {
  initialProjects: Project[];
}) {
  const router = useRouter();
  const [projects, setProjects] = useState(initialProjects);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [images, setImages] = useState<File[]>([]);
  const [status, setStatus] = useState<StatusMessage | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const deleteCancelRef = useRef<HTMLButtonElement>(null);
  const isEditing = Boolean(form.id);

  const activeProject = useMemo(
    () => projects.find((project) => project.id === form.id),
    [projects, form.id]
  );

  function updateField(field: keyof FormState, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function scrollFormIntoView() {
    requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({
        behavior: prefersReducedMotion() ? "auto" : "smooth",
        block: "start"
      });
    });
  }

  function scrollPageToTop() {
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion() ? "auto" : "smooth"
    });
  }

  function editProject(project: Project) {
    setForm({
      id: project.id,
      slug: project.slug,
      title: project.title,
      shortDescription: project.shortDescription,
      fullDescription: project.fullDescription,
      techStack: project.techStack.join(", "),
      features: project.features.join("\n"),
      liveUrl: project.liveUrl,
      githubUrl: project.githubUrl || ""
    });
    setImages([]);
    setStatus(null);
    scrollFormIntoView();
  }

  function resetForm() {
    setForm(emptyForm);
    setImages([]);
    setStatus(null);
  }

  async function saveProject(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;

    setIsSaving(true);
    setStatus(null);

    const formData = new FormData();
    formData.set("slug", form.slug);
    formData.set("title", form.title);
    formData.set("shortDescription", form.shortDescription);
    formData.set("fullDescription", form.fullDescription);
    formData.set("techStack", form.techStack);
    formData.set("features", form.features);
    formData.set("liveUrl", form.liveUrl);
    formData.set("githubUrl", form.githubUrl);
    images.forEach((image) => formData.append("images", image));

    try {
      const response = await fetch(
        isEditing ? `/api/projects/${form.id}` : "/api/projects",
        {
          method: isEditing ? "PUT" : "POST",
          body: formData
        }
      );
      const body = await readApiResponse(response);

      if (!response.ok) {
        setStatus({
          text: getApiErrorMessage(
            body,
            "Could not save the project.",
            response.status
          ),
          tone: "error"
        });
        return;
      }

      if (!isProjectResponse(body)) {
        setStatus({
          text: "Unexpected response while saving. Please try again.",
          tone: "error"
        });
        return;
      }

      const saved = body;
      setProjects((current) =>
        isEditing
          ? current.map((project) => (project.id === saved.id ? saved : project))
          : [saved, ...current]
      );
      resetForm();
      setStatus({ text: "Project saved.", tone: "success" });
      router.refresh();
    } catch {
      setStatus({
        text: "Could not reach the server. Please try again.",
        tone: "error"
      });
    } finally {
      setIsSaving(false);
    }
  }

  async function removeProject() {
    if (!deleteTarget || isDeleting) return;

    const projectId = deleteTarget.id;
    setIsDeleting(true);
    setStatus(null);

    try {
      const response = await fetch(`/api/projects/${projectId}`, {
        method: "DELETE"
      });
      const body = await readApiResponse(response);

      if (!response.ok) {
        setStatus({
          text: getApiErrorMessage(
            body,
            "Could not delete the project.",
            response.status
          ),
          tone: "error"
        });
        setDeleteTarget(null);
        scrollPageToTop();
        return;
      }

      setProjects((current) =>
        current.filter((project) => project.id !== projectId)
      );
      if (form.id === projectId) resetForm();
      setDeleteTarget(null);
      setStatus({ text: "Project deleted.", tone: "success" });
      router.refresh();
    } catch {
      setStatus({
        text: "Could not reach the server. Please try again.",
        tone: "error"
      });
      setDeleteTarget(null);
      scrollPageToTop();
    } finally {
      setIsDeleting(false);
    }
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <section className="content-rail page-shell">
      <div className="flex flex-col gap-5 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="label-mono text-accent">Admin</span>
          <h1 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-ink sm:text-3xl">
            Project admin
          </h1>
          <p className="mt-2 text-sm leading-6 text-ink-muted">
            Add, edit, and remove project records.
          </p>
        </div>
        <button
          className="btn-secondary h-11 self-start sm:self-auto"
          type="button"
          onClick={logout}
          disabled={isSaving || isDeleting}
        >
          Log out
        </button>
      </div>

      <div aria-live="polite" aria-atomic="true">
        {status ? (
          <p
            className={`mt-6 flex items-start gap-2.5 rounded-[3px] border px-4 py-3 font-mono text-xs leading-5 ${
              status.tone === "error"
                ? "border-danger/25 bg-danger-soft text-danger"
                : "border-accent/25 bg-accent-soft text-accent-strong"
            }`}
            role={status.tone === "error" ? "alert" : "status"}
          >
            {status.tone === "error" ? (
              <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            )}
            <span className="break-words">{status.text}</span>
          </p>
        ) : null}
      </div>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[430px_minmax(0,1fr)]">
        <form
          ref={formRef}
          className="surface-card h-fit scroll-mt-[calc(var(--header-h)+24px)] p-5 sm:p-6"
          onSubmit={saveProject}
        >
          <h2 className="text-lg font-semibold tracking-[-0.02em] text-ink">
            {isEditing ? "Edit project" : "Add project"}
          </h2>
          {isEditing ? (
            <p className="mt-1.5 truncate text-sm text-ink-muted">
              Editing &ldquo;{activeProject?.title ?? form.title}&rdquo;
            </p>
          ) : null}

          <div className="mt-5 grid gap-4">
            {projectFields.map(({ field, input: Field, ...fieldProps }) => (
              <Field
                key={field}
                {...fieldProps}
                value={form[field] || ""}
                onChange={(value) => updateField(field, value)}
              />
            ))}

            <label className="block">
              <span className="label-mono text-ink-muted">
                Project Images
                <span className="ml-1.5 font-sans text-[11px] font-normal normal-case tracking-normal text-ink-muted/75">
                  (optional)
                </span>
              </span>
              <input
                className="mt-2 block w-full cursor-pointer rounded-[3px] border border-line-strong/60 bg-surface text-sm text-ink-muted file:mr-3 file:cursor-pointer file:border-0 file:border-r file:border-solid file:border-line file:bg-soft file:px-4 file:py-3 file:font-mono file:text-xs file:font-semibold file:uppercase file:tracking-[0.06em] file:text-ink hover:border-accent/60"
                type="file"
                accept={projectImageAccept}
                multiple
                onChange={(event) =>
                  setImages(Array.from(event.target.files || []))
                }
              />
              <span className="mt-2 block text-xs leading-5 text-ink-muted">
                JPG, PNG or WebP · up to {maxProjectImages} images ·{" "}
                {maxProjectImageBytes / (1024 * 1024)} MB each
              </span>
            </label>

            {activeProject ? (
              <div className="relative aspect-video overflow-hidden rounded-[3px] border border-line bg-soft">
                <Image
                  src={activeProject.images[0]}
                  alt={`${activeProject.title} current thumbnail`}
                  fill
                  className="object-contain"
                  sizes="390px"
                />
              </div>
            ) : null}
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              className="btn-primary h-11 disabled:cursor-not-allowed disabled:opacity-60"
              type="submit"
              disabled={isSaving}
            >
              {isSaving ? "Saving..." : "Save project"}
            </button>
            {isEditing ? (
              <button
                className="btn-secondary h-11"
                type="button"
                onClick={resetForm}
                disabled={isSaving}
              >
                Cancel
              </button>
            ) : null}
          </div>
        </form>

        <div className="rounded border border-line bg-soft/50 p-4 sm:p-5">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 px-1">
            <h2 className="text-lg font-semibold tracking-[-0.02em] text-ink">
              Projects
            </h2>
            <span className="label-mono text-ink-muted">
              {String(projects.length).padStart(2, "0")} total
            </span>
          </div>

          {projects.length ? (
            <div className="grid gap-4 md:grid-cols-2">
              {projects.map((project) => (
                <article
                  key={project.id}
                  data-spotlight
                  className="spotlight-card surface-card flex flex-col overflow-hidden"
                >
                  <div className="relative aspect-[16/10] border-b border-line bg-soft">
                    <Image
                      src={project.images[0]}
                      alt={`${project.title} thumbnail`}
                      fill
                      className="object-cover"
                      sizes="(min-width: 1024px) 330px, (min-width: 768px) 45vw, 100vw"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    <h3 className="break-words text-base font-semibold tracking-[-0.01em] text-ink">
                      {project.title}
                    </h3>
                    <p className="mt-2 break-words text-sm leading-6 text-ink-muted">
                      {project.shortDescription}
                    </p>
                    <div className="mt-5 flex flex-wrap gap-2 pt-1">
                      <button
                        className="btn-primary h-11 px-4 text-[11px] disabled:cursor-not-allowed disabled:opacity-60"
                        type="button"
                        onClick={() => editProject(project)}
                        disabled={isSaving || isDeleting}
                      >
                        Edit
                      </button>
                      <button
                        className="btn-secondary h-11 px-4 text-[11px] disabled:cursor-not-allowed disabled:opacity-60"
                        type="button"
                        onClick={() => setDeleteTarget(project)}
                        disabled={isDeleting}
                      >
                        {isDeleting && deleteTarget?.id === project.id
                          ? "Deleting..."
                          : "Delete"}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="flex min-h-[280px] flex-col items-center justify-center gap-2 rounded border border-dashed border-line-strong/50 bg-surface/60 px-5 py-8 text-center">
              <p className="text-sm font-medium text-ink">No projects yet.</p>
              <p className="text-sm text-ink-muted">
                Use the form to add your first project.
              </p>
            </div>
          )}
        </div>
      </div>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!isDeleting) setDeleteTarget(null);
        }}
        role="alertdialog"
        labelledBy="delete-project-title"
        describedBy="delete-project-description"
        initialFocusRef={deleteCancelRef}
        closeOnBackdrop={!isDeleting}
        panelClassName="w-full max-w-lg rounded-md border border-line bg-surface p-6 shadow-panel sm:p-8"
      >
        {deleteTarget ? (
          <>
            <span className="label-mono text-danger">Confirm deletion</span>
            <h2
              id="delete-project-title"
              className="mt-3 break-words text-xl font-semibold tracking-[-0.02em] text-ink sm:text-2xl"
            >
              Delete &ldquo;{deleteTarget.title}&rdquo;?
            </h2>
            <p
              id="delete-project-description"
              className="mt-3 text-sm leading-6 text-ink-muted"
            >
              This removes the project record and any unused uploaded images.
              This action cannot be undone from the admin panel.
            </p>
            <div className="mt-7 flex flex-wrap justify-end gap-3">
              <button
                ref={deleteCancelRef}
                className="btn-secondary h-11"
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={isDeleting}
              >
                Cancel
              </button>
              <button
                className="btn-danger h-11 disabled:cursor-not-allowed disabled:opacity-60"
                type="button"
                onClick={removeProject}
                disabled={isDeleting}
              >
                {isDeleting ? "Deleting..." : "Delete project"}
              </button>
            </div>
          </>
        ) : null}
      </Modal>
    </section>
  );
}

function OptionalHint() {
  return (
    <span className="ml-1.5 font-sans text-[11px] font-normal normal-case tracking-normal text-ink-muted/75">
      (optional)
    </span>
  );
}

function AdminInput({
  label,
  value,
  onChange,
  placeholder,
  required = true
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="label-mono text-ink-muted">
        {label}
        {!required ? <OptionalHint /> : null}
      </span>
      <input
        className="field mt-2 h-11"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        required={required}
      />
    </label>
  );
}

function AdminTextarea({
  label,
  value,
  onChange,
  placeholder,
  required = true
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="label-mono text-ink-muted">
        {label}
        {!required ? <OptionalHint /> : null}
      </span>
      <textarea
        className="field mt-2 min-h-28 resize-y"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        required={required}
      />
    </label>
  );
}
