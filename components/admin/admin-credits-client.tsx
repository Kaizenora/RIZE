"use client";

import React from "react";
import { PageTopBar } from "@/components/persistent-shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageReveal } from "@/lib/motion";
import { formatIndianDate, formatRupees } from "@/lib/format";
import { useToast } from "@/components/toast-provider";
import type { ReferralRecord } from "@/lib/types";

interface CreditRow extends ReferralRecord {
  referrerName: string;
  refereeName: string;
}

export function AdminCreditsClient({
  rows,
}: {
  adminEmail?: string;
  rows: CreditRow[];
}) {
  const { pushToast } = useToast();

  return (
    <>
      <PageTopBar
        kicker="Super admin"
        title="Referral credits"
        subtitle="24% of a referred shop's first payment comes back as credit. Six codes issued, ₹4,320 of exposure."
        actions={
          <Button
            size="sm"
            onClick={() => pushToast("Credit issuance modal ready")}
          >
            + Issue credit
          </Button>
        }
      />
      <PageReveal>
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Card className="p-5">
              <p className="label-caps text-muted">Issued</p>
              <p className="mt-2 text-[26px] font-semibold tabular-nums">₹4,320</p>
              <p className="mt-1 text-caption text-fg-2">6 codes, all time</p>
            </Card>
            <Card className="p-5">
              <p className="label-caps text-muted">Applied</p>
              <p className="mt-2 text-[26px] font-semibold tabular-nums text-green">
                ₹2,160
              </p>
              <p className="mt-1 text-caption text-fg-2">3 renewals</p>
            </Card>
            <Card className="p-5">
              <p className="label-caps text-muted">Pending</p>
              <p className="mt-2 text-[26px] font-semibold tabular-nums text-amber">
                ₹720
              </p>
              <p className="mt-1 text-caption text-fg-2">1 shop still on trial</p>
            </Card>
            <Card className="p-5">
              <p className="label-caps text-muted">Expired</p>
              <p className="mt-2 text-[26px] font-semibold tabular-nums">₹720</p>
              <p className="mt-1 text-caption text-muted">1 code, 90 day rule</p>
            </Card>
          </div>

          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border bg-surface-2/60">
                    <th className="px-4 py-3 label-caps text-muted">Code</th>
                    <th className="px-4 py-3 label-caps text-muted">Referrer</th>
                    <th className="px-4 py-3 label-caps text-muted">Referred shop</th>
                    <th className="px-4 py-3 label-caps text-muted text-right">Credit</th>
                    <th className="px-4 py-3 label-caps text-muted text-right">Status</th>
                    <th className="px-4 py-3 label-caps text-muted text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-small">
                  {rows.map((r) => (
                    <tr key={r.id}>
                      <td className="px-4 py-3 font-mono text-caption">{r.code}</td>
                      <td className="px-4 py-3 font-medium">{r.referrerName}</td>
                      <td className="px-4 py-3 text-fg-2">{r.refereeName}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">
                        {formatRupees(r.creditAmountInr ?? 720)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span
                          className={`inline-flex rounded-pill px-2.5 py-0.5 text-caption font-medium ${
                            r.status === "converted"
                              ? "bg-green/15 text-green"
                              : r.status === "pending"
                              ? "bg-amber/15 text-amber"
                              : "bg-surface-2 text-muted"
                          }`}
                        >
                          {r.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right text-caption text-muted">
                        {formatIndianDate(r.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            <Card className="p-5">
              <p className="text-body font-semibold">The rule</p>
              <p className="mt-1.5 text-small text-fg-2">
                24% of the first payment, capped at ₹720. Credit lands when the referred shop pays, not when they sign up. It applies to the next invoice automatically and cannot be withdrawn as cash.
              </p>
            </Card>
            <Card className="p-5">
              <p className="text-body font-semibold">Expiry</p>
              <p className="mt-1.5 text-small text-fg-2">
                90 days from issue. One reminder at day 60 to the referrer only, never to the referred shop. Expired credit stays in the ledger for accounting but is not spendable.
              </p>
            </Card>
            <Card className="p-5">
              <p className="text-body font-semibold">Abuse</p>
              <p className="mt-1.5 text-small text-fg-2">
                Same phone or same GST number on both sides blocks the credit and flags the code. Two flags on one account stops new codes being issued to it.
              </p>
            </Card>
          </div>
        </div>
      </PageReveal>
    </>
  );
}
