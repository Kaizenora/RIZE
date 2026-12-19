import { redirect } from "next/navigation";
import { getOwnerSession } from "@/lib/auth";
import {
  getCreditBalance,
  getLatestSubscription,
  getOwnerOverviewData,
  readStore,
} from "@/lib/store";
import { PlanClient } from "@/components/dashboard/plan-client";

export const dynamic = "force-dynamic";

export default function PlanPage() {
  const session = getOwnerSession();
  if (!session) redirect("/signin");

  const overview = getOwnerOverviewData(session.businessId);
  const store = readStore();
  const { subscription, plan, daysLeft } = getLatestSubscription(
    store,
    session.businessId
  );
  const credits = getCreditBalance(store, session.businessId);
  const invoices = store.invoices.filter((i) => i.businessId === session.businessId);

  return (
    <PlanClient
      overview={overview}
      subscription={subscription}
      currentPlan={plan}
      daysLeft={daysLeft}
      plans={store.plans.filter((p) => p.active)}
      credits={credits}
      initialInvoices={invoices}
      razorpayConfigured={Boolean(process.env.RAZORPAY_KEY_ID)}
      upiId={process.env.NEXT_PUBLIC_UPI_ID || "rize@icici"}
    />
  );
}
