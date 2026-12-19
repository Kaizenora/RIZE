import { redirect } from "next/navigation";
import { getOwnerSession } from "@/lib/auth";
import { getOwnerOverviewData } from "@/lib/store";
import { DashboardOverviewClient } from "@/components/dashboard/overview-client";

export const dynamic = "force-dynamic";

export default function DashboardOverviewPage() {
  const session = getOwnerSession();
  if (!session) {
    redirect("/signin");
  }
  const data = getOwnerOverviewData(session.businessId);
  return <DashboardOverviewClient data={data} />;
}
