import type { Metadata } from "next";
import { RepositoryTabs } from "@/components/portfolio";
import { getProjects } from "@/lib/projects";

// Project data is a JSON file mutated at runtime. Render per request so the
// listing never serves a build-time snapshot.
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
