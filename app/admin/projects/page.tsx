import type { Metadata } from "next";
import { AdminLoginForm } from "@/components/admin-login-form";
import { AdminProjectManager } from "@/components/admin-project-manager";
import { isAdminRequest } from "@/lib/auth";
import { getProjects } from "@/lib/projects";

export const metadata: Metadata = {
  title: "Project Admin"
};

export default async function AdminProjectsPage() {
  if (!(await isAdminRequest())) {
    return <AdminLoginForm />;
  }

  const projects = await getProjects();

  return <AdminProjectManager initialProjects={projects} />;
}
