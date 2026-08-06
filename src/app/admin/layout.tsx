import { redirect } from "next/navigation";
import { getCurrentUser, isAdminRole } from "@/lib/auth";
import { AdminShell } from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const u = await getCurrentUser();
  if (!u || !isAdminRole(u.role)) redirect("/");

  return (
    <AdminShell user={{ id: u.id, display_name: u.display_name, role: u.role }}>{children}</AdminShell>
  );
}
