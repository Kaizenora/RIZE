import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getOwnerSession } from "@/lib/auth";
import {
  createAuditLog,
  getCreditBalance,
  getLatestSubscription,
  readStore,
  updateStore,
} from "@/lib/store";
import { formatIndianDate } from "@/lib/format";

export async function GET() {
  const session = getOwnerSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const store = readStore();
  const business = store.businesses.find((b) => b.id === session.businessId);
  if (!business) {
    return NextResponse.json({ ok: false, error: "Not found" }, { status: 404 });
  }

  const { subscription, plan, daysLeft } = getLatestSubscription(store, business.id);
  const credits = getCreditBalance(store, business.id);
  const invoices = store.invoices.filter((i) => i.businessId === business.id);

  return NextResponse.json({
    ok: true,
    business,
    subscription,
    plan,
    daysLeft,
    plans: store.plans.filter((p) => p.active),
    credits,
    invoices,
    razorpayConfigured: Boolean(process.env.RAZORPAY_KEY_ID),
    upiId: process.env.NEXT_PUBLIC_UPI_ID || "rize@icici",
  });
}

export async function POST(req: NextRequest) {
  const session = getOwnerSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json()) as {
    planCode?: "monthly" | "yearly" | "yearly_multi";
    paymentRef?: string;
    useCredit?: boolean;
  };

  const planCode = body.planCode ?? "yearly";
  const store = readStore();
  const targetPlan = store.plans.find((p) => p.code === planCode);
  if (!targetPlan) {
    return NextResponse.json({ ok: false, error: "Plan not found" }, { status: 404 });
  }

  const credits = getCreditBalance(store, session.businessId);
  const creditToApply = body.useCredit
    ? Math.min(credits.available, targetPlan.priceInr)
    : 0;
  const payable = Math.max(0, targetPlan.priceInr - creditToApply);

  const result = updateStore((s) => {
    const biz = s.businesses.find((b) => b.id === session.businessId);
    if (!biz) return null;

    const current = getLatestSubscription(s, biz.id);
    const baseMs =
      current.subscription && new Date(current.subscription.endsAt).getTime() > Date.now()
        ? new Date(current.subscription.endsAt).getTime()
        : Date.now();
    const durationDays = targetPlan.interval === "yearly" ? 365 : 30;
    const endsAt = new Date(baseMs + durationDays * 86400_000).toISOString();
    const nowIso = new Date().toISOString();
    const refText = (body.paymentRef ?? "").trim() || `UPI-${crypto.randomInt(1000000, 9999999)}`;

    const sub = {
      id: `sub_${crypto.randomUUID().slice(0, 8)}`,
      businessId: biz.id,
      planId: targetPlan.id,
      status: "active" as const,
      startedAt: nowIso,
      endsAt,
      amountInr: payable,
      creditUsedInr: creditToApply,
      paymentRef: refText,
      paymentMode: "upi_manual" as const,
      createdBy: session.userId,
      createdAt: nowIso,
    };
    s.subscriptions.unshift(sub);
    biz.status = "active";

    if (creditToApply > 0) {
      s.creditLedger.push({
        id: `cred_${crypto.randomUUID().slice(0, 8)}`,
        businessId: biz.id,
        kind: "redeemed",
        amountInr: creditToApply,
        referralId: null,
        note: `Applied to ${targetPlan.name} (${refText})`,
        createdAt: nowIso,
      });
    }

    // Flow G: if this business was referred and this is its first paid subscription, convert referral
    const pendingRef = s.referrals.find(
      (r) => r.refereeBusinessId === biz.id && r.status === "pending"
    );
    if (pendingRef && payable > 0) {
      const creditAmount = Math.min(720, Math.round(targetPlan.priceInr * 0.24));
      pendingRef.status = "converted";
      pendingRef.creditAmountInr = creditAmount;
      pendingRef.convertedAt = nowIso;
      s.creditLedger.push({
        id: `cred_${crypto.randomUUID().slice(0, 8)}`,
        businessId: pendingRef.referrerBusinessId,
        kind: "earned",
        amountInr: creditAmount,
        referralId: pendingRef.id,
        note: `Referral converted: ${biz.name}`,
        createdAt: nowIso,
      });
    }

    s.invoices.unshift({
      id: `inv_${crypto.randomUUID().slice(0, 8)}`,
      invoiceNumber: `INV-${crypto.randomInt(500, 999)}`,
      businessId: biz.id,
      businessName: biz.name,
      planName: targetPlan.name,
      date: formatIndianDate(nowIso),
      reference: refText,
      amountInr: payable,
      status: "Paid",
    });

    createAuditLog(s, session.userId, biz.id, "plan.renewed", {
      plan: targetPlan.code,
      payable,
      creditUsed: creditToApply,
    });

    return sub;
  });

  return NextResponse.json({ ok: true, subscription: result, payable });
}
