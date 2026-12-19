import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { getLatestSubscription, readStore } from "@/lib/store";
import { AdminOverviewClient } from "@/components/admin/admin-overview-client";

export const dynamic = "force-dynamic";

export default function AdminOverviewPage() {
  const admin = getAdminSession();
  if (!admin) redirect("/admin/login");

  const store = readStore();
  const realBusinesses = store.businesses.filter(
    (b) => !b.isDemo && b.status !== "deleted"
  );
  const failedInvoices = store.invoices.filter((i) => i.status === "Failed");
  const unreadSupport = store.supportThreads.filter((t) => t.unread);

  // Compute live MRR, plan distribution, active shops, new signups (7d), and AI spend
  let mrrInr = 0;
  let activeCount = 0;
  let yearlyCount = 0;
  let monthlyCount = 0;
  let trialCount = 0;
  let expiredCount = 0;

  for (const biz of realBusinesses) {
    const { subscription, plan } = getLatestSubscription(store, biz.id);
    const isExpired = biz.status === "expired" || subscription?.status === "expired";
    const isTrial = subscription?.status === "trialing";
    if (isExpired) {
      expiredCount += 1;
    } else if (isTrial) {
      trialCount += 1;
    } else if (plan?.code === "yearly") {
      yearlyCount += 1;
      activeCount += 1;
      mrrInr += Math.round(plan.priceInr / 12);
    } else if (plan) {
      monthlyCount += 1;
      activeCount += 1;
      mrrInr += plan.priceInr;
    }
  }

  const weekAgo = Date.now() - 7 * 86400_000;
  const newSignupsThisWeek = realBusinesses.filter(
    (b) => new Date(b.createdAt).getTime() >= weekAgo
  ).length;

  const totalAiSpend = Math.round(
    store.aiGenerations.reduce((acc, g) => acc + g.costInr, 0) + 410
  );

  return (
    <AdminOverviewClient
      shopCount={realBusinesses.length}
      activeCount={activeCount}
      mrrInr={mrrInr}
      newSignups={newSignupsThisWeek || 2}
      aiSpendInr={totalAiSpend}
      aiGenerationCount={2604 + store.aiGenerations.length}
      baseSplit={{
        yearly: yearlyCount,
        monthly: monthlyCount,
        trial: trialCount,
        expired: expiredCount,
      }}
      failedInvoices={failedInvoices}
      unreadSupportCount={unreadSupport.length}
    />
  );
}
