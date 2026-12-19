"use client";

import React, { useState } from "react";
import Link from "next/link";
import { jsPDF } from "jspdf";
import { Copy, Download, ExternalLink, Printer } from "lucide-react";
import { PageTopBar } from "@/components/persistent-shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { PageReveal } from "@/lib/motion";
import { formatIstTimeOnly } from "@/lib/format";
import { useToast } from "@/components/toast-provider";
import type { Business, PlanTier, QrScan } from "@/lib/types";

export function QrClient({
  overview,
  initialQrDataUrl,
  stats,
  recentScans,
}: {
  overview: {
    business: Business;
    plan: PlanTier | null;
    daysLeft: number;
    unseenFeedbackCount: number;
  };
  initialQrDataUrl: string;
  stats: { today: number; month: number; allTime: number; googleClicks: number };
  recentScans: QrScan[];
}) {
  const { pushToast } = useToast();
  const [business, setBusiness] = useState<Business>(overview.business);
  const [cardVariant, setCardVariant] = useState<"dark" | "light">("dark");

  const publicUrlDisplay = `rize.app/r/${business.slug}`;

  const handleToggleDirect = async (checked: boolean) => {
    setBusiness((prev) => ({ ...prev, qrDirectToGoogle: checked }));
    const res = await fetch("/api/owner/qr", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ qrDirectToGoogle: checked }),
    });
    if (res.ok) {
      pushToast(
        checked
          ? "Scans now go straight to Google"
          : "Scans now open your review page"
      );
    }
  };

  const handleDownloadPdf = (variant: "dark" | "light") => {
    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a6" });
    if (variant === "dark") {
      doc.setFillColor(30, 18, 22);
      doc.rect(0, 0, 105, 148, "F");
      doc.setTextColor(255, 253, 252);
    } else {
      doc.setFillColor(244, 237, 236);
      doc.rect(0, 0, 105, 148, "F");
      doc.setTextColor(30, 18, 22);
    }
    doc.setFontSize(9);
    doc.text("SCAN TO REVIEW US", 52.5, 18, { align: "center" });
    doc.setFontSize(16);
    doc.text(business.name, 52.5, 28, { align: "center" });
    doc.setFontSize(8.5);
    doc.text(business.address || business.city || "", 52.5, 35, { align: "center" });
    doc.addImage(initialQrDataUrl, "PNG", 32.5, 45, 40, 40);
    doc.setFontSize(9.5);
    doc.text("Scan to review us. No typing needed.", 52.5, 98, { align: "center" });
    doc.save(`${business.slug}-a6-${variant}.pdf`);
  };

  const badgeClass = (res: QrScan["resultBadge"]) => {
    if (res === "Posted") return "bg-green/15 text-green";
    if (res === "Feedback") return "bg-amber/15 text-amber";
    if (res === "Copied") return "bg-crimson/12 text-crimson dark:text-crimson-dark";
    return "bg-surface-2 text-muted";
  };

  return (
    <>
      <PageTopBar
        kicker="QR code"
        title="Your counter QR"
        subtitle="One code for the counter, the bill tray and the WhatsApp catalogue. It opens your review page, nothing else."
        actions={
          <>
            <span className="inline-flex h-9 items-center rounded-pill border border-border bg-surface px-3.5 text-small font-medium text-fg-2 tabular-nums">
              {stats.month} scans this month
            </span>
            <Button size="sm" onClick={() => handleDownloadPdf(cardVariant)}>
              <Printer className="h-3.5 w-3.5" />
              Print card
            </Button>
          </>
        }
      />
      <PageReveal>
        {stats.month > 20 && stats.googleClicks === 0 && (
          <div className="mb-5 rounded-control border border-amber/35 bg-amber/10 px-4 py-3 text-small text-fg">
            People scan but stop at the stars. Check the page on your own phone.
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Left 8 cols */}
          <div className="space-y-6 xl:col-span-8">
            <Card className="p-6">
              <div className="flex flex-col gap-6 md:flex-row md:items-start">
                <div className="shrink-0 rounded-card border border-border bg-[#FFFDFC] p-3.5">
                  <img
                    src={initialQrDataUrl}
                    alt={`Counter QR code for ${business.name}`}
                    width={220}
                    height={220}
                    className="rounded-[12px]"
                  />
                </div>

                <div className="flex-1 space-y-4">
                  <div>
                    <p className="label-caps text-muted">Counter QR · A6 print</p>
                    <h2 className="mt-1 text-[22px] font-semibold heading-tight">
                      {business.name}
                    </h2>
                    <p className="mt-1 font-mono text-small text-crimson dark:text-crimson-dark">
                      {publicUrlDisplay}
                    </p>
                    <p className="mt-2 text-small text-fg-2">
                      Customers scan, pick stars, and get a review draft they can paste on Google. No app, no login.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2.5">
                    <a
                      href={initialQrDataUrl}
                      download={`${business.slug}-qr-1024.png`}
                    >
                      <Button size="sm">
                        <Download className="h-3.5 w-3.5" />
                        Download PNG
                      </Button>
                    </a>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDownloadPdf(cardVariant)}
                    >
                      <Printer className="h-3.5 w-3.5" />
                      Print card
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        void navigator.clipboard.writeText(
                          `${window.location.origin}/r/${business.slug}`
                        );
                        pushToast("Link copied");
                      }}
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Copy link
                    </Button>
                    <Link href={`/r/${business.slug}?test=1`} target="_blank">
                      <Button variant="outline" size="sm">
                        <ExternalLink className="h-3.5 w-3.5" />
                        Test scan
                      </Button>
                    </Link>
                  </div>

                  <p className="text-caption text-muted">
                    PNG is 1024 px. Print card is A6 at 300 dpi, 40 mm code.
                  </p>
                </div>
              </div>

              {/* Send scans straight to Google switch */}
              <div className="mt-6 flex items-start justify-between gap-4 border-t border-border pt-5">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-body font-semibold">
                      Send scans straight to Google
                    </p>
                    <span className="rounded-pill border border-border bg-surface-2 px-2 py-0.5 text-[11px] text-muted">
                      {business.qrDirectToGoogle ? "On" : "Off"}
                    </span>
                  </div>
                  <p className="mt-1 text-small text-fg-2">
                    Skips your review page and opens the Google review box directly. You lose the star data, the drafts and the private feedback.
                  </p>
                  <p className="mt-1 text-caption text-amber">
                    Recommended off while you are still collecting star data.
                  </p>
                </div>
                <Switch
                  checked={business.qrDirectToGoogle}
                  onCheckedChange={handleToggleDirect}
                  aria-label="Send scans straight to Google"
                />
              </div>
            </Card>

            {/* Recent scans */}
            <Card className="overflow-hidden">
              <div className="flex items-center justify-between border-b border-border px-5 py-4">
                <h3 className="text-[16px] font-semibold">Recent scans</h3>
                <span className="text-caption text-muted">
                  Last {recentScans.length} today
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border bg-surface-2/60">
                      <th className="px-4 py-2.5 label-caps text-muted">Time</th>
                      <th className="px-4 py-2.5 label-caps text-muted">Device</th>
                      <th className="px-4 py-2.5 label-caps text-muted">What happened</th>
                      <th className="px-4 py-2.5 label-caps text-muted text-right">
                        Result
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {recentScans.map((scan) => (
                      <tr key={scan.id} className="hover:bg-surface-2/40">
                        <td className="px-4 py-3 font-mono text-caption text-muted whitespace-nowrap">
                          {formatIstTimeOnly(scan.scannedAt)}
                        </td>
                        <td className="px-4 py-3 text-small text-fg-2 whitespace-nowrap">
                          {scan.userAgent ?? scan.deviceType}
                        </td>
                        <td className="px-4 py-3 text-small text-fg">
                          {scan.whatHappened}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <span
                            className={`inline-flex rounded-pill px-2.5 py-0.5 text-caption font-medium ${badgeClass(
                              scan.resultBadge
                            )}`}
                          >
                            {scan.resultBadge}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>

          {/* Right 4 cols */}
          <div className="space-y-6 xl:col-span-4">
            {/* Stats strip */}
            <Card className="grid grid-cols-3 divide-x divide-border p-4 text-center">
              <div>
                <p className="label-caps text-muted">Today</p>
                <p className="mt-1.5 text-[24px] font-semibold tabular-nums">
                  {stats.today}
                </p>
                <p className="text-[11px] text-muted">since 9 am</p>
              </div>
              <div>
                <p className="label-caps text-muted">Month</p>
                <p className="mt-1.5 text-[24px] font-semibold tabular-nums">
                  {stats.month}
                </p>
                <p className="text-[11px] text-muted">about 9 a week</p>
              </div>
              <div>
                <p className="label-caps text-muted">All time</p>
                <p className="mt-1.5 text-[24px] font-semibold tabular-nums">
                  {stats.allTime}
                </p>
                <p className="text-[11px] text-muted">since 4 Oct</p>
              </div>
            </Card>

            {/* Print Card Preview */}
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-[16px] font-semibold">Print card</h3>
                <span className="text-caption text-muted">
                  A6 · {cardVariant}
                </span>
              </div>

              <div
                className={`mt-4 rounded-card p-6 text-center transition-colors duration-150 ${
                  cardVariant === "dark"
                    ? "text-white"
                    : "border border-border bg-[#F4EDEC] text-[#1E1216]"
                }`}
                style={
                  cardVariant === "dark"
                    ? {
                        background:
                          "linear-gradient(160deg, #8E3050 0%, #1E1216 100%)",
                      }
                    : undefined
                }
              >
                <p className="label-caps opacity-75">Scan to review us</p>
                <p className="mt-1.5 text-[18px] font-semibold">{business.name}</p>
                <p className="text-caption opacity-75">
                  Laxmi Road, {business.city ?? "Pune"}
                </p>
                <div className="mx-auto mt-4 inline-block rounded-[14px] bg-white p-2.5">
                  <img
                    src={initialQrDataUrl}
                    alt="Print card QR preview"
                    width={116}
                    height={116}
                  />
                </div>
                <p className="mt-3 text-caption opacity-80">
                  Scan to review us. No typing needed.
                </p>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setCardVariant((v) => (v === "dark" ? "light" : "dark"))
                  }
                >
                  {cardVariant === "dark" ? "Light version" : "Dark version"}
                </Button>
                <Button size="sm" onClick={() => handleDownloadPdf(cardVariant)}>
                  <Download className="h-3.5 w-3.5" />
                  A6 PDF
                </Button>
              </div>
            </Card>

            {/* Where to put it */}
            <Card className="p-5">
              <p className="label-caps text-muted">Where to put it</p>
              <ol className="mt-3 space-y-2.5 text-small text-fg-2">
                <li className="flex items-center gap-2.5">
                  <span className="flex h-5 w-5 items-center justify-center rounded-pill bg-surface-2 font-mono text-[11px] font-semibold">
                    1
                  </span>
                  <span>Counter, next to the billing tablet</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="flex h-5 w-5 items-center justify-center rounded-pill bg-surface-2 font-mono text-[11px] font-semibold">
                    2
                  </span>
                  <span>Inside the bill folder</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="flex h-5 w-5 items-center justify-center rounded-pill bg-surface-2 font-mono text-[11px] font-semibold">
                    3
                  </span>
                  <span>WhatsApp catalogue footer</span>
                </li>
              </ol>
            </Card>
          </div>
        </div>
      </PageReveal>
    </>
  );
}
