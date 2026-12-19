import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { getLatestSubscription, readStore } from "@/lib/store";
import { BusinessesClient } from "@/components/admin/businesses-client";

export const dynamic = "force-dynamic";

export default function AdminBusinessesPage() {
  const admin = getAdminSession();
  if (!admin) redirect("/admin/login");

  const store = readStore();
  // Exclude demo businesses from admin counts & lists (M6 requirement)
  const rows = store.businesses
    .filter((b) => !b.isDemo && b.status !== "deleted")
    .map((b) => {
      const { subscription, plan, daysLeft } = getLatestSubscription(store, b.id);
      const scans =
        b.id === "biz_chandukaka"
          ? 214
          : b.id === "biz_nakoda"
          ? 1204
          : b.id === "biz_shivaji"
          ? 482
          : b.id === "biz_glow"
          ? 96
          : b.id === "biz_maruti"
          ? 640
          : b.id === "biz_samarth"
          ? 34
          : b.id === "biz_kirti"
          ? 158
          : 312;
      const ratings =
        b.id === "biz_chandukaka"
          ? 15
          : b.id === "biz_nakoda"
          ? 84
          : b.id === "biz_shivaji"
          ? 41
          : b.id === "biz_glow"
          ? 12
          : b.id === "biz_maruti"
          ? 27
          : b.id === "biz_samarth"
          ? 4
          : b.id === "biz_kirti"
          ? 19
          : 24;
      const unseen = store.feedback.filter(
        (f) => f.businessId === b.id && f.status === "unseen"
      ).length;
      const planLabel =
        b.status === "expired" || subscription?.status === "expired"
          ? "Expired"
          : subscription?.status === "trialing"
          ? "Trial"
          : plan?.name ?? "Monthly";
      const paid =
        planLabel === "Yearly" ? 3000 : planLabel === "Monthly" ? 300 : 0;

      return {
        business: b,
        planLabel,
        daysLeft,
        scans,
        ratings,
        unseen,
        paid,
      };
    });

  return <BusinessesClient adminEmail={admin.email} rows={rows} />;
}
