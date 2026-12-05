export const loginRateLimitMaxAttempts = 5;
export const loginRateLimitWindowMs = 15 * 60 * 1000;

const maxTrackedClients = 10_000;
const sweepIntervalMs = 60 * 1000;

// Bounded in-memory sliding window. This is shared by all requests handled by
// this Node.js process, which is safe for a single persistent server. It does
// not coordinate across serverless invocations or multiple processes; use a
// shared Redis/Upstash store in those deployments.
const attemptsByClient = new Map<string, number[]>();

let lastSweepAt = 0;

export type LoginRateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
};

function pruneExpired(timestamps: number[], now: number) {
  const cutoff = now - loginRateLimitWindowMs;

  while (timestamps.length > 0 && timestamps[0] <= cutoff) {
    timestamps.shift();
  }
}

function sweepExpired(now: number) {
  if (now - lastSweepAt < sweepIntervalMs) return;

  lastSweepAt = now;

  attemptsByClient.forEach((timestamps, clientIp) => {
    pruneExpired(timestamps, now);
    if (timestamps.length === 0) attemptsByClient.delete(clientIp);
  });
}

export function consumeLoginAttempt(
  clientIp: string,
  now = Date.now()
): LoginRateLimitResult {
  sweepExpired(now);

  const existing = attemptsByClient.get(clientIp);
  const timestamps = existing ?? [];
  pruneExpired(timestamps, now);

  if (timestamps.length >= loginRateLimitMaxAttempts) {
    const retryAfterMs =
      timestamps[0] + loginRateLimitWindowMs - now;

    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil(retryAfterMs / 1000))
    };
  }

  timestamps.push(now);

  if (existing) {
    // Reinsert to keep Map iteration order aligned with recent activity.
    attemptsByClient.delete(clientIp);
  } else if (attemptsByClient.size >= maxTrackedClients) {
    const oldestClient = attemptsByClient.keys().next().value;
    if (oldestClient !== undefined) attemptsByClient.delete(oldestClient);
  }

  attemptsByClient.set(clientIp, timestamps);

  return {
    allowed: true,
    remaining: loginRateLimitMaxAttempts - timestamps.length,
    retryAfterSeconds: 0
  };
}

export function resetLoginAttempts(clientIp: string) {
  attemptsByClient.delete(clientIp);
}

if (
  process.env.NODE_ENV === "production" &&
  (process.env.VERCEL === "1" || process.env.AWS_LAMBDA_FUNCTION_NAME)
) {
  console.warn(
    "Admin login rate limiting uses per-process memory. Configure a shared Redis/Upstash limiter for serverless or multi-instance deployments."
  );
}
