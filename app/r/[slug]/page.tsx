import { redirect } from "next/navigation";
import { getBusinessBySlugOrRedirect, readStore } from "@/lib/store";
import { CustomerRatingClient } from "@/components/customer/customer-rating-client";

export const dynamic = "force-dynamic";

export default function CustomerPage({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: { test?: string };
}) {
  const { business, redirectToSlug } = getBusinessBySlugOrRedirect(params.slug);

  if (redirectToSlug) {
    redirect(`/r/${redirectToSlug}`);
  }

  if (!business) {
    return (
      <div className="min-h-screen bg-bg text-fg flex items-center justify-center p-6">
        <div className="w-full max-w-[390px] rounded-phone border border-border bg-surface p-8 text-center shadow-card">
          <p className="text-[18px] font-semibold">This review page is not active right now.</p>
          <p className="mt-2 text-small text-fg-2">
            Check the web address or scan the QR card on the counter again.
          </p>
        </div>
      </div>
    );
  }

  if (business.status === "paused" || business.status === "expired") {
    return (
      <div className="min-h-screen bg-bg text-fg flex items-center justify-center p-6">
        <div className="w-full max-w-[390px] rounded-phone border border-border bg-surface p-8 text-center shadow-card">
          <p className="text-[18px] font-semibold">{business.name}</p>
          <p className="mt-2 text-small text-fg-2">
            This review page is paused right now.
          </p>
        </div>
      </div>
    );
  }

  if (business.qrDirectToGoogle && business.writeReviewUrl) {
    redirect(business.writeReviewUrl);
  }

  const store = readStore();
  const chips = store.chips
    .filter((c) => c.businessId === business.id)
    .sort((a, b) => a.position - b.position)
    .filter((c) => c.sentiment === "positive")
    .slice(0, 6)
    .map((c) => c.label);

  return (
    <CustomerRatingClient
      business={{
        id: business.id,
        slug: business.slug,
        name: business.name,
        city: business.city ?? "Pune",
        address: business.address,
        logoUrl: business.logoUrl,
        replyLanguage: business.replyLanguage,
        writeReviewUrl: business.writeReviewUrl,
      }}
      chips={chips}
      isTest={searchParams.test === "1"}
    />
  );
}
