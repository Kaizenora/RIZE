import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { readStore } from "@/lib/store";
import { AdminSettingsClient } from "@/components/admin/admin-settings-client";

export const dynamic = "force-dynamic";

export default function AdminSettingsPage() {
  const admin = getAdminSession();
  if (!admin) redirect("/admin/login");

  const store = readStore();
  return (
    <AdminSettingsClient
      adminEmail={admin.email}
      team={store.adminTeam}
      flags={store.featureFlags}
      shops={store.businesses
        .filter((b) => !b.isDemo && b.status !== "deleted")
        .map((b) => ({ id: b.id, name: b.name }))}
    />
  );
}
