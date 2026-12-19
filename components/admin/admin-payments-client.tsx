"use client";

import React, { useState } from "react";
import { PageTopBar } from "@/components/persistent-shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageReveal } from "@/lib/motion";
import { formatRupees } from "@/lib/format";
import { useToast } from "@/components/toast-provider";
import type { InvoiceRecord } from "@/lib/types";

export function AdminPaymentsClient({
  invoices: initialInvoices,
}: {
  adminEmail?: string;
  invoices: InvoiceRecord[];
}) {
  const { pushToast } = useToast();
  const [invoices, setInvoices] = useState(initialInvoices);

  const failed = invoices.filter((i) => i.status === "Failed");
  const refunded = invoices.filter((i) => i.status === "Refunded");

  const runPaymentAction = async (
    action: "retry_payment" | "mark_invoice_paid" | "issue_refund",
    invoiceId: string
  ) => {
    const res = await fetch("/api/admin/actions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, invoiceId }),
    });
    if (res.ok) {
      setInvoices((prev) =>
        prev.map((inv) =>
          inv.id === invoiceId
            ? {
                ...inv,
                status: action === "issue_refund" ? "Refunded" : "Paid",
              }
            : inv
        )
      );
      pushToast(
        action === "issue_refund" ? "Refund recorded" : "Invoice marked Paid"
      );
    }
  };

  return (
    <>
      <PageTopBar
        kicker="Super admin"
        title="Payments"
        subtitle="December collected ₹4,100 of ₹6,600 due. Two renewals are failing on the same card network."
      />
      <PageReveal>
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Card className="p-5">
              <p className="label-caps text-muted">Collected, Dec</p>
              <p className="mt-2 text-[26px] font-semibold tabular-nums">₹4,100</p>
              <p className="mt-1 text-caption text-green">from 7 invoices</p>
            </Card>
            <Card className="p-5">
              <p className="label-caps text-muted">Failing</p>
              <p className="mt-2 text-[26px] font-semibold tabular-nums text-crimson dark:text-crimson-dark">
                {formatRupees(failed.reduce((a, b) => a + b.amountInr, 0))}
              </p>
              <p className="mt-1 text-caption text-fg-2">
                {failed.length} shops, retry 2 of 4
              </p>
            </Card>
            <Card className="p-5">
              <p className="label-caps text-muted">Refunded</p>
              <p className="mt-2 text-[26px] font-semibold tabular-nums">
                {formatRupees(refunded.reduce((a, b) => a + b.amountInr, 0))}
              </p>
              <p className="mt-1 text-caption text-fg-2">1 this quarter</p>
            </Card>
            <Card className="p-5">
              <p className="label-caps text-muted">Outstanding</p>
              <p className="mt-2 text-[26px] font-semibold tabular-nums">₹2,500</p>
              <p className="mt-1 text-caption text-muted">due in 12 days</p>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <Card className="overflow-hidden lg:col-span-8">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border bg-surface-2/60">
                      <th className="px-4 py-3 label-caps text-muted">Invoice</th>
                      <th className="px-4 py-3 label-caps text-muted">Date</th>
                      <th className="px-4 py-3 label-caps text-muted">Shop</th>
                      <th className="px-4 py-3 label-caps text-muted">Item</th>
                      <th className="px-4 py-3 label-caps text-muted text-right">Amount</th>
                      <th className="px-4 py-3 label-caps text-muted text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border text-small">
                    {invoices.map((inv) => (
                      <tr key={inv.id}>
                        <td className="px-4 py-3 font-mono text-caption">{inv.invoiceNumber}</td>
                        <td className="px-4 py-3 text-fg-2">{inv.date}</td>
                        <td className="px-4 py-3 font-medium">{inv.businessName}</td>
                        <td className="px-4 py-3 text-fg-2">{inv.planName}</td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums">
                          {inv.amountInr > 0 ? formatRupees(inv.amountInr) : "—"}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {inv.status === "Pending" ? (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                void runPaymentAction("mark_invoice_paid", inv.id)
                              }
                            >
                              Mark paid
                            </Button>
                          ) : (
                            <span
                              className={`inline-flex rounded-pill px-2.5 py-0.5 text-caption font-medium ${
                                inv.status === "Paid"
                                  ? "bg-green/15 text-green"
                                  : inv.status === "Failed"
                                  ? "bg-crimson/12 text-crimson dark:text-crimson-dark"
                                  : "bg-surface-2 text-muted"
                              }`}
                            >
                              {inv.status}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            <div className="space-y-4 lg:col-span-4">
              <Card className="p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-[16px] font-semibold">Failed renewals</h2>
                  <span className="rounded-pill bg-crimson/12 px-2 py-0.5 text-caption font-medium text-crimson dark:text-crimson-dark">
                    {failed.length}
                  </span>
                </div>

                {failed.length === 0 ? (
                  <p className="text-small text-fg-2">No failed renewals.</p>
                ) : (
                  <div className="space-y-4">
                    {failed.map((inv) => (
                      <div
                        key={inv.id}
                        className="rounded-control border border-border bg-surface-2 p-3.5 space-y-2.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-small font-semibold">
                            {inv.businessName}
                          </span>
                          <span className="font-mono text-small font-semibold tabular-nums">
                            {formatRupees(inv.amountInr)}
                          </span>
                        </div>
                        <p className="text-caption text-muted">
                          Attempt {inv.attemptCount ?? 2} of 4 · {inv.failureReason}
                        </p>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              void runPaymentAction("retry_payment", inv.id)
                            }
                          >
                            Retry now
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => pushToast("Payment link emailed to owner")}
                          >
                            Email owner
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <p className="text-caption text-muted">
                  After the fourth failure the shop drops to read only. The QR keeps resolving for 30 days so counter cards do not go dead.
                </p>
              </Card>

              <Card className="p-5 space-y-3">
                <h2 className="text-[16px] font-semibold">Refunds</h2>
                <div className="space-y-2 text-small">
                  <div className="flex justify-between">
                    <span className="text-fg-2">Extra outlet, Nov</span>
                    <span className="font-mono">-₹200</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-fg-2">Total this quarter</span>
                    <span className="font-mono">-₹200</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-fg-2">Median time to refund</span>
                    <span className="font-mono">1.4 days</span>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() =>
                    void runPaymentAction("issue_refund", invoices[0]?.id ?? "inv_1")
                  }
                >
                  Issue refund
                </Button>
              </Card>
            </div>
          </div>
        </div>
      </PageReveal>
    </>
  );
}
