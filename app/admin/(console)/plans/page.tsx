import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { readStore } from "@/lib/store";
import { AdminPlansClient } from "@/components/admin/admin-plans-client";

export const dynamic = "force-dynamic";

export default function AdminPlansPage() {
  const admin = getAdminSession();
  if (!admin) redirect("/admin/login");

  const store = readStore();
  return <AdminPlansClient adminEmail={admin.email} plans={store.plans} />;
}
