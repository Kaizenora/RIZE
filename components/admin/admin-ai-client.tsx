"use client";

import React, { useState } from "react";
import { PageTopBar } from "@/components/persistent-shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageReveal } from "@/lib/motion";
import { formatRupees } from "@/lib/format";
import { useToast } from "@/components/toast-provider";

interface ShopAiRow {
  id: string;
  name: string;
  capInr: number;
  gens: number;
  cost: number;
  latency: string;
  regen: number;
  flagged: number;
  quota: number;
}

export function AdminAiClient({
  shops: initialShops,
}: {
  adminEmail?: string;
  shops: ShopAiRow[];
}) {
  const { pushToast } = useToast();
  const [shops, setShops] = useState(initialShops);

  const bumpCap = async (shop: ShopAiRow) => {
    const nextCap = shop.capInr + 100;
    const res = await fetch("/api/admin/actions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "update_ai_cap",
        businessId: shop.id,
        amountInr: nextCap,
      }),
    });
    if (res.ok) {
      setShops((prev) =>
        prev.map((s) => (s.id === shop.id ? { ...s, capInr: nextCap } : s))
      );
      pushToast(`Monthly cap for ${shop.name} raised to ${formatRupees(nextCap)}`);
    }
  };

  return (
    <>
      <PageTopBar
        kicker="Super admin"
        title="AI usage and cost"
        subtitle="₹412 across 2,608 generations this month. Nakoda Sweets is 46% of it because they scan the most."
      />
      <PageReveal>
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Card className="p-5">
              <p className="label-caps text-muted">Generations</p>
              <p className="mt-2 text-[26px] font-semibold tabular-nums">2,608</p>
              <p className="mt-1 text-caption text-fg-2">1,848 drafts, 760 replies</p>
            </Card>
            <Card className="p-5">
              <p className="label-caps text-muted">Cost</p>
              <p className="mt-2 text-[26px] font-semibold tabular-nums">₹412</p>
              <p className="mt-1 text-caption text-fg-2">16p per generation</p>
            </Card>
            <Card className="p-5">
              <p className="label-caps text-muted">Regenerated</p>
              <p className="mt-2 text-[26px] font-semibold tabular-nums">25</p>
              <p className="mt-1 text-caption text-green">1 in 104, stricter prompt</p>
            </Card>
            <Card className="p-5">
              <p className="label-caps text-muted">Flagged</p>
              <p className="mt-2 text-[26px] font-semibold tabular-nums text-crimson dark:text-crimson-dark">
                3
              </p>
              <p className="mt-1 text-caption text-fg-2">
                removed before the owner saw it
              </p>
            </Card>
          </div>

          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border bg-surface-2/60">
                    <th className="px-4 py-3 label-caps text-muted">Shop</th>
                    <th className="px-4 py-3 label-caps text-muted text-right">Generations</th>
                    <th className="px-4 py-3 label-caps text-muted text-right">Cost</th>
                    <th className="px-4 py-3 label-caps text-muted text-right">Avg latency</th>
                    <th className="px-4 py-3 label-caps text-muted text-right">Regenerated</th>
                    <th className="px-4 py-3 label-caps text-muted text-right">Flagged</th>
                    <th className="px-4 py-3 label-caps text-muted">Share of quota</th>
                    <th className="px-4 py-3 label-caps text-muted text-right">Cap</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-small">
                  {shops.map((s) => (
                    <tr key={s.id}>
                      <td className="px-4 py-3 font-medium">{s.name}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">{s.gens}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">
                        {formatRupees(s.cost)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-muted">{s.latency}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">{s.regen}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">{s.flagged}</td>
                      <td className="px-4 py-3 min-w-[140px]">
                        <div className="flex items-center gap-2">
                          <div className="h-2 flex-1 overflow-hidden rounded-pill bg-surface-2">
                            <div
                              className={`h-full rounded-pill ${
                                s.quota >= 85
                                  ? "bg-crimson dark:bg-crimson-dark"
                                  : s.quota >= 65
                                  ? "bg-amber"
                                  : "bg-green"
                              }`}
                              style={{ width: `${s.quota}%` }}
                            />
                          </div>
                          <span className="font-mono text-caption text-muted tabular-nums">
                            {s.quota}%
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => void bumpCap(s)}
                        >
                          {formatRupees(s.capInr)} +
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <Card className="p-5 space-y-2.5">
              <p className="text-body font-semibold">What it costs to run</p>
              <div className="space-y-1.5 text-small">
                <div className="flex justify-between">
                  <span className="text-fg-2">Drafts from keywords</span>
                  <span className="font-mono">₹241</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-fg-2">Replies to Google reviews</span>
                  <span className="font-mono">₹96</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-fg-2">Flag checks</span>
                  <span className="font-mono">₹48</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-fg-2">Feedback summaries</span>
                  <span className="font-mono">₹27</span>
                </div>
              </div>
              <p className="border-t border-border pt-2.5 text-caption text-muted">
                Cost is 10.7% of MRR. Above 20% we switch the draft model down a tier per shop, starting with the heaviest.
              </p>
            </Card>

            <Card className="p-5 space-y-2">
              <p className="text-body font-semibold">Guardrails</p>
              <ul className="space-y-2 text-small text-fg-2">
                <li>✓ Drafts never invent a product or a price.</li>
                <li>✓ A flag check runs before the customer sees any draft.</li>
                <li>✓ Regeneration is capped at two tries per review.</li>
                <li>✓ No shop data leaves the region, prompts are logged for 30 days.</li>
              </ul>
            </Card>
          </div>
        </div>
      </PageReveal>
    </>
  );
}
