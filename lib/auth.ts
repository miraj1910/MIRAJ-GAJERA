import crypto from "crypto";
import { promises as fs } from "fs";
import path from "path";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const cookieName = "miraj_admin_session";
const sessionTtlSeconds = 60 * 60 * 24;
const sessionTtlMs = sessionTtlSeconds * 1000;
const clockSkewMs = 60 * 1000;
const minSessionSecretLength = 32;
const maxSessionLength = 256;
const sessionPrefix = "admin";
const issuedAtPattern = /^\d{1,16}$/;
const noncePattern = /^[0-9a-f]{32}$/;
const signaturePattern = /^[0-9a-f]{64}$/;
const developmentSessionSecret = "local-development-session-secret";

const revocationDir = path.join(process.cwd(), "data");
const revocationFile = path.join(revocationDir, "revoked-sessions.json");

type RevokedSessions = Record<string, number>;

type SessionPayload = {
  issuedAt: number;
  nonce: string;
  payload: string;
  signature: string;
};

export function getAdminConfigError() {
  const password = process.env.ADMIN_PASSWORD;
  const sessionSecret = process.env.ADMIN_SESSION_SECRET;

  if (!password) return "ADMIN_PASSWORD is not configured.";
  if (!sessionSecret) return "ADMIN_SESSION_SECRET is not configured.";
  if (
    process.env.NODE_ENV === "production" &&
    sessionSecret.length < minSessionSecretLength
  ) {
    return `ADMIN_SESSION_SECRET must be at least ${minSessionSecretLength} characters in production.`;
  }

  return null;
}

function secret() {
  const configuredSecret = process.env.ADMIN_SESSION_SECRET;

  if (configuredSecret) {
    if (
      process.env.NODE_ENV === "production" &&
      configuredSecret.length < minSessionSecretLength
    ) {
      throw new Error(
        `ADMIN_SESSION_SECRET must be at least ${minSessionSecretLength} characters in production.`
      );
    }

    return configuredSecret;
  }

  if (process.env.NODE_ENV !== "production") return developmentSessionSecret;
  throw new Error("ADMIN_SESSION_SECRET is required in production.");
}

function adminPassword() {
  if (process.env.ADMIN_PASSWORD) return process.env.ADMIN_PASSWORD;
  if (process.env.NODE_ENV !== "production") return "change-me";
  throw new Error("ADMIN_PASSWORD is required in production.");
}

// Binding the signing key to both values means rotating either the session
// secret or the admin password invalidates every existing session.
function signingKey() {
  return crypto
    .createHmac("sha256", secret())
    .update(`admin-session:${adminPassword()}`)
    .digest();
}

function sign(value: string) {
  return crypto.createHmac("sha256", signingKey()).update(value).digest("hex");
}

export function createSessionCookie() {
  const issuedAt = Date.now();
  const nonce = crypto.randomBytes(16).toString("hex");
  const payload = `${sessionPrefix}.${issuedAt}.${nonce}`;

  return `${payload}.${sign(payload)}`;
}

function parseSession(session: string): SessionPayload | null {
  if (session.length > maxSessionLength) return null;

  const parts = session.split(".");
  if (parts.length !== 4) return null;

  const [prefix, issuedAtRaw, nonce, signature] = parts;

  if (prefix !== sessionPrefix) return null;
  if (!issuedAtPattern.test(issuedAtRaw)) return null;

  const issuedAt = Number(issuedAtRaw);
  if (!Number.isSafeInteger(issuedAt) || issuedAt <= 0) return null;
  if (!noncePattern.test(nonce)) return null;
  if (!signaturePattern.test(signature)) return null;

  return {
    issuedAt,
    nonce,
    payload: `${prefix}.${issuedAtRaw}.${nonce}`,
    signature
  };
}

function verifySignature(session: SessionPayload) {
  const expected = Buffer.from(sign(session.payload), "hex");
  const provided = Buffer.from(session.signature, "hex");

  return (
    provided.length === expected.length &&
    crypto.timingSafeEqual(provided, expected)
  );
}

function verifySession(session: string | undefined, now = Date.now()) {
  if (!session) return null;
  if (process.env.NODE_ENV === "production" && getAdminConfigError()) {
    return null;
  }

  const parsed = parseSession(session);
  if (!parsed) return null;

  const age = now - parsed.issuedAt;
  if (age < -clockSkewMs || age > sessionTtlMs) return null;
  if (!verifySignature(parsed)) return null;

  return parsed;
}

function isRevokedSessions(value: unknown): value is RevokedSessions {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }

  return Object.entries(value).every(
    ([nonce, expiresAt]) =>
      noncePattern.test(nonce) &&
      typeof expiresAt === "number" &&
      Number.isFinite(expiresAt)
  );
}

async function readRevokedSessions(): Promise<RevokedSessions> {
  try {
    const raw = await fs.readFile(revocationFile, "utf8");
    const parsed: unknown = JSON.parse(raw);

    if (!isRevokedSessions(parsed)) {
      throw new Error("Invalid admin session revocation store.");
    }

    return parsed;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return {};
    throw error;
  }
}

async function writeRevokedSessions(revoked: RevokedSessions) {
  await fs.mkdir(revocationDir, { recursive: true });

  const temporaryFile = `${revocationFile}.${process.pid}.${crypto
    .randomBytes(6)
    .toString("hex")}.tmp`;

  try {
    await fs.writeFile(temporaryFile, JSON.stringify(revoked, null, 2), {
      encoding: "utf8",
      mode: 0o600
    });
    await fs.rename(temporaryFile, revocationFile);
  } catch (error) {
    await fs.unlink(temporaryFile).catch(() => undefined);
    throw error;
  }
}

async function isSessionRevoked(nonce: string) {
  const revoked = await readRevokedSessions();
  const expiresAt = revoked[nonce];

  return typeof expiresAt === "number" && expiresAt > Date.now();
}

let revocationWriteQueue: Promise<unknown> = Promise.resolve();

function serializeRevocationWrite<T>(work: () => Promise<T>): Promise<T> {
  const result = revocationWriteQueue.then(work, work);
  revocationWriteQueue = result.then(
    () => undefined,
    () => undefined
  );

  return result;
}

async function addRevokedSession(nonce: string, expiresAt: number) {
  await serializeRevocationWrite(async () => {
    const revoked = await readRevokedSessions();
    const now = Date.now();

    for (const [key, value] of Object.entries(revoked)) {
      if (value <= now) delete revoked[key];
    }

    revoked[nonce] = expiresAt;
    await writeRevokedSessions(revoked);
  });
}

export async function isValidSession(session?: string): Promise<boolean> {
  const verified = verifySession(session);
  if (!verified) return false;

  try {
    if (await isSessionRevoked(verified.nonce)) return false;
  } catch {
    // Fail closed if the revocation store cannot be read. No token material
    // is included in this message.
    console.error("Admin session validation failed: revocation store unavailable.");
    return false;
  }

  return true;
}

export async function isAdminRequest(): Promise<boolean> {
  const cookieStore = await cookies();
  return isValidSession(cookieStore.get(cookieName)?.value);
}

export async function revokeSession(session?: string): Promise<boolean> {
  const verified = verifySession(session);
  if (!verified) return false;

  await addRevokedSession(verified.nonce, verified.issuedAt + sessionTtlMs);
  return true;
}

export async function revokeCurrentSession(): Promise<boolean> {
  const cookieStore = await cookies();
  return revokeSession(cookieStore.get(cookieName)?.value);
}

export function verifyPassword(password: string) {
  if (process.env.NODE_ENV === "production" && getAdminConfigError()) {
    return false;
  }

  // Hashing both values first avoids leaking the configured password length
  // while keeping the comparison constant-time.
  const expected = crypto.createHash("sha256").update(adminPassword()).digest();
  const actual = crypto.createHash("sha256").update(password).digest();

  return crypto.timingSafeEqual(actual, expected);
}

export function setAdminCookie(response: NextResponse, session: string) {
  response.cookies.set(cookieName, session, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: sessionTtlSeconds,
    path: "/"
  });
}

export function clearAdminCookie(response: NextResponse) {
  response.cookies.set(cookieName, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 0,
    path: "/"
  });
}
