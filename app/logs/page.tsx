import type { Metadata } from "next";
import { ContactCta } from "@/components/portfolio";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Get in touch with Miraj Gajera about software, embedded systems, or a collaboration."
};

export default function LogsPage() {
  return <ContactCta />;
}
