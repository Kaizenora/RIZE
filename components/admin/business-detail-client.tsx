"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { PageTopBar } from "@/components/persistent-shell";
import { Button } from "@/components/ui/button";
import { Card, Input } from "@/components/ui/primitives";
import { PageReveal } from "@/lib/motion";
import { formatIndianDate, formatRupees } from "@/lib/format";
import { useToast } from "@/components/toast-provider";
import type { Business, BusinessAccountNote, InvoiceRecord } from "@/lib/types";

export function BusinessDetailClient({
  business: initialBiz,
  planName,
  planPrice,
  daysLeft,
  subscriptionStarted,
  credits,
  invoices,
  notes: initialNotes,
  unseenFeedback,
}: {
  adminEmail: string;
  business: Business;
  planName: string;
  planPrice: number;
  daysLeft: number;
  subscriptionStarted: string;
  credits: { available: number; earned: number; redeemed: number };
  invoices: InvoiceRecord[];
  notes: BusinessAccountNote[];
  unseenFeedback: number;
}) {
  const router = useRouter();
  const { pushToast } = useToast();
  const business = initialBiz;
  const [notes, setNotes] = useState(initialNotes);
  const [noteInput, setNoteInput] = useState("");

  const runAction = async (
    action: string,
    extra: Record<string, string | number> = {}
  ) => {
    const res = await fetch("/api/admin/actions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, businessId: business.id, ...extra }),
    });
    const data = (await res.json()) as {
      ok: boolean;
      redirectTo?: string;
      note?: BusinessAccountNote;
    };
    if (data.ok) {
      if (data.redirectTo) {
        router.push(data.redirectTo);
        return;
      }
      if (data.note) {
        setNotes((prev) => [data.note!, ...prev]);
        setNoteInput("");
      } else {
        window.location.reload();
      }
      pushToast("Updated");
    }
  };

  return (
    <>
      <PageTopBar
        kicker={`Businesses / ${business.name}`}
        title={business.name}
        subtitle={`${planName} plan since ${formatIndianDate(
          subscriptionStarted
        )}. Owner signs in with ${business.contactEmail}.`}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void runAction("impersonate")}
            >
              Sign in as owner
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                void runAction("add_credit", {
                  amountInr: 300,
                  note: "Support goodwill credit",
                })
              }
            >
              + Add credit
            </Button>
            <Button
              size="sm"
              onClick={() =>
                void runAction("change_plan", { planCode: "yearly", days: 365 })
              }
            >
              Change plan
            </Button>
          </>
        }
      />
      <PageReveal>
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Card className="p-5">
              <p className="label-caps text-muted">Plan</p>
              <p className="mt-2 text-[22px] font-semibold">{planName}</p>
              <p className="mt-1 text-caption text-fg-2 tabular-nums">
                {formatRupees(planPrice)} · {daysLeft} days left
              </p>
            </Card>
            <Card className="p-5">
              <p className="label-caps text-muted">Scans</p>
              <p className="mt-2 text-[22px] font-semibold tabular-nums">214</p>
              <p className="mt-1 text-caption text-fg-2">36 in the last 7 days</p>
            </Card>
            <Card className="p-5">
              <p className="label-caps text-muted">Ratings</p>
              <p className="mt-2 text-[22px] font-semibold tabular-nums">15</p>
              <p className="mt-1 text-caption text-fg-2">4.8 average, 8 five-star</p>
            </Card>
            <Card className="p-5">
              <p className="label-caps text-muted">Unseen feedback</p>
              <p className="mt-2 text-[22px] font-semibold tabular-nums text-crimson dark:text-crimson-dark">
                {unseenFeedback}
              </p>
              <p className="mt-1 text-caption text-fg-2">oldest 3 hours</p>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Usage against soft limits */}
            <Card className="p-6 lg:col-span-8">
              <div className="flex items-center justify-between">
                <h2 className="text-[16px] font-semibold">Usage this month</h2>
                <span className="text-caption text-muted">Resets 1 Jan</span>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {[
                  { label: "QR scans", val: "214 / 500", pct: 43 },
                  { label: "AI drafts", val: "184 / 300", pct: 61 },
                  { label: "Review replies", val: "41 / 100", pct: 41 },
                  { label: "Feedback stored", val: "27 / 50", pct: 54 },
                ].map((bar) => (
                  <div key={bar.label}>
                    <div className="flex justify-between text-caption">
                      <span className="text-fg-2">{bar.label}</span>
                      <span className="font-mono tabular-nums">{bar.val}</span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-pill bg-surface-2">
                      <div
                        className="h-full rounded-pill bg-green"
                        style={{ width: `${bar.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <p className="mt-5 text-caption text-muted">
                Soft limits. Nothing breaks at 100%, it only flags in the console so we can call the owner before the bill changes.
              </p>
            </Card>

            {/* Status & Referral Credits */}
            <div className="space-y-4 lg:col-span-4">
              <Card className="p-5">
                <p className="label-caps text-muted">Status</p>
                <div className="mt-2.5 flex items-center gap-2">
                  <span className="rounded-pill bg-green/15 px-2.5 py-0.5 text-caption font-medium text-green">
                    {business.status}
                  </span>
                  <span className="text-caption text-fg-2">
                    Google: {business.googlePlaceId ? "Matched" : "Not linked"}
                  </span>
                </div>
                <p className="mt-2 text-caption text-muted">
                  Suspended shops keep their data and their QR keeps working, the review page just shows a closed notice.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {business.status === "active" ? (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => void runAction("pause_business")}
                      >
                        Pause
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => void runAction("suspend_business")}
                      >
                        Suspend
                      </Button>
                    </>
                  ) : (
                    <Button
                      size="sm"
                      onClick={() => void runAction("resume_business")}
                    >
                      Resume shop
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => void runAction("reset_qr")}
                  >
                    Reset QR
                  </Button>
                </div>
              </Card>

              <Card className="p-5">
                <p className="label-caps text-muted">Referral credits</p>
                <div className="mt-3 space-y-1.5 text-small">
                  <div className="flex justify-between">
                    <span className="text-fg-2">Available</span>
                    <span className="font-mono font-semibold tabular-nums">
                      {formatRupees(credits.available)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-fg-2">Earned</span>
                    <span className="font-mono tabular-nums">
                      {formatRupees(credits.earned)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-fg-2">Redeemed</span>
                    <span className="font-mono tabular-nums">
                      {formatRupees(credits.redeemed)}
                    </span>
                  </div>
                </div>
              </Card>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Payments and credits */}
            <Card className="overflow-hidden lg:col-span-8">
              <div className="flex items-center justify-between border-b border-border px-5 py-4">
                <h3 className="text-[16px] font-semibold">Payments and credits</h3>
                <span className="text-caption text-muted">Razorpay / UPI</span>
              </div>
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border bg-surface-2/60">
                    <th className="px-4 py-2.5 label-caps text-muted">Ref</th>
                    <th className="px-4 py-2.5 label-caps text-muted">Date</th>
                    <th className="px-4 py-2.5 label-caps text-muted">Item</th>
                    <th className="px-4 py-2.5 label-caps text-muted text-right">Amount</th>
                    <th className="px-4 py-2.5 label-caps text-muted text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {invoices.map((inv) => (
                    <tr key={inv.id}>
                      <td className="px-4 py-3 font-mono text-caption">{inv.invoiceNumber}</td>
                      <td className="px-4 py-3 text-small text-fg-2">{inv.date}</td>
                      <td className="px-4 py-3 text-small">{inv.planName}</td>
                      <td className="px-4 py-3 text-right font-mono text-small tabular-nums">
                        {formatRupees(inv.amountInr)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className="rounded-pill bg-green/15 px-2.5 py-0.5 text-caption font-medium text-green">
                          {inv.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>

            {/* Account notes */}
            <Card className="p-5 lg:col-span-4 space-y-4">
              <h3 className="text-[16px] font-semibold">Account notes</h3>
              <ul className="space-y-3 text-small">
                {notes.map((n) => (
                  <li key={n.id} className="border-l-2 border-border pl-3">
                    <p className="text-fg">{n.text}</p>
                    <p className="text-caption text-muted">
                      {n.author} · {formatIndianDate(n.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!noteInput.trim()) return;
                  void runAction("add_note", { note: noteInput });
                }}
                className="flex gap-2 pt-2"
              >
                <Input
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Add a note…"
                  className="h-9"
                />
                <Button type="submit" size="sm" variant="outline">
                  Save
                </Button>
              </form>
            </Card>
          </div>
        </div>
      </PageReveal>
    </>
  );
}
