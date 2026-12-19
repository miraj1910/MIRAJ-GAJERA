import type { Metadata } from "next";
import { SystemProfile } from "@/components/portfolio";

export const metadata: Metadata = {
  title: "About",
  description:
    "About Miraj Gajera — a developer working across web technologies, embedded systems, and performance-focused engineering."
};

export default function AboutPage() {
  return <SystemProfile headingLevel="h1" standalone />;
}
