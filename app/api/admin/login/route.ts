import { NextResponse } from "next/server";
import {
  createSessionCookie,
  getAdminConfigError,
  setAdminCookie,
  verifyPassword
} from "@/lib/auth";
import { getClientIp } from "@/lib/client-ip";
import {
  consumeLoginAttempt,
  resetLoginAttempts
} from "@/lib/rate-limit";

export const runtime = "nodejs";

const maxLoginBodyBytes = 8 * 1024;
const invalidPasswordDelayMs = 400;

type BodyReadResult =
  | { ok: true; body: ArrayBuffer }
  | { ok: false; reason: "too_large" | "invalid_body" };

type PasswordReadResult =
  | { ok: true; password: string }
  | {
      ok: false;
      reason: "too_large" | "unsupported_media_type" | "invalid_body";
    };

type LoginLogDetails = Record<string, string | number | boolean>;

function logLoginEvent(
  level: "info" | "warn",
  event: string,
  clientIp: string,
  details: LoginLogDetails = {}
) {
  const line = JSON.stringify({
    timestamp: new Date().toISOString(),
    level,
    event,
    clientIp,
    ...details
  });

  if (level === "warn") {
    console.warn(line);
  } else {
    console.info(line);
  }
}

function jsonError(
  message: string,
  status: number,
  headers: Record<string, string> = {}
) {
  return NextResponse.json(
    { error: message },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
        ...headers
      }
    }
  );
}

function delay(milliseconds: number) {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, milliseconds);
  });
}

function contentTypeHeader(request: Request) {
  return request.headers.get("content-type") ?? "";
}

function baseContentType(request: Request) {
  return contentTypeHeader(request).split(";")[0].trim().toLowerCase();
}

async function readBodyWithLimit(request: Request): Promise<BodyReadResult> {
  const contentLengthHeader = request.headers.get("content-length");

  if (contentLengthHeader !== null) {
    const contentLength = Number(contentLengthHeader);

    if (!Number.isFinite(contentLength) || contentLength < 0) {
      return { ok: false, reason: "invalid_body" };
    }

    if (contentLength > maxLoginBodyBytes) {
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
      if (totalBytes > maxLoginBodyBytes) {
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

async function readPassword(request: Request): Promise<PasswordReadResult> {
  const contentType = baseContentType(request);

  if (
    contentType !== "application/x-www-form-urlencoded" &&
    contentType !== "multipart/form-data"
  ) {
    return { ok: false, reason: "unsupported_media_type" };
  }

  const bodyResult = await readBodyWithLimit(request);
  if (!bodyResult.ok) return bodyResult;

  try {
    if (contentType === "application/x-www-form-urlencoded") {
      const values = new URLSearchParams(new TextDecoder().decode(bodyResult.body));
      return { ok: true, password: values.get("password") ?? "" };
    }

    const formData = await new Response(bodyResult.body, {
      headers: {
        "content-type": contentTypeHeader(request)
      }
    }).formData();

    return { ok: true, password: String(formData.get("password") ?? "") };
  } catch {
    return { ok: false, reason: "invalid_body" };
  }
}

export async function POST(request: Request) {
  const configError = getAdminConfigError();
  if (process.env.NODE_ENV === "production" && configError) {
    return jsonError("Admin login is not configured on this deployment.", 503);
  }

  const clientIp = getClientIp(request);
  const rateLimit = consumeLoginAttempt(clientIp);

  if (!rateLimit.allowed) {
    logLoginEvent("warn", "admin_login_rate_limited", clientIp, {
      retryAfterSeconds: rateLimit.retryAfterSeconds
    });

    return jsonError("Too many failed login attempts. Try again later.", 429, {
      "Retry-After": String(rateLimit.retryAfterSeconds)
    });
  }

  const passwordResult = await readPassword(request);

  if (!passwordResult.ok) {
    const responseByReason = {
      too_large: {
        message: "Request body is too large.",
        status: 413
      },
      unsupported_media_type: {
        message: "Unsupported content type.",
        status: 415
      },
      invalid_body: {
        message: "Invalid request body.",
        status: 400
      }
    } as const;

    const response = responseByReason[passwordResult.reason];

    logLoginEvent("warn", "admin_login_rejected", clientIp, {
      reason: passwordResult.reason
    });

    return jsonError(response.message, response.status);
  }

  if (!verifyPassword(passwordResult.password)) {
    logLoginEvent("warn", "admin_login_failed", clientIp, {
      reason: "invalid_password",
      remainingAttempts: rateLimit.remaining
    });

    await delay(invalidPasswordDelayMs);

    return jsonError("Invalid admin password.", 401);
  }

  resetLoginAttempts(clientIp);
  logLoginEvent("info", "admin_login_succeeded", clientIp);

  const response = NextResponse.redirect(new URL("/admin/projects", request.url), {
    status: 303
  });
  response.headers.set("Cache-Control", "no-store");
  setAdminCookie(response, createSessionCookie());
  return response;
}
