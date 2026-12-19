"use client";

import React, { useState } from "react";
import { Check, Download } from "lucide-react";
import { PageTopBar } from "@/components/persistent-shell";
import { Button } from "@/components/ui/button";
import { Card, Input } from "@/components/ui/primitives";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PageReveal } from "@/lib/motion";
import { formatIndianDate, formatRupees } from "@/lib/format";
import { useToast } from "@/components/toast-provider";
import type { Business, InvoiceRecord, PlanTier, Subscription } from "@/lib/types";

export function PlanClient({
  overview,
  subscription,
  currentPlan,
  daysLeft,
  plans,
  credits,
  initialInvoices,
  razorpayConfigured,
  upiId,
}: {
  overview: {
    business: Business;
    unseenFeedbackCount: number;
  };
  subscription: Subscription | null;
  currentPlan: PlanTier | null;
  daysLeft: number;
  plans: PlanTier[];
  credits: { available: number; earned: number; redeemed: number };
  initialInvoices: InvoiceRecord[];
  razorpayConfigured: boolean;
  upiId: string;
}) {
  const { pushToast } = useToast();
  const invoices = initialInvoices;
  const [payModalPlan, setPayModalPlan] = useState<PlanTier | null>(null);
  const [useCredit, setUseCredit] = useState(true);
  const [upiRef, setUpiRef] = useState("");
  const [paying, setPaying] = useState(false);

  const handlePaySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payModalPlan) return;
    setPaying(true);
    try {
      const res = await fetch("/api/owner/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planCode: payModalPlan.code,
          paymentRef: upiRef,
          useCredit,
        }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (data.ok) {
        pushToast("Payment recorded and plan extended");
        setPayModalPlan(null);
        setUpiRef("");
        window.location.reload();
      } else {
        pushToast(data.error ?? "Payment failed", "error");
      }
    } finally {
      setPaying(false);
    }
  };

  return (
    <>
      <PageTopBar
        kicker="Plan"
        title="Plan and billing"
        subtitle="One shop, one price. Nothing is charged without you tapping renew."
        actions={
          <span className="inline-flex h-9 items-center rounded-pill border border-border bg-surface px-3.5 text-small font-medium text-fg-2 tabular-nums">
            Referral credit: {formatRupees(credits.available)}
          </span>
        }
      />
      <PageReveal>
        <div className="space-y-6">
          {/* Current Plan Card */}
          <Card className="p-6">
            <div className="flex items-center justify-between">
              <p className="label-caps text-muted">Current plan</p>
              <span className="rounded-pill bg-green/15 px-2.5 py-0.5 text-caption font-medium text-green">
                Active
              </span>
            </div>

            <div className="mt-2 flex flex-wrap items-baseline gap-3">
              <h2 className="text-[28px] font-semibold heading-tight">
                {currentPlan?.name ?? "Yearly"}
              </h2>
              <span className="text-body font-medium text-fg-2 tabular-nums">
                {formatRupees(currentPlan?.priceInr ?? 3000)} /{" "}
                {currentPlan?.interval === "monthly" ? "month" : "year"}
              </span>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div>
                <p className="label-caps text-muted">Started</p>
                <p className="mt-1 text-body font-medium">
                  {subscription ? formatIndianDate(subscription.startedAt) : "6 Dec 2026"}
                </p>
              </div>
              <div>
                <p className="label-caps text-muted">Ends</p>
                <p className="mt-1 text-body font-medium">
                  {subscription ? formatIndianDate(subscription.endsAt) : "6 Dec 2027"}
                </p>
              </div>
              <div>
                <p className="label-caps text-muted">Days left</p>
                <p className="mt-1 text-body font-medium tabular-nums">{daysLeft}</p>
              </div>
              <div>
                <p className="label-caps text-muted">Paid via</p>
                <p className="mt-1 font-mono text-small">
                  {subscription?.paymentRef ?? "UPI ref 4471902"}
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-2.5">
              <Button
                size="sm"
                onClick={() => setPayModalPlan(currentPlan ?? plans[1] ?? plans[0])}
              >
                Renew now
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPayModalPlan(plans[2] ?? plans[1])}
              >
                Upgrade plan
              </Button>
              <a href="#payment-history">
                <Button variant="ghost" size="sm">
                  Payment history
                </Button>
              </a>
            </div>
          </Card>

          {/* Three Switch Cards */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {plans.map((p) => {
              const isCurrent = currentPlan?.code === p.code;
              return (
                <Card
                  key={p.id}
                  className={`flex flex-col justify-between p-6 ${
                    isCurrent ? "border-gold" : ""
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[16px] font-semibold">{p.name}</span>
                      {p.code === "yearly" && (
                        <span className="rounded-pill bg-gold/25 px-2.5 py-0.5 text-caption font-medium text-ink dark:text-gold">
                          {isCurrent ? "Current" : "Best for one shop"}
                        </span>
                      )}
                    </div>
                    <p className="mt-3 text-[28px] font-semibold tabular-nums">
                      {formatRupees(p.priceInr)}{" "}
                      <span className="text-small font-normal text-muted">
                        {p.code === "yearly_multi"
                          ? "per shop / month"
                          : `per ${p.interval === "yearly" ? "year" : "month"}`}
                      </span>
                    </p>
                    <p className="mt-1.5 text-small text-fg-2">{p.tagline}</p>

                    <ul className="mt-5 space-y-2 border-t border-border pt-4 text-small text-fg-2">
                      {p.features.map((f) => (
                        <li key={f} className="flex items-center gap-2">
                          <Check className="h-3.5 w-3.5 text-green" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Button
                    className="mt-6 w-full"
                    variant={isCurrent ? "primary" : "outline"}
                    onClick={() => setPayModalPlan(p)}
                  >
                    {isCurrent ? "Renew this plan" : "Switch to this plan"}
                  </Button>
                </Card>
              );
            })}
          </div>

          {/* Payment History */}
          <Card id="payment-history" className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <h3 className="text-[16px] font-semibold">Payment history</h3>
              <span className="text-caption text-muted">
                {invoices.length} payments
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border bg-surface-2/60">
                    <th className="px-4 py-2.5 label-caps text-muted">Date</th>
                    <th className="px-4 py-2.5 label-caps text-muted">Plan</th>
                    <th className="px-4 py-2.5 label-caps text-muted">Reference</th>
                    <th className="px-4 py-2.5 label-caps text-muted">Amount</th>
                    <th className="px-4 py-2.5 label-caps text-muted text-right">
                      Receipt
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {invoices.map((inv) => (
                    <tr key={inv.id}>
                      <td className="px-4 py-3 text-small">{inv.date}</td>
                      <td className="px-4 py-3 text-small font-medium">{inv.planName}</td>
                      <td className="px-4 py-3 font-mono text-caption text-muted">
                        {inv.reference}
                      </td>
                      <td className="px-4 py-3 font-mono text-small tabular-nums">
                        {formatRupees(inv.amountInr)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => pushToast(`Receipt ${inv.invoiceNumber} downloaded`)}
                          className="inline-flex items-center gap-1 text-caption font-medium text-crimson hover:underline dark:text-crimson-dark"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Download
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border bg-surface-2/40 px-5 py-4 text-small">
              <div className="flex flex-wrap gap-8">
                <div>
                  <p className="label-caps text-muted">Billed to</p>
                  <p className="mt-0.5 font-medium">{overview.business.name}</p>
                </div>
                <div>
                  <p className="label-caps text-muted">GSTIN</p>
                  <p className="mt-0.5 font-mono text-caption">27AABCR9482R1Z8</p>
                </div>
                <div>
                  <p className="label-caps text-muted">Invoice email</p>
                  <p className="mt-0.5">{overview.business.contactEmail}</p>
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Manual UPI / Razorpay Payment Modal */}
        <Dialog
          open={Boolean(payModalPlan)}
          onOpenChange={(open) => !open && setPayModalPlan(null)}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {razorpayConfigured ? "Renew via Razorpay" : "Pay by UPI"}
              </DialogTitle>
            </DialogHeader>
            {payModalPlan && (
              <form onSubmit={handlePaySubmit} className="space-y-4">
                <div className="rounded-control border border-border bg-surface-2 p-4 space-y-2 text-small">
                  <div className="flex justify-between">
                    <span>{payModalPlan.name} plan</span>
                    <span className="font-mono font-semibold tabular-nums">
                      {formatRupees(payModalPlan.priceInr)}
                    </span>
                  </div>
                  {credits.available > 0 && (
                    <label className="flex items-center justify-between pt-1">
                      <span className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={useCredit}
                          onChange={(e) => setUseCredit(e.target.checked)}
                        />
                        <span>Apply available credit ({formatRupees(credits.available)})</span>
                      </span>
                      <span className="font-mono text-green tabular-nums">
                        -
                        {formatRupees(
                          useCredit
                            ? Math.min(credits.available, payModalPlan.priceInr)
                            : 0
                        )}
                      </span>
                    </label>
                  )}
                  <div className="flex justify-between border-t border-border pt-2 font-semibold">
                    <span>Payable now</span>
                    <span className="font-mono tabular-nums">
                      {formatRupees(
                        Math.max(
                          0,
                          payModalPlan.priceInr -
                            (useCredit
                              ? Math.min(credits.available, payModalPlan.priceInr)
                              : 0)
                        )
                      )}
                    </span>
                  </div>
                </div>

                {!razorpayConfigured && (
                  <div className="rounded-control border border-border bg-surface-2 p-3.5 text-small">
                    <p className="font-medium">
                      Pay by UPI to <span className="font-mono">{upiId}</span> and enter the UPI reference below:
                    </p>
                  </div>
                )}

                <div>
                  <label htmlFor="upi-ref" className="block text-small font-medium">
                    UPI / Payment reference
                  </label>
                  <Input
                    id="upi-ref"
                    required
                    value={upiRef}
                    onChange={(e) => setUpiRef(e.target.value)}
                    placeholder="UPI-4489012"
                    className="mt-1.5 font-mono"
                  />
                </div>

                <Button type="submit" className="w-full" disabled={paying}>
                  {paying ? "Confirming…" : "Confirm payment"}
                </Button>
              </form>
            )}
          </DialogContent>
        </Dialog>
      </PageReveal>
    </>
  );
}
