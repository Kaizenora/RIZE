import { redirect } from "next/navigation";
import { getOwnerSession } from "@/lib/auth";
import { getOwnerOverviewData, readStore } from "@/lib/store";
import { PersistentShell } from "@/components/persistent-shell";

export const dynamic = "force-dynamic";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = getOwnerSession();
  if (!session) redirect("/signin");

  const overview = getOwnerOverviewData(session.businessId);
  const store = readStore();
  const needReplyCount = store.reviews.filter(
    (r) =>
      r.businessId === session.businessId &&
      (r.replyState === "none" || r.replyState === "flagged")
  ).length;

  return (
    <PersistentShell
      meta={{
        mode: "owner",
        shopName: overview.business.name,
        ownerName: overview.business.ownerName,
        ownerEmail: overview.business.contactEmail,
        logoUrl: overview.business.logoUrl,
        slug: overview.business.slug,
        unseenCount: overview.unseenFeedbackCount,
        needReplyCount,
        unreadSupportCount: 0,
        oldestFeedbackLabel: "Oldest is 3 hours old",
        planLabel: `${overview.plan?.name ?? "Yearly"} plan`,
        daysLeft: overview.daysLeft,
        canAccessAdmin: session.isSuperAdmin,
      }}
    >
      {children}
    </PersistentShell>
  );
}
