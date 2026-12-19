import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  generateUniqueReferralCode,
  generateUniqueSlug,
  readStore,
  updateStore,
} from "@/lib/store";
import { hashPassword, setOwnerSessionCookie } from "@/lib/auth";
import { getChipsForCategory } from "@/lib/format";

export async function POST(req: NextRequest) {
  const body = (await req.json()) as {
    name?: string;
    mobile?: string;
    email?: string;
    password?: string;
    referralCode?: string;
  };

  const ownerName = (body.name ?? "").trim();
  const contactPhone = (body.mobile ?? "").trim() || null;
  const email = (body.email ?? "").trim().toLowerCase();
  const password = body.password ?? "";
  const refCode = (body.referralCode ?? "").trim().toUpperCase();

  if (!ownerName || ownerName.length < 2) {
    return NextResponse.json(
      { ok: false, error: "Enter your name (at least 2 characters)." },
      { status: 400 }
    );
  }
  if (!email || !email.includes("@")) {
    return NextResponse.json(
      { ok: false, error: "Enter a valid work email." },
      { status: 400 }
    );
  }
  if (password.length < 8) {
    return NextResponse.json(
      { ok: false, error: "Password must be at least 8 characters." },
      { status: 400 }
    );
  }

  const store = readStore();
  if (store.users.some((u) => u.email.toLowerCase() === email)) {
    return NextResponse.json(
      { ok: false, error: "An account with this email already exists. Sign in instead." },
      { status: 409 }
    );
  }

  const userId = `usr_${crypto.randomUUID().slice(0, 8)}`;
  const businessId = `biz_${crypto.randomUUID().slice(0, 8)}`;

  updateStore((s) => {
    const referrer = refCode
      ? s.businesses.find((b) => b.referralCode.toUpperCase() === refCode)
      : undefined;

    const slug = generateUniqueSlug(s, `${ownerName}-shop`);
    const ownRefCode = generateUniqueReferralCode(s, ownerName);
    const nowIso = new Date().toISOString();

    s.businesses.push({
      id: businessId,
      slug,
      name: `${ownerName}'s Shop`,
      ownerName,
      contactEmail: email,
      contactPhone,
      city: null,
      address: null,
      category: "jewellery",
      yearsAtShop: null,
      logoUrl: null,
      googleMapsUrl: null,
      googlePlaceId: null,
      writeReviewUrl: null,
      resolvedPlace: null,
      replyTone: "friendly",
      replyLanguage: "english",
      aboutBusiness: null,
      autoReplyMode: "off",
      gateMode: true,
      status: "draft",
      referralCode: ownRefCode,
      referredBy: referrer?.id ?? null,
      qrDirectToGoogle: false,
      isDemo: false,
      monthlyAiCapInr: 250,
      createdAt: nowIso,
      updatedAt: nowIso,
    });

    s.users.push({
      id: userId,
      email,
      passwordHash: hashPassword(password),
      emailVerified: false,
      businessId,
      role: "owner",
      isSuperAdmin: false,
      twoFactorEnabled: false,
      createdAt: nowIso,
    });

    const defaults = getChipsForCategory("jewellery");
    defaults.forEach((c, idx) => {
      s.chips.push({
        id: `chip_${businessId}_${idx + 1}`,
        businessId,
        label: c.label,
        sentiment: c.sentiment,
        position: idx,
      });
    });

    if (referrer) {
      s.referrals.push({
        id: `ref_${crypto.randomUUID().slice(0, 8)}`,
        referrerBusinessId: referrer.id,
        refereeBusinessId: businessId,
        code: referrer.referralCode,
        status: "pending",
        creditPercent: 24,
        creditAmountInr: null,
        convertedAt: null,
        createdAt: nowIso,
      });
    }
  });

  await setOwnerSessionCookie({
    userId,
    businessId,
    email,
    isSuperAdmin: false,
  });

  return NextResponse.json({
    ok: true,
    redirectTo: "/onboarding",
  });
}
