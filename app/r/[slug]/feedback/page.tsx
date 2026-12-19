import { redirect } from "next/navigation";
import { getBusinessBySlugOrRedirect } from "@/lib/store";
import { CustomerFeedbackClient } from "@/components/customer/customer-feedback-client";

export const dynamic = "force-dynamic";

export default function CustomerFeedbackPage({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: { rating?: string; scanId?: string; draftId?: string };
}) {
  const { business, redirectToSlug } = getBusinessBySlugOrRedirect(params.slug);
  if (redirectToSlug) {
    redirect(`/r/${redirectToSlug}/feedback`);
  }

  if (!business) {
    return (
      <div className="min-h-screen bg-bg text-fg flex items-center justify-center p-6">
        <div className="w-full max-w-[390px] rounded-phone border border-border bg-surface p-8 text-center shadow-card">
          <p className="text-[18px] font-semibold">This review page is not active right now.</p>
        </div>
      </div>
    );
  }

  const parsedRating = Number(searchParams.rating ?? 2);
  const rating =
    Number.isFinite(parsedRating) && parsedRating >= 1 && parsedRating <= 3
      ? Math.round(parsedRating)
      : 2;

  return (
    <CustomerFeedbackClient
      slug={business.slug}
      businessName={business.name}
      initialRating={rating}
      scanId={searchParams.scanId ?? null}
      draftId={searchParams.draftId ?? null}
    />
  );
}
