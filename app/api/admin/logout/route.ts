import { NextResponse } from "next/server";
import { clearAdminCookie, revokeCurrentSession } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST() {
  try {
    await revokeCurrentSession();
  } catch {
    // Revocation storage may be unavailable (for example on a read-only
    // serverless filesystem). Still clear the browser cookie so the local
    // session ends. The token remains invalid after its TTL and is invalidated
    // by rotating ADMIN_PASSWORD or ADMIN_SESSION_SECRET.
    console.error("Admin session revocation could not be persisted.");
  }

  const response = NextResponse.json({ ok: true });
  clearAdminCookie(response);
  return response;
}
