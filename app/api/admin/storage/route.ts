import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/auth";
import { getProjectStorageHealth } from "@/lib/projects";

export const runtime = "nodejs";

export async function GET() {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const health = await getProjectStorageHealth();

  return NextResponse.json(health, {
    status: health.ok ? 200 : 503,
    headers: { "Cache-Control": "no-store" }
  });
}
