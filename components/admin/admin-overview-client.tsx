"use client";

import React from "react";
import Link from "next/link";
import { Download } from "lucide-react";
import { PageTopBar } from "@/components/persistent-shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CountUpNumber, PageReveal } from "@/lib/motion";
import { formatRupees } from "@/lib/format";
import { useToast } from "@/components/toast-provider";
import type { InvoiceRecord } from "@/lib/types";

export function AdminOverviewClient({
  shopCount,
  activeCount,
  mrrInr,
  newSignups,
  aiSpendInr,
  aiGenerationCount,
  baseSplit,
  failedInvoices,
  unreadSupportCount,
}: {
  shopCount: number;
  activeCount: number;
  mrrInr: number;
  newSignups: number;
  aiSpendInr: number;
  aiGenerationCount: number;
  baseSplit: { yearly: number; monthly: number; trial: number; expired: number };
  failedInvoices: InvoiceRecord[];
  unreadSupportCount: number;
}) {
  const { pushToast } = useToast();

  const collections = [
    { month: "Jul", amount: 5400, h: 42 },
    { month: "Aug", amount: 6300, h: 50 },
    { month: "Sep", amount: 7800, h: 64 },
    { month: "Oct", amount: 8400, h: 72 },
    { month: "Nov", amount: 9900, h: 86 },
    { month: "Dec", amount: 10800, h: 98, current: true },
  ];

  const handleRetryPayment = async (invoiceId: string) => {
    const res = await fetch("/api/admin/actions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "retry_payment", invoiceId }),
    });
    if (res.ok) {
      pushToast("Renewal retried and marked paid");
    }
  };

  const maxBucket = Math.max(
    1,
    baseSplit.yearly,
    baseSplit.monthly,
    baseSplit.trial,
    baseSplit.expired
  );

  return (
    <>
      <PageTopBar
        kicker="Super admin"
        title="Today"
        subtitle="Platform pulse across all active shops, renewals, support threads, and AI spend."
        actions={
          <>
            <span className="inline-flex h-9 items-center rounded-pill border border-border bg-surface px-3.5 text-small text-fg-2">
              This month
            </span>
            <Link href="/admin/payments">
              <Button variant="outline" size="sm">
                <Download className="h-3.5 w-3.5" />
                Export
              </Button>
            </Link>
          </>
        }
      />
      <PageReveal>
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Card className="p-5">
              <p className="label-caps text-muted">MRR (run rate)</p>
              <p className="mt-2.5 text-[28px] font-semibold">
                <CountUpNumber value={mrrInr} prefix="₹" />
              </p>
              <p className="mt-1.5 text-caption text-green">
                from {activeCount} paying shops
              </p>
            </Card>
            <Card className="p-5">
              <p className="label-caps text-muted">Active shops</p>
              <p className="mt-2.5 text-[28px] font-semibold">
                <CountUpNumber value={activeCount} />
              </p>
              <p className="mt-1.5 text-caption text-fg-2">
                {shopCount} total, {baseSplit.trial} on trial
              </p>
            </Card>
            <Card className="p-5">
              <p className="label-caps text-muted">New signups</p>
              <p className="mt-2.5 text-[28px] font-semibold">
                <CountUpNumber value={newSignups} />
              </p>
              <p className="mt-1.5 text-caption text-fg-2">in the last 7 days</p>
            </Card>
            <Card className="p-5">
              <p className="label-caps text-muted">AI spend</p>
              <p className="mt-2.5 text-[28px] font-semibold">
                <CountUpNumber value={aiSpendInr} prefix="₹" />
              </p>
              <p className="mt-1.5 text-caption text-fg-2">
                {aiGenerationCount.toLocaleString("en-IN")} generations
              </p>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <Card className="p-6 xl:col-span-6">
              <div className="flex items-center justify-between">
                <h2 className="text-[17px] font-semibold">Needs attention today</h2>
                <span className="rounded-pill bg-crimson/12 px-2.5 py-0.5 text-caption font-medium text-crimson dark:text-crimson-dark">
                  {failedInvoices.length + unreadSupportCount} open
                </span>
              </div>

              <div className="mt-4 divide-y divide-border">
                {failedInvoices.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex items-center justify-between gap-3 py-3.5"
                  >
                    <div>
                      <p className="text-body font-medium">
                        Payment failed, {inv.businessName}
                      </p>
                      <p className="text-caption text-fg-2">
                        Attempt {inv.attemptCount ?? 2} on {formatRupees(inv.amountInr)} ·{" "}
                        {inv.failureReason}
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void handleRetryPayment(inv.id)}
                    >
                      Retry
                    </Button>
                  </div>
                ))}

                <div className="flex items-center justify-between gap-3 py-3.5">
                  <div>
                    <p className="text-body font-medium">
                      Glow Studio trial ends in 4 days
                    </p>
                    <p className="text-caption text-fg-2">
                      96 scans, 12 ratings, no card on file yet
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => pushToast("Trial nudge email queued")}
                  >
                    Nudge
                  </Button>
                </div>

                <div className="flex items-center justify-between gap-3 py-3.5">
                  <div>
                    <p className="text-body font-medium">
                      Unread owner support ({unreadSupportCount})
                    </p>
                    <p className="text-caption text-fg-2">
                      Print card replacement &amp; renewal questions waiting
                    </p>
                  </div>
                  <Link href="/admin/support">
                    <Button variant="outline" size="sm">
                      Reply
                    </Button>
                  </Link>
                </div>
              </div>
            </Card>

            <div className="space-y-6 xl:col-span-6">
              <Card className="p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="text-[17px] font-semibold">
                      Collected, last six months
                    </h2>
                    <p className="text-caption text-muted">₹48,600 since April</p>
                  </div>
                  <div className="text-right">
                    <p className="label-caps text-muted">Run rate</p>
                    <p className="font-mono text-small font-semibold">
                      {formatRupees(mrrInr)} / mo
                    </p>
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-6 items-end gap-3 h-[128px]">
                  {collections.map((c) => (
                    <div key={c.month} className="flex flex-col items-center gap-1.5">
                      <span className="font-mono text-[11px] text-muted">
                        {(c.amount / 1000).toFixed(1)}k
                      </span>
                      <div
                        className={`w-full rounded-t-[8px] ${
                          c.current
                            ? "bg-crimson dark:bg-crimson-dark"
                            : "bg-wine/35 dark:bg-rose/35"
                        }`}
                        style={{ height: `${c.h}px` }}
                      />
                      <span className="text-caption text-fg-2">{c.month}</span>
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="p-6">
                <h2 className="text-[17px] font-semibold">Where the base sits</h2>
                <div className="mt-4 space-y-2.5">
                  {[
                    { label: "Yearly", count: baseSplit.yearly, color: "#2E9E6B" },
                    { label: "Monthly", count: baseSplit.monthly, color: "#C98A2E" },
                    { label: "Trial", count: baseSplit.trial, color: "#D97538" },
                    { label: "Expired", count: baseSplit.expired, color: "#D14343" },
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="grid grid-cols-12 items-center gap-3 text-small"
                    >
                      <span className="col-span-3 text-fg-2">{row.label}</span>
                      <div className="col-span-7 h-2 overflow-hidden rounded-pill bg-surface-2">
                        <div
                          className="h-full rounded-pill"
                          style={{
                            width: `${Math.round((row.count / maxBucket) * 100)}%`,
                            backgroundColor: row.color,
                          }}
                        />
                      </div>
                      <span className="col-span-2 text-right font-mono text-caption tabular-nums">
                        {row.count}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-5 grid grid-cols-3 gap-4 border-t border-border pt-4">
                  <div>
                    <p className="label-caps text-muted">Churn</p>
                    <p className="mt-1 text-[16px] font-semibold">0 this year</p>
                  </div>
                  <div>
                    <p className="label-caps text-muted">Trial to paid</p>
                    <p className="mt-1 text-[16px] font-semibold tabular-nums">50%</p>
                  </div>
                  <div>
                    <p className="label-caps text-muted">Avg days</p>
                    <p className="mt-1 text-[16px] font-semibold tabular-nums">221</p>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </PageReveal>
    </>
  );
}
