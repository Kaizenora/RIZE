import { NextRequest, NextResponse } from "next/server";
import { getOwnerSession } from "@/lib/auth";
import { createAuditLog, readStore, updateStore } from "@/lib/store";
import { resolveGoogleMapsUrl } from "@/lib/maps";
import { slugifyShopName } from "@/lib/format";
import type { ReplyLanguage, ReplyTone } from "@/lib/types";

export async function GET() {
  const session = getOwnerSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const store = readStore();
  const business = store.businesses.find((b) => b.id === session.businessId);
  const user = store.users.find((u) => u.id === session.userId);
  if (!business) {
    return NextResponse.json({ ok: false, error: "Not found" }, { status: 404 });
  }
  return NextResponse.json({
    ok: true,
    business,
    emailVerified: user?.emailVerified ?? true,
  });
}

export async function PATCH(req: NextRequest) {
  const session = getOwnerSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json()) as {
    block: "account" | "reply_prefs" | "maps_link" | "profile";
    contactEmail?: string;
    replyTone?: ReplyTone;
    replyLanguage?: ReplyLanguage;
    aboutBusiness?: string;
    googleMapsUrl?: string;
    shopName?: string;
    ownerName?: string;
    contactPhone?: string;
    address?: string;
    category?: string;
    slug?: string;
    logoUrl?: string | null;
  };

  if (body.block === "account") {
    const email = (body.contactEmail ?? "").trim().toLowerCase();
    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { ok: false, error: "Enter a valid email address." },
        { status: 400 }
      );
    }
    const updated = updateStore((s) => {
      const biz = s.businesses.find((b) => b.id === session.businessId);
      if (!biz) return null;
      biz.contactEmail = email;
      biz.updatedAt = new Date().toISOString();
      createAuditLog(s, session.userId, biz.id, "settings.account_saved", { email });
      return biz;
    });
    return NextResponse.json({
      ok: true,
      business: updated,
      message: "Confirmation sent to the new address. Existing sign-in stays active until confirmed.",
    });
  }

  if (body.block === "reply_prefs") {
    const about = (body.aboutBusiness ?? "").slice(0, 1000);
    if ((body.aboutBusiness ?? "").length > 1000) {
      return NextResponse.json(
        { ok: false, error: "About your business cannot exceed 1,000 characters." },
        { status: 400 }
      );
    }
    const updated = updateStore((s) => {
      const biz = s.businesses.find((b) => b.id === session.businessId);
      if (!biz) return null;
      biz.replyTone = body.replyTone ?? biz.replyTone;
      biz.replyLanguage = body.replyLanguage ?? biz.replyLanguage;
      biz.aboutBusiness = about;
      biz.updatedAt = new Date().toISOString();
      createAuditLog(s, session.userId, biz.id, "settings.reply_prefs_saved", {
        tone: biz.replyTone,
        language: biz.replyLanguage,
      });
      return biz;
    });
    return NextResponse.json({ ok: true, business: updated });
  }

  if (body.block === "maps_link") {
    const store = readStore();
    const biz = store.businesses.find((b) => b.id === session.businessId);
    if (!biz) {
      return NextResponse.json({ ok: false, error: "Not found" }, { status: 404 });
    }
    const url = (body.googleMapsUrl ?? "").trim();
    const resolved = await resolveGoogleMapsUrl(
      url,
      biz.name,
      biz.address ?? undefined
    );
    if (!resolved.ok) {
      return NextResponse.json({ ok: false, error: resolved.error }, { status: 400 });
    }

    const nameMismatchWarning =
      resolved.resolvedPlace &&
      !resolved.resolvedPlace.toLowerCase().includes(biz.name.toLowerCase().split(" ")[0]);

    const updated = updateStore((s) => {
      const target = s.businesses.find((b) => b.id === session.businessId);
      if (!target) return null;
      target.googleMapsUrl = url;
      target.googlePlaceId = resolved.placeId;
      target.writeReviewUrl = resolved.writeReviewUrl;
      target.resolvedPlace = resolved.resolvedPlace;
      target.updatedAt = new Date().toISOString();
      createAuditLog(s, session.userId, target.id, "settings.maps_saved", {
        placeId: resolved.placeId,
      });
      return target;
    });

    return NextResponse.json({
      ok: true,
      business: updated,
      resolved,
      warning: nameMismatchWarning
        ? `Resolved place "${resolved.resolvedPlace}" does not match "${biz.name}". Verify before printing your QR.`
        : null,
    });
  }

  if (body.block === "profile") {
    const shopName = (body.shopName ?? "").trim();
    const ownerName = (body.ownerName ?? "").trim();
    if (shopName.length < 2 || shopName.length > 60) {
      return NextResponse.json(
        { ok: false, error: "Shop name must be between 2 and 60 characters." },
        { status: 400 }
      );
    }

    const desiredSlug = body.slug ? slugifyShopName(body.slug) : undefined;
    const store = readStore();
    if (
      desiredSlug &&
      store.businesses.some(
        (b) => b.slug === desiredSlug && b.id !== session.businessId
      )
    ) {
      return NextResponse.json(
        { ok: false, error: "That page link is already taken by another shop." },
        { status: 409 }
      );
    }

    const updated = updateStore((s) => {
      const biz = s.businesses.find((b) => b.id === session.businessId);
      if (!biz) return null;
      if (desiredSlug && desiredSlug !== biz.slug) {
        s.slugRedirects = s.slugRedirects.filter((r) => r.oldSlug !== biz.slug);
        s.slugRedirects.push({
          oldSlug: biz.slug,
          businessId: biz.id,
          expiresAt: new Date(Date.now() + 90 * 86400_000).toISOString(),
        });
        biz.slug = desiredSlug;
      }
      biz.name = shopName;
      if (ownerName) biz.ownerName = ownerName;
      if (body.contactPhone !== undefined) biz.contactPhone = body.contactPhone.trim() || null;
      if (body.address !== undefined) biz.address = body.address.trim() || null;
      if (body.category !== undefined) biz.category = body.category;
      if (body.logoUrl !== undefined) biz.logoUrl = body.logoUrl;
      biz.updatedAt = new Date().toISOString();
      createAuditLog(s, session.userId, biz.id, "settings.profile_saved", {
        slug: biz.slug,
      });
      return biz;
    });

    return NextResponse.json({ ok: true, business: updated });
  }

  return NextResponse.json({ ok: false, error: "Unknown block" }, { status: 400 });
}
