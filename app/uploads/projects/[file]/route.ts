import { promises as fs } from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { projectUploadDir } from "@/lib/project-storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const contentTypes: Record<string, string> = {
  gif: "image/gif",
  jpeg: "image/jpeg",
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp"
};

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ file: string }> }
) {
  const { file } = await params;

  if (!/^[a-z0-9][a-z0-9._-]*$/i.test(file) || file.includes("..")) {
    return new NextResponse("Not found", { status: 404 });
  }

  const filePath = path.join(projectUploadDir, file);
  const extension = path.extname(file).slice(1).toLowerCase();
  const contentType = contentTypes[extension];

  if (!contentType) {
    return new NextResponse("Not found", { status: 404 });
  }

  try {
    const data = await fs.readFile(filePath);

    return new NextResponse(new Uint8Array(data), {
      headers: {
        "Cache-Control": "public, max-age=31536000, immutable",
        "Content-Type": contentType
      }
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
