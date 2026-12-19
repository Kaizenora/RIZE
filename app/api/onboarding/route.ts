import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getOwnerSession } from "@/lib/auth";
import { generateUniqueSlug, readStore, updateStore } from "@/lib/store";
import { getChipsForCategory } from "@/lib/format";
import { resolveGoogleMapsUrl } from "@/lib/maps";

export async function GET() {
  const session = getOwnerSession();
  const store = readStore();
  const business = session
    ? store.businesses.find((b) => b.id === session.businessId)
    : store.businesses.find((b) => b.id === "biz_chandukaka");

  if (!business) {
    return NextResponse.json({ ok: false, error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({
    ok: true,
    business,
    signedInEmail: session?.email ?? business.contactEmail,
  });
}

export async function PATCH(req: NextRequest) {
  const session = getOwnerSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Sign in required." }, { status: 401 });
  }

  const body = (await req.json()) as {
    step: 2 | 3 | 4;
    shopName?: string;
    category?: string;
    yearsAtShop?: number;
    address?: string;
    city?: string;
    logoUrl?: string | null;
    googleMapsUrl?: string;
    manualWriteReviewUrl?: string;
    action?: "resolve" | "confirm" | "activate";
  };

  if (body.step === 2) {
    const shopName = (body.shopName ?? "").trim();
    const category = (body.category ?? "other").trim();
    const address = (body.address ?? "").trim();
    const yearsAtShop =
      typeof body.yearsAtShop === "number" && !Number.isNaN(body.yearsAtShop)
        ? body.yearsAtShop
        : null;

    if (shopName.length < 2 || shopName.length > 60) {
      return NextResponse.json(
        { ok: false, error: "Shop name must be between 2 and 60 characters." },
        { status: 400 }
      );
    }
    if (!address) {
      return NextResponse.json(
        { ok: false, error: "Enter the shop address." },
        { status: 400 }
      );
    }

    const updated = updateStore((s) => {
      const biz = s.businesses.find((b) => b.id === session.businessId);
      if (!biz) return null;
      const oldName = biz.name;
      biz.name = shopName;
      biz.category = category;
      biz.address = address;
      biz.city =
        (body.city ?? "").trim() ||
        address.split(",").pop()?.trim().replace(/\d+/g, "").trim() ||
        biz.city ||
        "Pune";
      biz.yearsAtShop = yearsAtShop;
      if (body.logoUrl !== undefined) {
        biz.logoUrl = body.logoUrl;
      }
      if (oldName.endsWith("'s Shop") && biz.status === "draft") {
        biz.slug = generateUniqueSlug(s, shopName);
      }
      biz.updatedAt = new Date().toISOString();

      // Re-seed category chips
      s.chips = s.chips.filter((c) => c.businessId !== biz.id);
      getChipsForCategory(category).forEach((c, idx) => {
        s.chips.push({
          id: `chip_${biz.id}_${idx + 1}`,
          businessId: biz.id,
          label: c.label,
          sentiment: c.sentiment,
          position: idx,
        });
      });
      return biz;
    });

    return NextResponse.json({ ok: true, business: updated });
  }

  if (body.step === 3) {
    const store = readStore();
    const biz = store.businesses.find((b) => b.id === session.businessId);
    if (!biz) {
      return NextResponse.json({ ok: false, error: "Business not found" }, { status: 404 });
    }

    const inputUrl = (body.manualWriteReviewUrl || body.googleMapsUrl || "").trim();
    const resolved = await resolveGoogleMapsUrl(
      inputUrl,
      biz.name,
      biz.address ?? undefined
    );

    if (!resolved.ok) {
      return NextResponse.json(
        { ok: false, error: resolved.error },
        { status: 400 }
      );
    }

    // Duplicate shop check on google_place_id
    const duplicate = store.businesses.find(
      (b) =>
        b.id !== biz.id &&
        b.googlePlaceId &&
        resolved.placeId &&
        b.googlePlaceId === resolved.placeId &&
        b.status !== "deleted"
    );
    if (duplicate) {
      return NextResponse.json(
        {
          ok: false,
          error: `This shop is already set up at /r/${duplicate.slug}. Contact support to merge accounts.`,
        },
        { status: 409 }
      );
    }

    const updated = updateStore((s) => {
      const target = s.businesses.find((b) => b.id === session.businessId);
      if (!target) return null;
      target.googleMapsUrl = inputUrl;
      target.googlePlaceId = resolved.placeId;
      target.writeReviewUrl = resolved.writeReviewUrl;
      target.resolvedPlace = resolved.resolvedPlace;
      if (resolved.resolvedAddress && !target.address) {
        target.address = resolved.resolvedAddress;
      }
      target.updatedAt = new Date().toISOString();
      return target;
    });

    return NextResponse.json({
      ok: true,
      resolved,
      business: updated,
    });
  }

  if (body.step === 4) {
    const updated = updateStore((s) => {
      const biz = s.businesses.find((b) => b.id === session.businessId);
      if (!biz) return null;
      biz.status = "active";
      biz.updatedAt = new Date().toISOString();

      const hasSub = s.subscriptions.some((sub) => sub.businessId === biz.id);
      if (!hasSub) {
        const monthlyPlan = s.plans.find((p) => p.code === "monthly") ?? s.plans[0];
        const now = Date.now();
        s.subscriptions.push({
          id: `sub_${crypto.randomUUID().slice(0, 8)}`,
          businessId: biz.id,
          planId: monthlyPlan.id,
          status: "trialing",
          startedAt: new Date(now).toISOString(),
          endsAt: new Date(now + 14 * 86400_000).toISOString(),
          amountInr: 0,
          creditUsedInr: 0,
          paymentRef: null,
          paymentMode: "admin",
          createdBy: session.userId,
          createdAt: new Date(now).toISOString(),
        });
      }
      return biz;
    });

    return NextResponse.json({ ok: true, business: updated });
  }

  return NextResponse.json({ ok: false, error: "Invalid step" }, { status: 400 });
}
