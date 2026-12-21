import type { Metadata } from "next";
import { RepositoryTabs } from "@/components/portfolio";
import { getProjects } from "@/lib/projects";

// Project data is read from a JSON file. Render per request so the listing
// reflects the current file contents.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Projects",
  description:
    "Selected web and embedded systems projects by Miraj Gajera."
};

export default async function ProjectsPage() {
  const projects = await getProjects();

  return <RepositoryTabs projects={projects} />;
}
