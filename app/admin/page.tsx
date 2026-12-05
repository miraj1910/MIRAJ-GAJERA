import { AdminLoginForm } from "@/components/admin-login-form";
import { isAdminRequest } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function AdminPage() {
  if (!(await isAdminRequest())) {
    return <AdminLoginForm />;
  }

  redirect("/admin/projects");
}
