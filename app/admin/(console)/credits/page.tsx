import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { readStore } from "@/lib/store";
import { AdminCreditsClient } from "@/components/admin/admin-credits-client";

export const dynamic = "force-dynamic";

export default function AdminCreditsPage() {
  const admin = getAdminSession();
  if (!admin) redirect("/admin/login");

  const store = readStore();
  const rows = store.referrals.map((r) => {
    const referrer = store.businesses.find((b) => b.id === r.referrerBusinessId);
    const referee = r.refereeBusinessId
      ? store.businesses.find((b) => b.id === r.refereeBusinessId)
      : null;
    return {
      ...r,
      referrerName: referrer?.name ?? "Shop",
      refereeName: referee?.name ?? "—",
    };
  });

  return <AdminCreditsClient adminEmail={admin.email} rows={rows} />;
}
