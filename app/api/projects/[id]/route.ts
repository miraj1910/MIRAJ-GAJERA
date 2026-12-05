import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/auth";
import {
  cleanupUploadedImages,
  deleteProject,
  getProjectById,
  ProjectValidationError,
  projectInputFromRequest,
  updateProject
} from "@/lib/projects";

export const runtime = "nodejs";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { id } = await params;
  const currentProject = await getProjectById(id);

  if (!currentProject) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  let parsed: Awaited<ReturnType<typeof projectInputFromRequest>>;

  try {
    parsed = await projectInputFromRequest(request, {
      project: currentProject
    });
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
    const project = await updateProject(id, input);

    if (!project) {
      await cleanupUploadedImages(uploadedImages);
      return NextResponse.json({ error: "Project not found." }, { status: 404 });
    }

    return NextResponse.json(project);
  } catch (error) {
    await cleanupUploadedImages(uploadedImages);

    if (error instanceof ProjectValidationError) {
      return NextResponse.json({ errors: error.errors }, { status: 400 });
    }

    console.error("Failed to update project:", error);
    return NextResponse.json(
      { error: "Could not update the project." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { id } = await params;
  let deleted: boolean;

  try {
    deleted = await deleteProject(id);
  } catch (error) {
    console.error("Failed to delete project:", error);
    return NextResponse.json(
      { error: "Could not delete the project." },
      { status: 500 }
    );
  }

  if (!deleted) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
