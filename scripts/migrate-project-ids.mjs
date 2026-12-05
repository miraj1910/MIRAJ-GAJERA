import { promises as fs } from "node:fs";
import crypto from "node:crypto";
import path from "node:path";

const dataDir = path.resolve(
  process.env.DATA_DIR || path.join(process.cwd(), "data")
);
const dataFile = path.join(dataDir, "projects.json");
const backupFile = path.join(dataDir, "projects.json.pre-id-migration");

function stableUuid(value, index) {
  const digest = crypto
    .createHash("sha256")
    .update(`${JSON.stringify(value)}:${index}`)
    .digest("hex");
  const uuid = digest.slice(0, 32).split("");
  uuid[12] = "5";
  uuid[16] = ["8", "9", "a", "b"][parseInt(uuid[16], 16) % 4];
  return `${uuid.slice(0, 8).join("")}-${uuid.slice(8, 12).join("")}-${uuid
    .slice(12, 16)
    .join("")}-${uuid.slice(16, 20).join("")}-${uuid.slice(20).join("")}`;
}

const raw = await fs.readFile(dataFile, "utf8");
const projects = JSON.parse(raw);

if (!Array.isArray(projects)) {
  throw new Error("Project storage must contain a JSON array.");
}

let migrated = 0;
const nextProjects = projects.map((project, index) => {
  if (!project || typeof project !== "object" || Array.isArray(project)) {
    throw new Error(`Project storage entry ${index} is invalid.`);
  }

  if (typeof project.id === "string" && project.id.trim()) return project;

  migrated += 1;
  return { ...project, id: stableUuid(project, index) };
});

if (migrated === 0) {
  console.log("No project records require ID migration.");
  process.exit(0);
}

await fs.mkdir(dataDir, { recursive: true });
await fs
  .writeFile(backupFile, raw, {
    encoding: "utf8",
    flag: "wx",
    mode: 0o600
  })
  .catch((error) => {
    if (error.code !== "EEXIST") throw error;
  });

const temporaryFile = `${dataFile}.${process.pid}.${Date.now()}.id-migration.tmp`;
try {
  await fs.writeFile(temporaryFile, JSON.stringify(nextProjects, null, 2), {
    encoding: "utf8",
    mode: 0o600
  });
  await fs.rename(temporaryFile, dataFile);
} catch (error) {
  await fs.unlink(temporaryFile).catch(() => undefined);
  throw error;
}

console.log(`Migrated ${migrated} project record(s). Backup: ${backupFile}`);
