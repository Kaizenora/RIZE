import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { readStore } from "@/lib/store";
import { AdminSupportClient } from "@/components/admin/admin-support-client";

export const dynamic = "force-dynamic";

export default function AdminSupportPage() {
  const admin = getAdminSession();
  if (!admin) redirect("/admin/login");

  const store = readStore();
  return <AdminSupportClient adminEmail={admin.email} threads={store.supportThreads} />;
}
