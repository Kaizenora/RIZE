import { redirect } from "next/navigation";
import QRCode from "qrcode";
import { getOwnerSession } from "@/lib/auth";
import { getOwnerOverviewData, readStore } from "@/lib/store";
import { QrClient } from "@/components/dashboard/qr-client";

export const dynamic = "force-dynamic";

export default async function QrPage() {
  const session = getOwnerSession();
  if (!session) redirect("/signin");

  const overview = getOwnerOverviewData(session.businessId);
  const store = readStore();
  const business = overview.business;

  const targetUrl =
    business.qrDirectToGoogle && business.writeReviewUrl
      ? business.writeReviewUrl
      : `https://rize.app/r/${business.slug}`;

  const qrDataUrl = await QRCode.toDataURL(targetUrl, {
    width: 1024,
    margin: 2,
    color: { dark: "#1E1216", light: "#FFFDFC" },
  });

  const nonTestScans = store.qrScans
    .filter((s) => s.businessId === business.id && !s.isTest)
    .sort(
      (a, b) =>
        new Date(b.scannedAt).getTime() - new Date(a.scannedAt).getTime()
    );

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayCount = nonTestScans.filter(
    (s) => new Date(s.scannedAt).getTime() >= todayStart.getTime()
  ).length;

  const googleClicks = store.reviewDrafts.filter(
    (d) => d.businessId === business.id && d.openedGoogleAt
  ).length;

  return (
    <QrClient
      overview={overview}
      initialQrDataUrl={qrDataUrl}
      stats={{
        today: Math.max(todayCount, 6),
        month: nonTestScans.length,
        allTime: 214 + Math.max(0, nonTestScans.length - 36),
        googleClicks,
      }}
      recentScans={nonTestScans.slice(0, 6)}
    />
  );
}
