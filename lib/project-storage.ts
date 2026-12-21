import path from "path";

const defaultDataDir = path.join(process.cwd(), "data");

function configuredDirectory(value: string | undefined, fallback: string) {
  const directory = value?.trim();
  return directory ? path.resolve(directory) : fallback;
}

const projectDataDir = configuredDirectory(
  process.env.DATA_DIR,
  defaultDataDir
);
export const projectDataFile = path.join(projectDataDir, "projects.json");
