"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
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

export function AdminProjectManager({
  initialProjects
}: {
  initialProjects: Project[];
}) {
  const router = useRouter();
  const [projects, setProjects] = useState(initialProjects);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [images, setImages] = useState<File[]>([]);
  const [message, setMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const isEditing = Boolean(form.id);

  const activeProject = useMemo(
    () => projects.find((project) => project.id === form.id),
    [projects, form.id]
  );

  function updateField(field: keyof FormState, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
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
    setMessage("");
  }

  function resetForm() {
    setForm(emptyForm);
    setImages([]);
    setMessage("");
  }

  async function saveProject(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;

    setIsSaving(true);
    setMessage("");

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
        setMessage(getApiErrorMessage(body, "SAVE_FAILED", response.status));
        return;
      }

      if (!isProjectResponse(body)) {
        setMessage("SAVE_FAILED_INVALID_RESPONSE");
        return;
      }

      const saved = body;
      setProjects((current) =>
        isEditing
          ? current.map((project) => (project.id === saved.id ? saved : project))
          : [saved, ...current]
      );
      resetForm();
      setMessage("PROJECT_RECORD_SAVED");
      router.refresh();
    } catch {
      setMessage("SAVE_FAILED_NETWORK");
    } finally {
      setIsSaving(false);
    }
  }

  async function removeProject() {
    if (!deleteTarget || isDeleting) return;

    const projectId = deleteTarget.id;
    setIsDeleting(true);
    setMessage("");

    try {
      const response = await fetch(`/api/projects/${projectId}`, { method: "DELETE" });
      const body = await readApiResponse(response);

      if (!response.ok) {
        setMessage(getApiErrorMessage(body, "DELETE_FAILED", response.status));
        return;
      }

      setProjects((current) => current.filter((project) => project.id !== projectId));
      if (form.id === projectId) resetForm();
      setDeleteTarget(null);
      router.refresh();
    } catch {
      setMessage("DELETE_FAILED_NETWORK");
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
    <section className="content-rail pt-[150px] md:pt-[122px]">
      <div className="flex flex-col gap-6 border-b border-white/[0.12] pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-mono text-2xl font-bold text-shell-text">
            PROJECT_ADMIN
          </h1>
          <p className="mt-2 font-mono text-xs uppercase tracking-[0.18em] text-shell-muted">
            MANAGE_DYNAMIC_PROJECT_RECORDS
          </p>
        </div>
        <button
          className="focus-ring h-10 rounded border border-white/[0.15] px-4 font-mono text-xs text-shell-text transition hover:border-shell-green hover:text-shell-green"
          type="button"
          onClick={logout}
          disabled={isSaving || isDeleting}
        >
          LOG_OUT
        </button>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[430px_1fr]">
        <form className="terminal-border p-6" onSubmit={saveProject}>
          <h2 className="font-mono text-lg font-bold text-shell-text">
            {isEditing ? "EDIT_PROJECT" : "ADD_PROJECT"}
          </h2>
          <div className="mt-6 grid gap-4">
            {projectFields.map(({ field, input: Field, ...fieldProps }) => (
              <Field
                key={field}
                {...fieldProps}
                value={form[field] || ""}
                onChange={(value) => updateField(field, value)}
              />
            ))}
            <label className="block">
              <span className="font-mono text-xs uppercase tracking-[0.2em] text-shell-muted">
                Project Images
              </span>
              <input
                className="mt-2 w-full border border-white/[0.12] bg-shell-black p-3 font-mono text-xs text-shell-muted file:mr-4 file:rounded file:border-0 file:bg-shell-green file:px-3 file:py-2 file:font-mono file:text-xs file:font-bold file:text-shell-black"
                type="file"
                accept={projectImageAccept}
                multiple
                onChange={(event) => setImages(Array.from(event.target.files || []))}
              />
              <span className="mt-2 block font-mono text-[10px] uppercase tracking-[0.14em] text-shell-muted">
                JPG, PNG or WebP · up to {maxProjectImages} images ·{" "}
                {maxProjectImageBytes / (1024 * 1024)} MB each
              </span>
            </label>
            {activeProject ? (
              <div className="relative aspect-video overflow-hidden border border-white/[0.12]">
                <Image
                  src={activeProject.images[0]}
                  alt={`${activeProject.title} current thumbnail`}
                  fill
                  className="object-cover"
                  sizes="430px"
                />
              </div>
            ) : null}
          </div>

          {message ? (
            <p className="mt-5 font-mono text-xs uppercase tracking-[0.16em] text-shell-green">
              {message}
            </p>
          ) : null}

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              className="focus-ring h-11 rounded bg-shell-green px-5 font-mono text-sm font-bold text-shell-black"
              type="submit"
              disabled={isSaving}
            >
              {isSaving ? "SAVING..." : "SAVE_PROJECT"}
            </button>
            {isEditing ? (
              <button
                className="focus-ring h-11 rounded border border-white/[0.15] px-5 font-mono text-sm font-bold text-shell-text"
                type="button"
                onClick={resetForm}
                disabled={isSaving}
              >
                CANCEL
              </button>
            ) : null}
          </div>
        </form>

        <div className="dashed-panel min-h-[420px] p-5">
          {projects.length ? (
            <div className="grid gap-5 md:grid-cols-2">
              {projects.map((project) => (
                <article key={project.id} className="terminal-border overflow-hidden">
                  <div className="relative aspect-video border-b border-white/[0.12]">
                    <Image
                      src={project.images[0]}
                      alt={`${project.title} thumbnail`}
                      fill
                      className="object-cover"
                      sizes="(min-width: 1024px) 360px, 100vw"
                    />
                  </div>
                  <div className="p-5">
                    <h3 className="font-mono text-base font-bold text-shell-text">
                      {project.title}
                    </h3>
                    <p className="mt-2 text-sm leading-6 text-shell-muted">
                      {project.shortDescription}
                    </p>
                    <div className="mt-5 flex gap-3">
                      <button
                        className="focus-ring h-9 rounded bg-shell-green px-4 font-mono text-xs font-bold text-shell-black"
                        type="button"
                        onClick={() => editProject(project)}
                        disabled={isSaving || isDeleting}
                      >
                        EDIT
                      </button>
                      <button
                        className="focus-ring h-9 rounded border border-white/[0.15] px-4 font-mono text-xs font-bold text-shell-text transition hover:border-shell-green hover:text-shell-green"
                        type="button"
                        onClick={() => setDeleteTarget(project)}
                        disabled={isDeleting}
                      >
                        {isDeleting && deleteTarget?.id === project.id
                          ? "DELETING..."
                          : "DELETE"}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="flex min-h-[360px] items-center justify-center">
              <p className="font-mono text-lg italic tracking-[0.08em] text-shell-muted">
                SYSTEM_MEMORY_EMPTY: NO_REPOS_FOUND
              </p>
            </div>
          )}
        </div>
      </div>

      {deleteTarget ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isDeleting) {
              setDeleteTarget(null);
            }
          }}
        >
          <div
            className="terminal-border w-full max-w-lg p-6 shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-project-title"
          >
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-shell-green">
              CONFIRM_PROJECT_DELETION
            </p>
            <h2
              id="delete-project-title"
              className="mt-4 font-mono text-xl font-bold text-shell-text"
            >
              Delete “{deleteTarget.title}”?
            </h2>
            <p className="mt-3 text-sm leading-6 text-shell-muted">
              This removes the project record and any unused uploaded images. This action cannot be undone from the admin panel.
            </p>
            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <button
                className="focus-ring h-10 rounded border border-white/[0.15] px-4 font-mono text-xs font-bold text-shell-text transition hover:border-shell-green hover:text-shell-green"
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={isDeleting}
              >
                CANCEL
              </button>
              <button
                className="focus-ring h-10 rounded bg-red-500 px-4 font-mono text-xs font-bold text-white transition hover:bg-red-400"
                type="button"
                onClick={removeProject}
                disabled={isDeleting}
              >
                {isDeleting ? "DELETING..." : "CONFIRM_DELETE"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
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
      <span className="font-mono text-xs uppercase tracking-[0.2em] text-shell-muted">
        {label}
      </span>
      <input
        className="mt-2 h-11 w-full border border-white/[0.12] bg-shell-black px-3 font-mono text-sm text-shell-text outline-none focus:border-shell-green"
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
      <span className="font-mono text-xs uppercase tracking-[0.2em] text-shell-muted">
        {label}
      </span>
      <textarea
        className="mt-2 min-h-28 w-full resize-y border border-white/[0.12] bg-shell-black p-3 font-mono text-sm text-shell-text outline-none focus:border-shell-green"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        required={required}
      />
    </label>
  );
}
