import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { readStore } from "@/lib/store";
import { AdminPaymentsClient } from "@/components/admin/admin-payments-client";

export const dynamic = "force-dynamic";

export default function AdminPaymentsPage() {
  const admin = getAdminSession();
  if (!admin) redirect("/admin/login");

  const store = readStore();
  return <AdminPaymentsClient adminEmail={admin.email} invoices={store.invoices} />;
}
