import { redirect } from "next/navigation";
import { getOwnerSession } from "@/lib/auth";
import { getOwnerOverviewData, readStore } from "@/lib/store";
import { FeedbackClient } from "@/components/dashboard/feedback-client";

export const dynamic = "force-dynamic";

export default function FeedbackPage() {
  const session = getOwnerSession();
  if (!session) redirect("/signin");

  const overview = getOwnerOverviewData(session.businessId);
  const store = readStore();
  const feedback = store.feedback
    .filter((f) => f.businessId === session.businessId)
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

  return <FeedbackClient overview={overview} initialFeedback={feedback} />;
}
