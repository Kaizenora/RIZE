import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { readStore } from "@/lib/store";
import { AdminAiClient } from "@/components/admin/admin-ai-client";

export const dynamic = "force-dynamic";

export default function AdminAiPage() {
  const admin = getAdminSession();
  if (!admin) redirect("/admin/login");

  const store = readStore();
  const shops = store.businesses
    .filter((b) => !b.isDemo && b.status !== "deleted")
    .slice(0, 5)
    .map((b) => {
      const stats =
        b.id === "biz_chandukaka"
          ? { gens: 184, cost: 114, latency: "1.6s", regen: 4, flagged: 0, quota: 61 }
          : b.id === "biz_nakoda"
          ? { gens: 1204, cost: 181, latency: "1.9s", regen: 11, flagged: 1, quota: 92 }
          : b.id === "biz_shivaji"
          ? { gens: 482, cost: 92, latency: "1.5s", regen: 2, flagged: 0, quota: 48 }
          : b.id === "biz_glow"
          ? { gens: 96, cost: 21, latency: "1.4s", regen: 1, flagged: 0, quota: 32 }
          : { gens: 642, cost: 144, latency: "2.1s", regen: 7, flagged: 2, quota: 74 };

      return {
        id: b.id,
        name: b.name,
        capInr: b.monthlyAiCapInr,
        ...stats,
      };
    });

  return <AdminAiClient adminEmail={admin.email} shops={shops} />;
}
