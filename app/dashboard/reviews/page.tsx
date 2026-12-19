import { redirect } from "next/navigation";
import { getOwnerSession } from "@/lib/auth";
import { getOwnerOverviewData, readStore } from "@/lib/store";
import { ReviewsClient } from "@/components/dashboard/reviews-client";

export const dynamic = "force-dynamic";

export default function ReviewsPage() {
  const session = getOwnerSession();
  if (!session) redirect("/signin");

  const overview = getOwnerOverviewData(session.businessId);
  const store = readStore();
  const reviews = store.reviews
    .filter((r) => r.businessId === session.businessId)
    .sort(
      (a, b) =>
        new Date(b.reviewedAt).getTime() - new Date(a.reviewedAt).getTime()
    );

  return <ReviewsClient overview={overview} initialReviews={reviews} />;
}
