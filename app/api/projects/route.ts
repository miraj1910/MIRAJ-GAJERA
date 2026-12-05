import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/auth";
import {
  cleanupUploadedImages,
  createProject,
  getProjects,
  ProjectValidationError,
  projectInputFromRequest
} from "@/lib/projects";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json(await getProjects());
}

export async function POST(request: Request) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  let parsed: Awaited<ReturnType<typeof projectInputFromRequest>>;

  try {
    parsed = await projectInputFromRequest(request);
  } catch (error) {
    console.error("Failed to process project upload:", error);
    return NextResponse.json(
      { error: "The uploaded images could not be saved." },
      { status: 500 }
    );
  }

  const { input, errors, uploadedImages } = parsed;

  if (Object.keys(errors).length > 0) {
    await cleanupUploadedImages(uploadedImages);
    return NextResponse.json({ errors }, { status: 400 });
  }

  try {
    return NextResponse.json(await createProject(input), { status: 201 });
  } catch (error) {
    await cleanupUploadedImages(uploadedImages);

    if (error instanceof ProjectValidationError) {
      return NextResponse.json({ errors: error.errors }, { status: 400 });
    }

    console.error("Failed to create project:", error);
    return NextResponse.json(
      { error: "Could not create the project." },
      { status: 500 }
    );
  }
}
