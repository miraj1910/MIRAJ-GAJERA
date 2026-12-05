import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";
import sharp from "sharp";
import type { Project, ProjectInput } from "@/lib/project-types";
import {
  maxProjectFormBytes,
  maxProjectImageBytes,
  maxProjectImages
} from "./upload-limits";
import {
  ensureProjectStorageDirectories,
  getProjectStorageHealth,
  projectBackupFile,
  projectDataDir,
  projectDataFile,
  projectPlaceholderImage,
  projectUploadDir,
  projectUploadUrlPrefix
} from "./project-storage";

const emptyProjectStore = "[]";
const fallbackTimestamp = "1970-01-01T00:00:00.000Z";
const maxImagePixels = 25_000_000;
const allowedUploadFormats = new Set(["jpeg", "png", "webp"]);
const maxProjectImagesMessage = `A project can have at most ${maxProjectImages} images.`;
const maxProjectImageSizeMessage = `Each image must be ${maxProjectImageBytes / (1024 * 1024)} MB or smaller.`;
const invalidImageContentMessage = "Each upload must be a valid JPEG, PNG, or WebP image.";

export class ProjectValidationError extends Error {
  readonly errors: Record<string, string>;

  constructor(errors: Record<string, string>) {
    super(Object.values(errors)[0] ?? "Project validation failed.");
    this.name = "ProjectValidationError";
    this.errors = errors;
  }
}

class ImageValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ImageValidationError";
  }
}

class ProjectStorageError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "ProjectStorageError";
  }
}

// The project store is a single JSON file. Every read and mutation in this
// process goes through this queue so a complete read-modify-write cannot
// interleave with another operation. This is only a process-local lock: it
// does not coordinate multiple Node.js processes, containers, or serverless
// instances. Those deployments need a transactional database or a shared
// locking service instead.
let storageQueue: Promise<unknown> = Promise.resolve();

function serializeStorageOperation<T>(operation: () => Promise<T>): Promise<T> {
  const result = storageQueue.then(operation, operation);
  storageQueue = result.then(
    () => undefined,
    () => undefined
  );

  return result;
}

let storageInitialization: Promise<void> | null = null;

function ensureStorage() {
  if (!storageInitialization) {
    storageInitialization = initializeStorage().catch((error) => {
      storageInitialization = null;
      throw error;
    });
  }

  return storageInitialization;
}

async function initializeStorage() {
  await ensureProjectStorageDirectories();

  try {
    const handle = await fs.open(projectDataFile, "wx", 0o600);
    try {
      await handle.writeFile(emptyProjectStore, "utf8");
      await handle.sync();
    } finally {
      await handle.close();
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
  }

  await cleanupTemporaryFiles();
}

async function cleanupTemporaryFiles() {
  const files = await fs.readdir(projectDataDir);

  await Promise.all(
    files
      .filter(
        (file) =>
          file.startsWith("projects.json.") && file.endsWith(".tmp")
      )
      .map((file) =>
        fs.unlink(path.join(projectDataDir, file)).catch(() => undefined)
      )
  );
}

function temporaryFilePath(target: string) {
  const name = `${path.basename(target)}.${process.pid}.${Date.now()}.${crypto
    .randomBytes(8)
    .toString("hex")}.tmp`;

  return path.join(path.dirname(target), name);
}

async function writeFileAtomically(target: string, contents: string) {
  const temporaryFile = temporaryFilePath(target);
  let handle: Awaited<ReturnType<typeof fs.open>> | null = null;

  try {
    handle = await fs.open(temporaryFile, "wx", 0o600);
    await handle.writeFile(contents, "utf8");
    await handle.sync();
    await handle.close();
    handle = null;

    await fs.rename(temporaryFile, target);
    await syncDirectory(path.dirname(target));
  } catch (error) {
    if (handle) await handle.close().catch(() => undefined);
    await fs.unlink(temporaryFile).catch(() => undefined);
    throw error;
  }
}

async function syncDirectory(directory: string) {
  let handle: Awaited<ReturnType<typeof fs.open>> | null = null;

  try {
    handle = await fs.open(directory, "r");
    await handle.sync();
  } catch {
    // Directory fsync is a durability best-effort. Some filesystems do not
    // allow opening or syncing a directory, but the rename is still atomic.
  } finally {
    if (handle) await handle.close().catch(() => undefined);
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
  await ensureStorage();

  try {
    const raw = await fs.readFile(projectDataFile, "utf8");
    return parseProjects(raw);
  } catch (primaryError) {
    return recoverProjectsFromBackup(primaryError);
  }
}

async function recoverProjectsFromBackup(
  primaryError: unknown
): Promise<Project[]> {
  let backupRaw: string;

  try {
    backupRaw = await fs.readFile(projectBackupFile, "utf8");
  } catch {
    throw new ProjectStorageError(
      "Project storage is corrupted and no readable backup is available.",
      { cause: primaryError }
    );
  }

  let projects: Project[];

  try {
    projects = parseProjects(backupRaw);
  } catch (backupError) {
    throw new ProjectStorageError(
      "Project storage is corrupted and the backup is also invalid.",
      { cause: backupError }
    );
  }

  await writeFileAtomically(projectDataFile, backupRaw);
  console.warn("Recovered project storage from the last known good backup.");

  return projects;
}

async function backupCurrentProjects() {
  let raw: string;

  try {
    raw = await fs.readFile(projectDataFile, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return;
    throw error;
  }

  try {
    parseProjects(raw);
  } catch {
    console.warn(
      "Skipped project storage backup because the current file is invalid."
    );
    return;
  }

  await writeFileAtomically(projectBackupFile, raw);
}

async function writeProjects(projects: Project[]) {
  await ensureStorage();
  const serialized = JSON.stringify(projects, null, 2);

  await backupCurrentProjects();
  await writeFileAtomically(projectDataFile, serialized);
}

export { getProjectStorageHealth };

export async function getProjects(): Promise<Project[]> {
  return serializeStorageOperation(async () => {
    const projects = await readProjectsFromDisk();
    return sortProjects(projects);
  });
}

export async function getProjectBySlug(slug: string): Promise<Project | null> {
  const projects = await getProjects();
  return projects.find((project) => project.slug === slug) || null;
}

function validateProjectInput(input: ProjectInput) {
  const errors: Record<string, string> = {};

  if (!input.title.trim()) errors.title = "Title is required.";
  if (!input.shortDescription.trim()) errors.shortDescription = "Short description is required.";
  if (!input.fullDescription.trim()) errors.fullDescription = "Full description is required.";
  if (!input.techStack.length) errors.techStack = "Add at least one technology.";
  if (!isValidUrl(input.liveUrl)) errors.liveUrl = "Live URL must be valid.";
  if (input.githubUrl && !isValidUrl(input.githubUrl)) {
    errors.githubUrl = "GitHub URL must be valid.";
  }
  if (input.slug && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(input.slug)) {
    errors.slug = "Slug must use lowercase letters, numbers, and hyphens.";
  }

  return errors;
}

type EncodedUpload = {
  bytes: Buffer;
  extension: string;
};

type BodyReadResult =
  | { ok: true; body: ArrayBuffer }
  | { ok: false; reason: "too_large" | "invalid_body" };

function emptyProjectInput(): ProjectInput {
  return {
    title: "",
    shortDescription: "",
    fullDescription: "",
    techStack: [],
    features: [],
    liveUrl: ""
  };
}

function baseContentType(request: Request) {
  return (request.headers.get("content-type") ?? "")
    .split(";")[0]
    .trim()
    .toLowerCase();
}

async function readBodyWithLimit(request: Request): Promise<BodyReadResult> {
  const contentLengthHeader = request.headers.get("content-length");

  if (contentLengthHeader !== null) {
    const contentLength = Number(contentLengthHeader);

    if (!Number.isFinite(contentLength) || contentLength < 0) {
      return { ok: false, reason: "invalid_body" };
    }

    if (contentLength > maxProjectFormBytes) {
      return { ok: false, reason: "too_large" };
    }
  }

  if (!request.body) {
    return { ok: true, body: new ArrayBuffer(0) };
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;

      totalBytes += value.byteLength;
      if (totalBytes > maxProjectFormBytes) {
        await reader.cancel().catch(() => undefined);
        return { ok: false, reason: "too_large" };
      }

      chunks.push(value);
    }
  } catch {
    return { ok: false, reason: "invalid_body" };
  } finally {
    try {
      reader.releaseLock();
    } catch {
      // The reader may already be closed after cancellation.
    }
  }

  const body = new ArrayBuffer(totalBytes);
  const bodyBytes = new Uint8Array(body);
  let offset = 0;

  for (const chunk of chunks) {
    bodyBytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return { ok: true, body };
}

async function encodeUploadedImage(file: File): Promise<EncodedUpload> {
  if (file.size > maxProjectImageBytes) {
    throw new ImageValidationError(maxProjectImageSizeMessage);
  }

  let bytes: Buffer;

  try {
    bytes = Buffer.from(await file.arrayBuffer());
  } catch {
    throw new ImageValidationError("The uploaded image could not be read.");
  }

  if (bytes.length === 0) {
    throw new ImageValidationError("The uploaded image is empty.");
  }

  if (bytes.length > maxProjectImageBytes) {
    throw new ImageValidationError(maxProjectImageSizeMessage);
  }

  let format: string | undefined;

  try {
    const metadata = await sharp(bytes, {
      failOn: "error",
      limitInputPixels: maxImagePixels
    }).metadata();
    format = metadata.format;
  } catch {
    throw new ImageValidationError(invalidImageContentMessage);
  }

  if (!format || !allowedUploadFormats.has(format)) {
    throw new ImageValidationError(
      "Only JPEG, PNG, or WebP images are allowed."
    );
  }

  let encoded: Buffer;

  try {
    const pipeline = sharp(bytes, {
      failOn: "error",
      limitInputPixels: maxImagePixels
    }).rotate();

    if (format === "jpeg") {
      encoded = await pipeline.jpeg({ quality: 85, mozjpeg: true }).toBuffer();
    } else if (format === "png") {
      encoded = await pipeline.png({ compressionLevel: 9 }).toBuffer();
    } else {
      encoded = await pipeline.webp({ quality: 85 }).toBuffer();
    }
  } catch {
    throw new ImageValidationError("The uploaded image could not be processed.");
  }

  if (encoded.length === 0 || encoded.length > maxProjectImageBytes) {
    throw new ImageValidationError(maxProjectImageSizeMessage);
  }

  return {
    bytes: encoded,
    extension: format === "jpeg" ? "jpg" : format
  };
}

async function writeEncodedImage({ bytes, extension }: EncodedUpload) {
  await ensureStorage();

  const fileName = `${crypto.randomUUID()}.${extension}`;
  const filePath = path.resolve(projectUploadDir, fileName);
  const relativePath = path.relative(projectUploadDir, filePath);

  if (
    !relativePath ||
    relativePath.startsWith("..") ||
    path.isAbsolute(relativePath) ||
    relativePath.includes(path.sep)
  ) {
    throw new Error("Refusing to write an upload outside the upload directory.");
  }

  await fs.writeFile(filePath, bytes, { flag: "wx", mode: 0o644 });
  return `${projectUploadUrlPrefix}${fileName}`;
}

function uploadedFilePathFromUrl(url: string) {
  if (
    typeof url !== "string" ||
    !url.startsWith(projectUploadUrlPrefix)
  ) {
    return null;
  }

  const fileName = url.slice(projectUploadUrlPrefix.length);
  if (!fileName || fileName === "placeholder.svg") return null;
  if (path.basename(fileName) !== fileName) return null;
  if (!/^[a-z0-9][a-z0-9._-]*$/i.test(fileName)) return null;

  const filePath = path.resolve(projectUploadDir, fileName);
  if (path.dirname(filePath) !== projectUploadDir) return null;

  return filePath;
}

async function removeUploadedFiles(urls: string[]) {
  await Promise.all(
    urls.map(async (url) => {
      const filePath = uploadedFilePathFromUrl(url);
      if (!filePath) return;

      try {
        await fs.unlink(filePath);
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
          console.warn(`Could not remove unused project image ${url}.`, error);
        }
      }
    })
  );
}

export async function cleanupUploadedImages(urls: string[]) {
  await removeUploadedFiles(urls);
}

async function cleanupUnreferencedImages(urls: string[], projects: Project[]) {
  const referenced = new Set(projects.flatMap((project) => project.images));
  await removeUploadedFiles(urls.filter((url) => !referenced.has(url)));
}

function countLimitedImages(images: string[]) {
  return images.filter((image) => image !== projectPlaceholderImage).length;
}

function dedupe(values: string[]) {
  return Array.from(new Set(values));
}

export async function projectInputFromRequest(
  request: Request,
  options: { project?: Project | null } = {}
) {
  const contentType = baseContentType(request);

  if (
    contentType !== "multipart/form-data" &&
    contentType !== "application/x-www-form-urlencoded"
  ) {
    return {
      input: emptyProjectInput(),
      errors: {
        form: "Project uploads must be sent as multipart/form-data."
      },
      uploadedImages: [] as string[]
    };
  }

  const bodyResult = await readBodyWithLimit(request);

  if (!bodyResult.ok) {
    return {
      input: emptyProjectInput(),
      errors: {
        form:
          bodyResult.reason === "too_large"
            ? `Upload is too large. The request body must be ${
                maxProjectFormBytes / (1024 * 1024)
              } MB or smaller.`
            : "The upload request body could not be read."
      },
      uploadedImages: [] as string[]
    };
  }

  let formData: FormData;

  try {
    formData = await new Response(bodyResult.body, {
      headers: {
        "content-type": request.headers.get("content-type") ?? ""
      }
    }).formData();
  } catch {
    return {
      input: emptyProjectInput(),
      errors: { form: "The project form data could not be parsed." },
      uploadedImages: [] as string[]
    };
  }

  const input = projectInputFromForm(formData);
  const errors = validateProjectInput(input);
  const imageEntries = formData.getAll("images");
  const files: File[] = [];
  let hasNonFileImageEntry = false;

  for (const entry of imageEntries) {
    if (typeof entry === "string") {
      hasNonFileImageEntry = true;
      continue;
    }

    if (entry.size === 0) continue;
    files.push(entry);
  }

  if (hasNonFileImageEntry) {
    errors.images = "Image uploads must be provided as files.";
  }

  const currentProject = options.project ?? null;
  const retainedField = formData.get("existingImages");
  let retainedImages: string[] | undefined;

  if (retainedField !== null) {
    if (!currentProject) {
      errors.existingImages =
        "existingImages can only be used when updating a project.";
    } else {
      try {
        const parsed = JSON.parse(String(retainedField)) as unknown;

        if (
          !Array.isArray(parsed) ||
          parsed.some((value) => typeof value !== "string")
        ) {
          throw new Error("invalid image list");
        }

        retainedImages = dedupe(
          parsed.filter((value): value is string =>
            currentProject.images.includes(value)
          )
        );
      } catch {
        errors.existingImages = "The existing image selection is invalid.";
      }
    }
  }

  const baseImageCount = retainedImages
    ? countLimitedImages(retainedImages)
    : currentProject
      ? countLimitedImages(currentProject.images)
      : 0;

  if (
    !errors.images &&
    baseImageCount + files.length > maxProjectImages
  ) {
    errors.images = maxProjectImagesMessage;
  }

  if (Object.keys(errors).length > 0) {
    return {
      input: { ...input, images: [] },
      errors,
      uploadedImages: [] as string[]
    };
  }

  const encodedImages: EncodedUpload[] = [];

  try {
    for (const file of files) {
      encodedImages.push(await encodeUploadedImage(file));
    }
  } catch (error) {
    return {
      input: { ...input, images: [] },
      errors: {
        images:
          error instanceof ImageValidationError
            ? error.message
            : invalidImageContentMessage
      },
      uploadedImages: [] as string[]
    };
  }

  const uploadedImages: string[] = [];

  try {
    for (const encodedImage of encodedImages) {
      uploadedImages.push(await writeEncodedImage(encodedImage));
    }
  } catch (error) {
    await cleanupUploadedImages(uploadedImages);
    throw error;
  }

  input.images = uploadedImages;
  input.retainedImages = retainedImages;

  return {
    input,
    errors: {} as Record<string, string>,
    uploadedImages
  };
}

export async function createProject(input: ProjectInput): Promise<Project> {
  return serializeStorageOperation(async () => {
    const projects = await readProjectsFromDisk();
    const images = dedupe((input.images ?? []).filter(Boolean));

    if (countLimitedImages(images) > maxProjectImages) {
      throw new ProjectValidationError({ images: maxProjectImagesMessage });
    }

    const now = new Date().toISOString();
    const slug = uniqueSlug(input.slug || slugify(input.title), projects);
    const project: Project = {
      id: crypto.randomUUID(),
      slug,
      title: input.title,
      shortDescription: input.shortDescription,
      fullDescription: input.fullDescription,
      images: images.length ? images : [projectPlaceholderImage],
      techStack: input.techStack,
      features: input.features,
      liveUrl: input.liveUrl,
      githubUrl: input.githubUrl,
      createdAt: now,
      updatedAt: now
    };

    await writeProjects([project, ...projects]);
    return project;
  });
}

export async function getProjectById(id: string): Promise<Project | null> {
  const projects = await getProjects();
  return projects.find((project) => project.id === id) || null;
}

export async function updateProject(id: string, input: ProjectInput): Promise<Project | null> {
  return serializeStorageOperation(async () => {
    const projects = await readProjectsFromDisk();
    const index = projects.findIndex((project) => project.id === id);
    if (index === -1) return null;
    const otherProjects = projects.filter((project) => project.id !== id);
    const previous = projects[index];

    const baseImages =
      input.retainedImages !== undefined
        ? dedupe(
            input.retainedImages.filter((url) =>
              previous.images.includes(url)
            )
          )
        : previous.images;
    const images = dedupe([
      ...baseImages,
      ...(input.images ?? []).filter(Boolean)
    ]);

    if (countLimitedImages(images) > maxProjectImages) {
      throw new ProjectValidationError({ images: maxProjectImagesMessage });
    }

    const finalImages = images.length ? images : [projectPlaceholderImage];
    const removedImages = previous.images.filter(
      (url) => !finalImages.includes(url)
    );

    const updated: Project = {
      ...previous,
      slug: uniqueSlug(input.slug || slugify(input.title), otherProjects),
      title: input.title,
      shortDescription: input.shortDescription,
      fullDescription: input.fullDescription,
      images: finalImages,
      techStack: input.techStack,
      features: input.features,
      liveUrl: input.liveUrl,
      githubUrl: input.githubUrl,
      updatedAt: new Date().toISOString()
    };

    projects[index] = updated;
    await writeProjects(projects);

    await cleanupUnreferencedImages(removedImages, projects).catch((error) => {
      console.warn("Could not clean up replaced project images.", error);
    });

    return updated;
  });
}

export async function deleteProject(id: string): Promise<boolean> {
  return serializeStorageOperation(async () => {
    const projects = await readProjectsFromDisk();
    const deletedProject = projects.find((project) => project.id === id);
    if (!deletedProject) return false;

    const nextProjects = projects.filter((project) => project.id !== id);
    await writeProjects(nextProjects);

    await cleanupUnreferencedImages(deletedProject.images, nextProjects).catch(
      (error) => {
        console.warn("Could not clean up deleted project images.", error);
      }
    );

    return true;
  });
}

function projectInputFromForm(formData: FormData): ProjectInput {
  const techStack = String(formData.get("techStack") || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  const features = String(formData.get("features") || "")
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean);

  return {
    slug: String(formData.get("slug") || "").trim() || undefined,
    title: String(formData.get("title") || "").trim(),
    shortDescription: String(formData.get("shortDescription") || "").trim(),
    fullDescription: String(formData.get("fullDescription") || "").trim(),
    techStack,
    features,
    liveUrl: String(formData.get("liveUrl") || "").trim(),
    githubUrl: String(formData.get("githubUrl") || "").trim() || undefined
  };
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "project";
}

function isValidUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function uniqueSlug(slug: string, projects: Project[]) {
  const base = slugify(slug);
  let candidate = base;
  let count = 2;

  while (projects.some((project) => project.slug === candidate)) {
    candidate = `${base}-${count}`;
    count += 1;
  }

  return candidate;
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
  const firstImage = legacyImage || images[0] || projectPlaceholderImage;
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
