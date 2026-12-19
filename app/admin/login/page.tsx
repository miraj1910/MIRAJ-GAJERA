import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminLoginForm } from "@/components/admin-login-form";
import { isAdminRequest } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Admin Login"
};

export default async function AdminLoginPage() {
  if (await isAdminRequest()) {
    redirect("/admin/projects");
  }

  return <AdminLoginForm />;
}
