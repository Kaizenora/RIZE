import { notFound, redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import {
  getCreditBalance,
  getLatestSubscription,
  readStore,
} from "@/lib/store";
import { BusinessDetailClient } from "@/components/admin/business-detail-client";

export const dynamic = "force-dynamic";

export default function AdminBusinessDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const admin = getAdminSession();
  if (!admin) redirect("/admin/login");

  const store = readStore();
  const business = store.businesses.find((b) => b.id === params.id);
  if (!business) notFound();

  const { subscription, plan, daysLeft } = getLatestSubscription(
    store,
    business.id
  );
  const credits = getCreditBalance(store, business.id);
  const invoices = store.invoices.filter((i) => i.businessId === business.id);
  const notes = store.accountNotes.filter((n) => n.businessId === business.id);
  const unseenFeedback = store.feedback.filter(
    (f) => f.businessId === business.id && f.status === "unseen"
  ).length;

  return (
    <BusinessDetailClient
      adminEmail={admin.email}
      business={business}
      planName={plan?.name ?? "Yearly"}
      planPrice={plan?.priceInr ?? 3000}
      daysLeft={daysLeft}
      subscriptionStarted={subscription?.startedAt ?? business.createdAt}
      credits={credits}
      invoices={invoices}
      notes={notes}
      unseenFeedback={unseenFeedback}
    />
  );
}
