import { redirect } from "next/navigation";
import { getOwnerSession } from "@/lib/auth";
import { getOwnerOverviewData } from "@/lib/store";
import { SettingsClient } from "@/components/dashboard/settings-client";

export const dynamic = "force-dynamic";

export default function SettingsPage() {
  const session = getOwnerSession();
  if (!session) redirect("/signin");

  const overview = getOwnerOverviewData(session.businessId);
  return <SettingsClient overview={overview} />;
}
