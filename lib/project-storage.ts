import { promises as fs } from "fs";
import path from "path";

const defaultDataDir = path.join(process.cwd(), "data");
const defaultUploadDir = path.join(
  process.cwd(),
  "public",
  "uploads",
  "projects"
);

function configuredDirectory(value: string | undefined, fallback: string) {
  const directory = value?.trim();
  return directory ? path.resolve(directory) : fallback;
}

export const projectDataDir = configuredDirectory(
  process.env.DATA_DIR,
  defaultDataDir
);
export const projectDataFile = path.join(projectDataDir, "projects.json");
export const projectBackupFile = path.join(
  projectDataDir,
  "projects.json.backup"
);
export const projectUploadDir = configuredDirectory(
  process.env.UPLOAD_DIR,
  defaultUploadDir
);
export const projectUploadUrlPrefix = "/uploads/projects/";
export const projectPlaceholderImage = `${projectUploadUrlPrefix}placeholder.svg`;

type DirectoryHealth = {
  ok: boolean;
  error?: string;
};

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Unknown filesystem error.";
}

async function checkWritableDirectory(directory: string): Promise<DirectoryHealth> {
  const probePath = path.join(
    directory,
    `.storage-health-${process.pid}-${Date.now()}-${Math.random()
      .toString(16)
      .slice(2)}.tmp`
  );

  try {
    await fs.access(
      directory,
      fs.constants.R_OK | fs.constants.W_OK | fs.constants.X_OK
    );
    const handle = await fs.open(probePath, "wx", 0o600);
    await handle.close();
    await fs.unlink(probePath);
    return { ok: true };
  } catch (error) {
    await fs.unlink(probePath).catch(() => undefined);
    return { ok: false, error: errorMessage(error) };
  }
}

export async function ensureProjectStorageDirectories() {
  await fs.mkdir(projectDataDir, { recursive: true });
  await fs.mkdir(projectUploadDir, { recursive: true });

  const [data, uploads] = await Promise.all([
    checkWritableDirectory(projectDataDir),
    checkWritableDirectory(projectUploadDir)
  ]);

  if (!data.ok || !uploads.ok) {
    throw new Error(
      `Project storage is not writable. data=${data.error || "ok"}; uploads=${
        uploads.error || "ok"
      }.`
    );
  }
}

export async function getProjectStorageHealth() {
  const [data, uploads] = await Promise.all([
    checkWritableDirectory(projectDataDir),
    checkWritableDirectory(projectUploadDir)
  ]);

  return {
    ok: data.ok && uploads.ok,
    data,
    uploads
  };
}
