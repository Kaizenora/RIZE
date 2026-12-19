"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { PageTopBar } from "@/components/persistent-shell";
import { Button } from "@/components/ui/button";
import { Card, Input } from "@/components/ui/primitives";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PageReveal } from "@/lib/motion";
import { formatRupees } from "@/lib/format";
import { useToast } from "@/components/toast-provider";
import type { PlanTier } from "@/lib/types";

export function AdminPlansClient({
  plans: initialPlans,
}: {
  adminEmail?: string;
  plans: PlanTier[];
}) {
  const { pushToast } = useToast();
  const [plans, setPlans] = useState(initialPlans);
  const [editingPlan, setEditingPlan] = useState<PlanTier | null>(null);
  const [priceInput, setPriceInput] = useState("");

  const handleSavePrice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPlan) return;
    const val = Number(priceInput);
    if (!Number.isFinite(val) || val < 0) return;
    const res = await fetch("/api/admin/actions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "update_plan_price",
        planCode: editingPlan.code,
        amountInr: val,
      }),
    });
    if (res.ok) {
      setPlans((prev) =>
        prev.map((p) => (p.code === editingPlan.code ? { ...p, priceInr: val } : p))
      );
      setEditingPlan(null);
      pushToast("Plan price updated");
    }
  };

  const monthly = plans.find((p) => p.code === "monthly");
  const yearly = plans.find((p) => p.code === "yearly");

  return (
    <>
      <PageTopBar
        kicker="Super admin"
        title="Plans and pricing"
        subtitle="Three plans, two add-ons. Prices are per shop, GST extra, and the yearly plan is two months free."
        actions={
          <Link href="/dashboard/plan">
            <Button variant="outline" size="sm">
              Preview owner page
            </Button>
          </Link>
        }
      />
      <PageReveal>
        <div className="space-y-6">
          {/* Three Plan Cards: Trial, Monthly, Yearly */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            <Card className="flex flex-col justify-between p-6">
              <div>
                <p className="text-[16px] font-semibold">Trial</p>
                <p className="mt-3 text-[28px] font-semibold tabular-nums">
                  ₹0 <span className="text-small font-normal text-muted">for 14 days</span>
                </p>
                <p className="mt-1 text-small text-fg-2">
                  Full product, no card. Turns itself off on day 15, keeps the data.
                </p>
                <ul className="mt-5 space-y-2 border-t border-border pt-4 text-small text-fg-2">
                  <li className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-green" /> 50 scans</li>
                  <li className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-green" /> 20 AI drafts</li>
                  <li className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-green" /> 1 outlet</li>
                  <li className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-green" /> Feedback inbox</li>
                </ul>
              </div>
              <Button variant="outline" className="mt-6 w-full" onClick={() => pushToast("Trial limits active")}>
                Edit plan
              </Button>
            </Card>

            {monthly && (
              <Card className="flex flex-col justify-between p-6">
                <div>
                  <p className="text-[16px] font-semibold">{monthly.name}</p>
                  <p className="mt-3 text-[28px] font-semibold tabular-nums">
                    {formatRupees(monthly.priceInr)}{" "}
                    <span className="text-small font-normal text-muted">per month</span>
                  </p>
                  <p className="mt-1 text-small text-fg-2">{monthly.tagline}</p>
                  <ul className="mt-5 space-y-2 border-t border-border pt-4 text-small text-fg-2">
                    <li className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-green" /> Unlimited scans</li>
                    <li className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-green" /> Unlimited drafts</li>
                    <li className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-green" /> 1 outlet</li>
                    <li className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-green" /> Extra outlet ₹200</li>
                  </ul>
                </div>
                <Button
                  variant="outline"
                  className="mt-6 w-full"
                  onClick={() => {
                    setEditingPlan(monthly);
                    setPriceInput(String(monthly.priceInr));
                  }}
                >
                  Edit plan
                </Button>
              </Card>
            )}

            {yearly && (
              <Card className="flex flex-col justify-between border-gold p-6">
                <div>
                  <div className="flex items-center justify-between">
                    <p className="text-[16px] font-semibold">{yearly.name}</p>
                    <span className="rounded-pill bg-gold/25 px-2.5 py-0.5 text-caption font-medium text-ink dark:text-gold">
                      Current
                    </span>
                  </div>
                  <p className="mt-3 text-[28px] font-semibold tabular-nums">
                    {formatRupees(yearly.priceInr)}{" "}
                    <span className="text-small font-normal text-muted">per year</span>
                  </p>
                  <p className="mt-1 text-small text-fg-2">
                    Two months free. 62% of the base is on this plan.
                  </p>
                  <ul className="mt-5 space-y-2 border-t border-border pt-4 text-small text-fg-2">
                    <li className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-green" /> Everything in Monthly</li>
                    <li className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-green" /> Priority support</li>
                    <li className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-green" /> 2 outlets included</li>
                    <li className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-green" /> Print pack posted</li>
                  </ul>
                </div>
                <Button
                  className="mt-6 w-full"
                  onClick={() => {
                    setEditingPlan(yearly);
                    setPriceInput(String(yearly.priceInr));
                  }}
                >
                  Edit price
                </Button>
              </Card>
            )}
          </div>

          {/* Limits Table */}
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border bg-surface-2/60">
                    <th className="px-4 py-3 label-caps text-muted">Plan</th>
                    <th className="px-4 py-3 label-caps text-muted">QR scans</th>
                    <th className="px-4 py-3 label-caps text-muted">AI drafts</th>
                    <th className="px-4 py-3 label-caps text-muted">Outlets</th>
                    <th className="px-4 py-3 label-caps text-muted">Extra outlet</th>
                    <th className="px-4 py-3 label-caps text-muted text-right">
                      Upgrade path
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-small">
                  <tr>
                    <td className="px-4 py-3 font-medium">Trial</td>
                    <td className="px-4 py-3 tabular-nums">50</td>
                    <td className="px-4 py-3 tabular-nums">20</td>
                    <td className="px-4 py-3 tabular-nums">1</td>
                    <td className="px-4 py-3 text-muted">—</td>
                    <td className="px-4 py-3 text-right text-muted">—</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium">Monthly</td>
                    <td className="px-4 py-3">Unlimited</td>
                    <td className="px-4 py-3">Unlimited</td>
                    <td className="px-4 py-3 tabular-nums">1</td>
                    <td className="px-4 py-3 font-mono">₹200 / outlet</td>
                    <td className="px-4 py-3 text-right font-mono">₹3,000 / year</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium">Yearly</td>
                    <td className="px-4 py-3">Unlimited</td>
                    <td className="px-4 py-3">Unlimited</td>
                    <td className="px-4 py-3 tabular-nums">2</td>
                    <td className="px-4 py-3 font-mono">₹200 / outlet</td>
                    <td className="px-4 py-3 text-right text-muted">—</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Card>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <Card className="p-5">
              <p className="text-body font-semibold">What the owner sees</p>
              <p className="mt-1.5 text-small text-fg-2">
                The same three cards on /dashboard/plan, with Current marked instead of a buy button. Upgrades take effect immediately and we pro-rate the difference as credit, never as a refund.
              </p>
            </Card>
            <Card className="p-5">
              <p className="text-body font-semibold">Change policy</p>
              <p className="mt-1.5 text-small text-fg-2">
                Downgrades land at renewal, not mid-cycle. Trials cannot be extended twice, the console refuses a third extension.
              </p>
            </Card>
          </div>
        </div>

        <Dialog
          open={Boolean(editingPlan)}
          onOpenChange={(o) => !o && setEditingPlan(null)}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit {editingPlan?.name} price</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSavePrice} className="space-y-4">
              <div>
                <label className="block text-small font-medium">Price (₹)</label>
                <Input
                  type="number"
                  value={priceInput}
                  onChange={(e) => setPriceInput(e.target.value)}
                  className="mt-1.5 font-mono"
                />
              </div>
              <Button type="submit" className="w-full">
                Save plan price
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </PageReveal>
    </>
  );
}
