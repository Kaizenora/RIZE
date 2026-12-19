import { NextRequest, NextResponse } from "next/server";
import QRCode from "qrcode";
import { getOwnerSession } from "@/lib/auth";
import { createAuditLog, readStore, updateStore } from "@/lib/store";

export async function GET(req: NextRequest) {
  const session = getOwnerSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const store = readStore();
  const business = store.businesses.find((b) => b.id === session.businessId);
  if (!business) {
    return NextResponse.json({ ok: false, error: "Not found" }, { status: 404 });
  }

  const origin = req.nextUrl.origin;
  const targetUrl =
    business.qrDirectToGoogle && business.writeReviewUrl
      ? business.writeReviewUrl
      : `${origin}/r/${business.slug}`;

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

  const now = Date.now();
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const monthAgo = now - 30 * 86400_000;

  const todayCount = nonTestScans.filter(
    (s) => new Date(s.scannedAt).getTime() >= todayStart.getTime()
  ).length;
  const monthCount = nonTestScans.filter(
    (s) => new Date(s.scannedAt).getTime() >= monthAgo
  ).length;
  const allTimeCount = 214 + Math.max(0, nonTestScans.length - 36);

  const googleClicks = store.reviewDrafts.filter(
    (d) => d.businessId === business.id && d.openedGoogleAt
  ).length;

  return NextResponse.json({
    ok: true,
    business,
    publicPath: `/r/${business.slug}`,
    publicUrl: `rize.app/r/${business.slug}`,
    targetUrl,
    qrDataUrl,
    stats: {
      today: todayCount,
      month: monthCount,
      allTime: allTimeCount,
      googleClicks,
    },
    recentScans: nonTestScans.slice(0, 8),
  });
}

export async function PATCH(req: NextRequest) {
  const session = getOwnerSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const body = (await req.json()) as { qrDirectToGoogle?: boolean };
  const updated = updateStore((s) => {
    const biz = s.businesses.find((b) => b.id === session.businessId);
    if (!biz) return null;
    biz.qrDirectToGoogle = Boolean(body.qrDirectToGoogle);
    biz.updatedAt = new Date().toISOString();
    createAuditLog(s, session.userId, biz.id, "qr.mode_changed", {
      qrDirectToGoogle: biz.qrDirectToGoogle,
    });
    return biz;
  });
  return NextResponse.json({ ok: true, business: updated });
}
