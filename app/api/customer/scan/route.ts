import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { hashIpDaily } from "@/lib/auth";
import { getBusinessBySlugOrRedirect, updateStore } from "@/lib/store";
import { syncScanToSupabase } from "@/lib/supabase-sync";

export async function POST(req: NextRequest) {
  const body = (await req.json()) as {
    slug?: string;
    sessionId?: string;
    isTest?: boolean;
  };

  const slug = (body.slug ?? "").trim();
  const sessionId = (body.sessionId ?? "").trim() || crypto.randomUUID();
  const isTest = Boolean(body.isTest);

  const { business } = getBusinessBySlugOrRedirect(slug);
  if (!business) {
    return NextResponse.json({ ok: false, error: "Shop not found" }, { status: 404 });
  }

  const ua = req.headers.get("user-agent") ?? "";
  const deviceType: "mobile" | "tablet" | "desktop" = /ipad|tablet/i.test(ua)
    ? "tablet"
    : /mobi|android|iphone/i.test(ua)
    ? "mobile"
    : "desktop";

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "0.0.0.0";
  const ipHash = hashIpDaily(ip);

  const scan = updateStore((s) => {
    const existing = s.qrScans.find(
      (q) => q.businessId === business.id && q.sessionId === sessionId
    );
    if (existing) return existing;

    const created = {
      id: `scan_${crypto.randomUUID().slice(0, 8)}`,
      businessId: business.id,
      sessionId,
      scannedAt: new Date().toISOString(),
      deviceType,
      userAgent: /iphone/i.test(ua)
        ? "iPhone · Safari"
        : /android/i.test(ua)
        ? "Android · Chrome"
        : "Browser",
      ipHash,
      isTest,
      whatHappened: "Opened, left at the star screen",
      resultBadge: "Dropped" as const,
    };
    s.qrScans.unshift(created);
    return created;
  });

  void syncScanToSupabase(scan);
  return NextResponse.json({ ok: true, scanId: scan.id, sessionId });
}
