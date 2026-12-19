"use client";

import React from "react";
import Link from "next/link";
import { Copy, ExternalLink, MessageCircle, QrCode, ShieldCheck, Star, Calendar } from "lucide-react";
import { PageTopBar } from "@/components/persistent-shell";
import { ShopAvatar } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CountUpNumber, PageReveal } from "@/lib/motion";
import { formatIndianDate, formatRupees, STAR_BAND_META } from "@/lib/format";
import { useToast } from "@/components/toast-provider";
import type { Business, PlanTier, Subscription } from "@/lib/types";

interface OverviewData {
  business: Business;
  subscription: Subscription | null;
  plan: PlanTier | null;
  daysLeft: number;
  credits: { available: number; earned: number; redeemed: number };
  kpis: {
    googleReviews: number;
    qrScans: number;
    negativeSaved: number;
    daysLeft: number;
  };
  unseenFeedbackCount: number;
  starMix: {
    totalSignals: number;
    countsByStar: Record<number, number>;
  };
  setupChecklist: {
    printedQr: boolean;
    scannedOnce: boolean;
    oneCustomer: boolean;
  };
}

export function DashboardOverviewClient({ data }: { data: OverviewData }) {
  const { pushToast } = useToast();
  const { business, plan, daysLeft, credits, kpis, unseenFeedbackCount, starMix } = data;
  const referralUrl = `rize.app/r/${business.slug}?ref=${business.referralCode}`;
  const fullReferralLink = `https://${referralUrl}`;

  const totalSignals = Math.max(1, starMix.totalSignals);
  const bands = STAR_BAND_META.map((band) => {
    const count = starMix.countsByStar[band.stars] ?? 0;
    const pct = Math.round((count / totalSignals) * 100);
    return { ...band, count, pct };
  });

  const rankedBands = [...bands].sort((a, b) => b.count - a.count);
  const strongest = rankedBands[0];

  // SVG Donut geometry
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  let runningOffset = 0;
  const donutSegments = bands.map((b) => {
    const segLen = (b.count / totalSignals) * circumference;
    const dashArray = `${segLen} ${circumference - segLen}`;
    const offset = -runningOffset;
    runningOffset += segLen;
    return { ...b, dashArray, offset };
  });

  const copyReferral = () => {
    void navigator.clipboard.writeText(fullReferralLink);
    pushToast("Referral link copied");
  };

  return (
    <>
      <PageTopBar
        kicker="Overview · Sunday, 13 December"
        title={`Good afternoon, ${business.ownerName.split(" ")[0]}`}
        subtitle={`Here is how the counter looked this week, and the ${unseenFeedbackCount} messages still waiting on you.`}
        actions={
          <>
            <Link href="/dashboard/qr">
              <Button variant="outline" size="sm">
                Last 7 days
              </Button>
            </Link>
            <Link href={`/r/${business.slug}?test=1`} target="_blank">
              <Button size="sm">
                <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                Test scan
              </Button>
            </Link>
          </>
        }
      />
      <PageReveal>
        {!data.business.status || data.business.status === "draft" ? (
          <div className="mb-5 rounded-control border border-amber/35 bg-amber/10 px-4 py-3 text-small text-fg">
            Verify your email to keep your account active.
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Left 8 columns */}
          <div className="space-y-6 xl:col-span-8">
            {/* Shop Identity Card */}
            <Card className="p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="label-caps text-muted">Step 01 of 01 · Setup complete</p>
                  <div className="mt-1.5 flex items-center gap-2.5">
                    <h2 className="text-[22px] font-semibold heading-tight">
                      {business.name}
                    </h2>
                    <span className="rounded-pill bg-green/15 px-2.5 py-0.5 text-caption font-medium text-green">
                      Live
                    </span>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-8">
                    <div>
                      <p className="label-caps text-muted">Owner</p>
                      <p className="mt-1 text-body font-medium">{business.ownerName}</p>
                    </div>
                    <div>
                      <p className="label-caps text-muted">Contact</p>
                      <p className="mt-1 text-body font-medium">{business.contactEmail}</p>
                    </div>
                    <div>
                      <p className="label-caps text-muted">Page</p>
                      <Link
                        href={`/r/${business.slug}`}
                        target="_blank"
                        className="mt-1 inline-flex items-center gap-1 font-mono text-small text-crimson hover:underline dark:text-crimson-dark"
                      >
                        /r/{business.slug}
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-start sm:items-end">
                  <ShopAvatar name={business.name} logoUrl={business.logoUrl} size="lg" />
                  <p className="mt-2 text-caption text-muted">
                    Laxmi Road, {business.city ?? "Pune"}
                  </p>
                </div>
              </div>
            </Card>

            {/* Four KPI Tiles */}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <Card className="p-5">
                <div className="flex items-center justify-between">
                  <span className="label-caps text-muted">Google reviews</span>
                  <Star className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                </div>
                <p className="mt-3 text-[28px] font-semibold leading-none">
                  <CountUpNumber value={kpis.googleReviews} />
                </p>
                <p className="mt-2 text-caption text-fg-2">Total Google reviews</p>
                <p className="mt-1 text-[11px] font-medium text-green">+4 this month</p>
              </Card>

              <Card className="p-5">
                <div className="flex items-center justify-between">
                  <span className="label-caps text-muted">QR scans</span>
                  <QrCode className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                </div>
                <p className="mt-3 text-[28px] font-semibold leading-none">
                  <CountUpNumber value={kpis.qrScans} />
                </p>
                <p className="mt-2 text-caption text-fg-2">Customers who scanned</p>
                <p className="mt-1 text-[11px] font-medium text-green">+11 this week</p>
              </Card>

              <Card className="p-5">
                <div className="flex items-center justify-between">
                  <span className="label-caps text-muted">Negative saved</span>
                  <ShieldCheck className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                </div>
                <p className="mt-3 text-[28px] font-semibold leading-none">
                  <CountUpNumber value={kpis.negativeSaved} />
                </p>
                <p className="mt-2 text-caption text-fg-2">Bad reviews stopped</p>
                <p className="mt-1 text-[11px] font-medium text-crimson dark:text-crimson-dark">
                  {unseenFeedbackCount} need a reply
                </p>
              </Card>

              <Card className="p-5">
                <div className="flex items-center justify-between">
                  <span className="label-caps text-muted">Days left</span>
                  <Calendar className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                </div>
                <p className="mt-3 text-[28px] font-semibold leading-none">
                  <CountUpNumber value={kpis.daysLeft} />
                </p>
                <p className="mt-2 text-caption text-fg-2">Days till plan ends</p>
                <p className="mt-1 text-[11px] font-medium text-muted">
                  Renews{" "}
                  {data.subscription
                    ? formatIndianDate(data.subscription.endsAt)
                    : "—"}
                </p>
              </Card>
            </div>

            {/* Donut View: Percentage mix of star types */}
            <Card className="p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-[17px] font-semibold heading-tight">
                    Percentage mix of star types
                  </h3>
                  <p className="mt-0.5 text-small text-fg-2">
                    See what mix of ratings came through your page, from one star to 5-star feedback.
                  </p>
                </div>
                <span className="rounded-pill border border-border bg-surface-2 px-3 py-1 text-caption font-medium text-fg-2">
                  This month
                </span>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-12 md:items-center">
                <div className="flex flex-col items-center md:col-span-5">
                  <div className="relative flex h-[156px] w-[156px] items-center justify-center">
                    <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
                      {donutSegments.map((seg) => (
                        <circle
                          key={seg.stars}
                          cx="70"
                          cy="70"
                          r={radius}
                          fill="transparent"
                          stroke={seg.barColor}
                          strokeWidth="16"
                          strokeDasharray={seg.dashArray}
                          strokeDashoffset={seg.offset}
                        />
                      ))}
                    </svg>
                    <div className="absolute text-center">
                      <p className="text-[22px] font-semibold tabular-nums leading-none">
                        {kpis.googleReviews}
                      </p>
                      <p className="mt-1 text-[11px] text-muted">ratings</p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    {bands.map((b) => (
                      <span
                        key={b.stars}
                        className="inline-flex items-center gap-1.5 rounded-pill border border-border bg-surface-2 px-2.5 py-0.5 text-[11px] text-fg-2"
                      >
                        <span
                          className="h-2 w-2 rounded-pill"
                          style={{ backgroundColor: b.barColor }}
                        />
                        {b.stars} star
                      </span>
                    ))}
                  </div>
                </div>

                <div className="md:col-span-7">
                  <p className="label-caps text-muted">Total signals</p>
                  <p className="mt-1 text-[22px] font-semibold tabular-nums">
                    {starMix.totalSignals}
                  </p>
                  <p className="mt-1 text-small text-fg-2">
                    Donut chart shows how much of your incoming review sentiment belongs to each star band.
                  </p>

                  <div className="mt-4 divide-y divide-border border-t border-border">
                    {bands.map((b) => (
                      <div
                        key={b.stars}
                        className="flex items-center justify-between py-2 text-small"
                      >
                        <span className="flex items-center gap-2">
                          <span
                            className="h-2 w-2 rounded-pill"
                            style={{ backgroundColor: b.barColor }}
                          />
                          <span className="font-medium">{b.stars} star</span>
                          <span className="text-muted">· {b.label}</span>
                        </span>
                        <span className="font-mono text-caption tabular-nums text-fg-2">
                          {b.count} · {b.pct}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </Card>

            {/* Ranked Bars View: Star rating distribution */}
            <Card className="p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h3 className="text-[17px] font-semibold heading-tight">
                    Star rating distribution
                  </h3>
                  <p className="mt-0.5 text-small text-fg-2">
                    A tighter visual read of how customers are rating the experience right now.
                  </p>
                </div>
                <div className="flex gap-6">
                  <div>
                    <p className="label-caps text-muted">Total signals</p>
                    <p className="mt-0.5 text-[16px] font-semibold tabular-nums">
                      {starMix.totalSignals}
                    </p>
                  </div>
                  <div>
                    <p className="label-caps text-muted">Strongest share</p>
                    <p className="mt-0.5 text-[16px] font-semibold tabular-nums">
                      {strongest.stars} star · {strongest.pct}%
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
                {bands.map((b) => (
                  <div
                    key={b.stars}
                    className="rounded-control border border-border bg-surface-2 p-3"
                  >
                    <p className="text-caption font-semibold">{b.stars} star</p>
                    <p className="mt-1 text-[11px] text-muted">{b.label}</p>
                    <p className="mt-2 font-mono text-small font-semibold tabular-nums">
                      {b.count}{" "}
                      <span className="font-normal text-muted">({b.pct}%)</span>
                    </p>
                  </div>
                ))}
              </div>

              <p className="mt-6 label-caps text-muted">Ranked star signals</p>
              <div className="mt-3 space-y-3">
                {rankedBands.map((b) => (
                  <div key={b.stars} className="grid grid-cols-12 items-center gap-3">
                    <span className="col-span-3 text-small font-medium sm:col-span-2">
                      {b.stars} star
                    </span>
                    <div className="col-span-6 h-2.5 overflow-hidden rounded-pill bg-surface-2 sm:col-span-8">
                      <div
                        className="h-full rounded-pill"
                        style={{
                          width: `${Math.max(4, b.pct)}%`,
                          backgroundColor: b.barColor,
                        }}
                      />
                    </div>
                    <span className="col-span-3 text-right font-mono text-caption tabular-nums text-fg-2 sm:col-span-2">
                      {b.count} · {b.pct}%
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          {/* Right 4 columns: Plan + Referral */}
          <div className="space-y-6 xl:col-span-4">
            {/* Your Plan Card */}
            <Card className="p-6">
              <div className="flex items-center justify-between">
                <p className="label-caps text-muted">Your plan</p>
                <span className="rounded-pill bg-green/15 px-2.5 py-0.5 text-caption font-medium text-green">
                  Active
                </span>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <p className="text-[24px] font-semibold heading-tight">
                  {plan?.name ?? "Yearly"}
                </p>
                <p className="text-body font-medium tabular-nums text-fg-2">
                  {formatRupees(plan?.priceInr ?? 3000)}
                </p>
              </div>
              <p className="mt-1.5 text-small text-fg-2">
                Plan ends in {daysLeft} days. Renew anytime to stay protected.
              </p>
              <div className="mt-5 grid grid-cols-2 gap-2.5">
                <Link href="/dashboard/plan">
                  <Button className="w-full" size="sm">
                    Renew plan
                  </Button>
                </Link>
                <Link href="/dashboard/plan">
                  <Button variant="outline" className="w-full" size="sm">
                    Upgrade plan
                  </Button>
                </Link>
              </div>
            </Card>

            {/* Refer and Earn Card */}
            <Card className="p-6">
              <h3 className="text-[17px] font-semibold heading-tight">
                Earn 24% credit on every referral
              </h3>
              <p className="mt-1.5 text-small text-fg-2">
                Share with your friends or business owners and get 24% referral credits on their first purchase.
              </p>

              <div className="mt-4 flex items-center justify-between rounded-control border border-border bg-surface-2 px-3 py-2.5">
                <span className="truncate font-mono text-caption text-fg">
                  {referralUrl}
                </span>
                <button
                  type="button"
                  onClick={copyReferral}
                  aria-label="Copy referral URL"
                  className="ml-2 shrink-0 text-muted hover:text-fg"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <Button variant="outline" size="sm" onClick={copyReferral}>
                  <Copy className="h-3.5 w-3.5" />
                  Copy link
                </Button>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `Use RIZE for your counter QR reviews: ${fullReferralLink}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button variant="outline" size="sm" className="w-full">
                    <MessageCircle className="h-3.5 w-3.5 text-green" />
                    WhatsApp
                  </Button>
                </a>
              </div>

              <div className="mt-6 grid grid-cols-3 gap-2 border-t border-border pt-4">
                <div>
                  <p className="label-caps text-muted">Available</p>
                  <p className="mt-1 text-[17px] font-semibold tabular-nums">
                    {formatRupees(credits.available)}
                  </p>
                  <p className="text-[11px] text-muted">Usable on next renewal</p>
                </div>
                <div>
                  <p className="label-caps text-muted">Total earned</p>
                  <p className="mt-1 text-[17px] font-semibold tabular-nums">
                    {formatRupees(credits.earned)}
                  </p>
                  <p className="text-[11px] text-muted">From all referrals</p>
                </div>
                <div>
                  <p className="label-caps text-muted">Redeemed</p>
                  <p className="mt-1 text-[17px] font-semibold tabular-nums">
                    {formatRupees(credits.redeemed)}
                  </p>
                  <p className="text-[11px] text-muted">Already used</p>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </PageReveal>
    </>
  );
}
