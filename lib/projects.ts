import { promises as fs } from "fs";
import crypto from "crypto";
import type { Project } from "@/lib/project-types";
import { projectDataFile } from "./project-storage";

const fallbackTimestamp = "1970-01-01T00:00:00.000Z";

class ProjectStorageError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "ProjectStorageError";
  }
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function parseProjects(raw: string): Project[] {
  let parsed: unknown;

  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    throw new ProjectStorageError(
      "Project storage contains invalid JSON.",
      { cause: error }
    );
  }

  if (!Array.isArray(parsed)) {
    throw new ProjectStorageError(
      "Project storage must contain a JSON array."
    );
  }

  return parsed.map((value, index) => {
    if (!isPlainRecord(value)) {
      throw new ProjectStorageError(
        `Project storage entry ${index} is not an object.`
      );
    }

    return normalizeProject(value, index);
  });
}

function sortProjects(projects: Project[]) {
  return projects.sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );
}

async function readProjectsFromDisk(): Promise<Project[]> {
  let raw: string;

  try {
    raw = await fs.readFile(projectDataFile, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }

  return parseProjects(raw);
}

export async function getProjects(): Promise<Project[]> {
  return sortProjects(await readProjectsFromDisk());
}

export async function getProjectBySlug(slug: string): Promise<Project | null> {
  const projects = await getProjects();
  return projects.find((project) => project.slug === slug) || null;
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "project";
}

function stableLegacyId(project: Record<string, unknown>, index = 0) {
  const digest = crypto
    .createHash("sha256")
    .update(`${JSON.stringify(project)}:${index}`)
    .digest("hex");

  const uuid = digest.slice(0, 32).split("");
  uuid[12] = "5";
  uuid[16] = ["8", "9", "a", "b"][parseInt(uuid[16], 16) % 4];

  return `${uuid.slice(0, 8).join("")}-${uuid.slice(8, 12).join("")}-${uuid
    .slice(12, 16)
    .join("")}-${uuid.slice(16, 20).join("")}-${uuid.slice(20).join("")}`;
}

function normalizeProject(value: Record<string, unknown>, index = 0): Project {
  const project = value;
  const title = String(project.title || "Untitled Project");
  const legacyImage = typeof project.imageUrl === "string" ? project.imageUrl : undefined;
  const images = toStringArray(project.images);
  const firstImage = legacyImage || images[0] || "/uploads/projects/placeholder.svg";
  const createdAt = String(
    project.createdAt || project.updatedAt || fallbackTimestamp
  );
  const updatedAt = String(project.updatedAt || createdAt);
  const techStack = toStringArray(project.techStack);
  const legacyTechnologies = toStringArray(project.technologies);

  return {
    id:
      project.id != null && String(project.id).trim()
        ? String(project.id)
        : stableLegacyId(project, index),
    slug: String(project.slug || slugify(title)),
    title,
    shortDescription: String(project.shortDescription || project.description || ""),
    fullDescription: String(project.fullDescription || project.description || ""),
    images: images.length ? images : [firstImage],
    techStack: techStack.length ? techStack : legacyTechnologies,
    features: toStringArray(project.features),
    liveUrl: String(project.liveUrl || ""),
    githubUrl: typeof project.githubUrl === "string" ? project.githubUrl : undefined,
    createdAt,
    updatedAt
  };
}

function toStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}
