import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAdminSession, setOwnerSessionCookie } from "@/lib/auth";
import {
  createAuditLog,
  generateUniqueReferralCode,
  generateUniqueSlug,
  readStore,
  updateStore,
} from "@/lib/store";
import { formatIndianDate, getChipsForCategory } from "@/lib/format";

export async function POST(req: NextRequest) {
  const admin = getAdminSession();
  if (!admin || !admin.isSuperAdmin) {
    return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
  }

  const body = (await req.json()) as {
    action:
      | "add_business"
      | "pause_business"
      | "suspend_business"
      | "resume_business"
      | "reset_qr"
      | "add_credit"
      | "change_plan"
      | "add_note"
      | "impersonate"
      | "retry_payment"
      | "mark_invoice_paid"
      | "issue_refund"
      | "issue_referral_credit"
      | "reply_support"
      | "resolve_support"
      | "toggle_flag"
      | "update_ai_cap"
      | "update_plan_price"
      | "delete_shop";
    businessId?: string;
    name?: string;
    ownerName?: string;
    email?: string;
    city?: string;
    category?: string;
    planCode?: "monthly" | "yearly" | "yearly_multi";
    amountInr?: number;
    note?: string;
    invoiceId?: string;
    threadId?: string;
    flagKey?: string;
    secondOwnerEmail?: string;
    days?: number;
  };

  const nowIso = new Date().toISOString();

  if (body.action === "add_business") {
    const name = (body.name ?? "").trim();
    const ownerName = (body.ownerName ?? "").trim() || "Owner";
    const email = (body.email ?? "").trim().toLowerCase();
    const city = (body.city ?? "").trim() || "Pune";
    const category = (body.category ?? "other").trim();
    if (!name || !email) {
      return NextResponse.json(
        { ok: false, error: "Shop name and email are required." },
        { status: 400 }
      );
    }

    const created = updateStore((s) => {
      const id = `biz_${crypto.randomUUID().slice(0, 8)}`;
      const biz = {
        id,
        slug: generateUniqueSlug(s, name),
        name,
        ownerName,
        contactEmail: email,
        contactPhone: null,
        city,
        address: city,
        category,
        yearsAtShop: 1,
        logoUrl: null,
        googleMapsUrl: null,
        googlePlaceId: null,
        writeReviewUrl: null,
        resolvedPlace: name,
        replyTone: "friendly" as const,
        replyLanguage: "english" as const,
        aboutBusiness: null,
        autoReplyMode: "off" as const,
        gateMode: true,
        status: "active" as const,
        referralCode: generateUniqueReferralCode(s, name),
        referredBy: null,
        qrDirectToGoogle: false,
        isDemo: false,
        monthlyAiCapInr: 250,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      s.businesses.unshift(biz);
      getChipsForCategory(category).forEach((c, idx) => {
        s.chips.push({
          id: `chip_${id}_${idx + 1}`,
          businessId: id,
          label: c.label,
          sentiment: c.sentiment,
          position: idx,
        });
      });
      const plan = s.plans.find((p) => p.code === (body.planCode ?? "monthly")) ?? s.plans[0];
      s.subscriptions.unshift({
        id: `sub_${crypto.randomUUID().slice(0, 8)}`,
        businessId: id,
        planId: plan.id,
        status: "trialing",
        startedAt: nowIso,
        endsAt: new Date(Date.now() + 14 * 86400_000).toISOString(),
        amountInr: 0,
        creditUsedInr: 0,
        paymentRef: null,
        paymentMode: "admin",
        createdBy: admin.userId,
        createdAt: nowIso,
      });
      createAuditLog(s, admin.userId, id, "admin.business_created", { name });
      return biz;
    });
    return NextResponse.json({ ok: true, business: created });
  }

  if (body.action === "impersonate" && body.businessId) {
    const store = readStore();
    const biz = store.businesses.find((b) => b.id === body.businessId);
    if (!biz) return NextResponse.json({ ok: false, error: "Not found" }, { status: 404 });
    await setOwnerSessionCookie({
      userId: admin.userId,
      businessId: biz.id,
      email: biz.contactEmail,
      isSuperAdmin: true,
    });
    return NextResponse.json({ ok: true, redirectTo: "/dashboard" });
  }

  if (body.action === "pause_business" && body.businessId) {
    updateStore((s) => {
      const biz = s.businesses.find((b) => b.id === body.businessId);
      if (biz) {
        biz.status = "paused";
        biz.updatedAt = nowIso;
        createAuditLog(s, admin.userId, biz.id, "admin.business_paused", {});
      }
    });
    return NextResponse.json({ ok: true });
  }

  if (body.action === "suspend_business" && body.businessId) {
    updateStore((s) => {
      const biz = s.businesses.find((b) => b.id === body.businessId);
      if (biz) {
        biz.status = "expired";
        biz.updatedAt = nowIso;
        createAuditLog(s, admin.userId, biz.id, "admin.business_suspended", {});
      }
    });
    return NextResponse.json({ ok: true });
  }

  if (body.action === "resume_business" && body.businessId) {
    updateStore((s) => {
      const biz = s.businesses.find((b) => b.id === body.businessId);
      if (biz) {
        biz.status = "active";
        biz.updatedAt = nowIso;
        createAuditLog(s, admin.userId, biz.id, "admin.business_resumed", {});
      }
    });
    return NextResponse.json({ ok: true });
  }

  if (body.action === "reset_qr" && body.businessId) {
    const updated = updateStore((s) => {
      const biz = s.businesses.find((b) => b.id === body.businessId);
      if (!biz) return null;
      const oldSlug = biz.slug;
      const nextSlug = generateUniqueSlug(s, biz.name);
      s.slugRedirects.push({
        oldSlug,
        businessId: biz.id,
        expiresAt: new Date(Date.now() + 90 * 86400_000).toISOString(),
      });
      biz.slug = nextSlug;
      biz.updatedAt = nowIso;
      createAuditLog(s, admin.userId, biz.id, "admin.qr_reset", { oldSlug, nextSlug });
      return biz;
    });
    return NextResponse.json({ ok: true, business: updated });
  }

  if (body.action === "add_credit" && body.businessId) {
    const amt = Math.max(1, Math.round(body.amountInr ?? 300));
    updateStore((s) => {
      s.creditLedger.push({
        id: `cred_${crypto.randomUUID().slice(0, 8)}`,
        businessId: body.businessId!,
        kind: "earned",
        amountInr: amt,
        referralId: null,
        note: body.note || "Manual admin credit",
        createdAt: nowIso,
      });
      createAuditLog(s, admin.userId, body.businessId!, "admin.credit_added", {
        amountInr: amt,
      });
    });
    return NextResponse.json({ ok: true });
  }

  if (body.action === "change_plan" && body.businessId) {
    const days = body.days ?? (body.planCode === "yearly" ? 365 : 30);
    updateStore((s) => {
      const biz = s.businesses.find((b) => b.id === body.businessId);
      const plan =
        s.plans.find((p) => p.code === (body.planCode ?? "yearly")) ?? s.plans[1];
      if (!biz || !plan) return;
      s.subscriptions.unshift({
        id: `sub_${crypto.randomUUID().slice(0, 8)}`,
        businessId: biz.id,
        planId: plan.id,
        status: "active",
        startedAt: nowIso,
        endsAt: new Date(Date.now() + days * 86400_000).toISOString(),
        amountInr: plan.priceInr,
        creditUsedInr: 0,
        paymentRef: `ADM-${crypto.randomInt(10000, 99999)}`,
        paymentMode: "admin",
        createdBy: admin.userId,
        createdAt: nowIso,
      });
      biz.status = "active";
      createAuditLog(s, admin.userId, biz.id, "admin.plan_changed", {
        plan: plan.code,
        days,
      });
    });
    return NextResponse.json({ ok: true });
  }

  if (body.action === "add_note" && body.businessId && body.note) {
    const note = updateStore((s) => {
      const entry = {
        id: `note_${crypto.randomUUID().slice(0, 8)}`,
        businessId: body.businessId!,
        author: "Alex",
        text: body.note!.trim(),
        createdAt: nowIso,
      };
      s.accountNotes.unshift(entry);
      return entry;
    });
    return NextResponse.json({ ok: true, note });
  }

  if ((body.action === "retry_payment" || body.action === "mark_invoice_paid") && body.invoiceId) {
    updateStore((s) => {
      const inv = s.invoices.find((i) => i.id === body.invoiceId);
      if (inv) {
        inv.status = "Paid";
        inv.failureReason = undefined;
        createAuditLog(s, admin.userId, inv.businessId, `admin.${body.action}`, {
          invoiceNumber: inv.invoiceNumber,
        });
      }
    });
    return NextResponse.json({ ok: true });
  }

  if (body.action === "issue_refund" && body.invoiceId) {
    updateStore((s) => {
      const inv = s.invoices.find((i) => i.id === body.invoiceId);
      if (inv) {
        inv.status = "Refunded";
        inv.refundReason = body.note || "Issued by super admin";
        createAuditLog(s, admin.userId, inv.businessId, "admin.refund_issued", {
          invoiceNumber: inv.invoiceNumber,
        });
      }
    });
    return NextResponse.json({ ok: true });
  }

  if (body.action === "reply_support" && body.threadId && body.note) {
    updateStore((s) => {
      const th = s.supportThreads.find((t) => t.id === body.threadId);
      if (th) {
        th.unread = false;
        th.messages.push({
          id: `sm_${crypto.randomUUID().slice(0, 8)}`,
          sender: "admin",
          senderName: "You",
          body: body.note!.trim(),
          timestampLabel: "You · just now",
          createdAt: nowIso,
        });
      }
    });
    return NextResponse.json({ ok: true });
  }

  if (body.action === "resolve_support" && body.threadId) {
    updateStore((s) => {
      const th = s.supportThreads.find((t) => t.id === body.threadId);
      if (th) {
        th.unread = false;
        th.resolved = true;
      }
    });
    return NextResponse.json({ ok: true });
  }

  if (body.action === "toggle_flag" && body.flagKey) {
    updateStore((s) => {
      const flag = s.featureFlags.find((f) => f.key === body.flagKey);
      if (flag) {
        flag.enabled = !flag.enabled;
        createAuditLog(s, admin.userId, null, "admin.flag_toggled", {
          key: flag.key,
          enabled: flag.enabled,
        });
      }
    });
    return NextResponse.json({ ok: true });
  }

  if (body.action === "update_ai_cap" && body.businessId) {
    const cap = Math.max(50, Math.round(body.amountInr ?? 250));
    updateStore((s) => {
      const biz = s.businesses.find((b) => b.id === body.businessId);
      if (biz) biz.monthlyAiCapInr = cap;
    });
    return NextResponse.json({ ok: true });
  }

  if (body.action === "update_plan_price" && body.planCode) {
    const price = Math.max(0, Math.round(body.amountInr ?? 300));
    updateStore((s) => {
      const plan = s.plans.find((p) => p.code === body.planCode);
      if (plan) plan.priceInr = price;
    });
    return NextResponse.json({ ok: true });
  }

  if (body.action === "delete_shop" && body.businessId) {
    const secondEmail = (body.secondOwnerEmail ?? "").trim().toLowerCase();
    if (!secondEmail || secondEmail === admin.email.toLowerCase()) {
      return NextResponse.json(
        { ok: false, error: "Deletion requires a second owner email to confirm." },
        { status: 400 }
      );
    }
    updateStore((s) => {
      const biz = s.businesses.find((b) => b.id === body.businessId);
      if (biz) {
        biz.status = "deleted";
        createAuditLog(s, admin.userId, biz.id, "admin.shop_deleted", {
          secondOwnerEmail: secondEmail,
          date: formatIndianDate(nowIso),
        });
      }
    });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ ok: false, error: "Unsupported action" }, { status: 400 });
}
