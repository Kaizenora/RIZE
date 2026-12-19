"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import QRCode from "qrcode";
import { jsPDF } from "jspdf";
import { Check, Copy, ExternalLink, QrCode, Upload } from "lucide-react";
import { OnboardingBackdrop } from "@/components/onboarding-backdrop";
import { ShopAvatar } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/primitives";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SHOP_CATEGORIES } from "@/lib/tokens";
import { useToast } from "@/components/toast-provider";
import type { Business } from "@/lib/types";

gsap.registerPlugin(useGSAP);

export default function OnboardingPage() {
  const router = useRouter();
  const { pushToast } = useToast();

  const [step, setStep] = useState<2 | 3 | 4>(2);
  const [business, setBusiness] = useState<Business | null>(null);
  const [signedInEmail, setSignedInEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Step 2 fields
  const [shopName, setShopName] = useState("");
  const [category, setCategory] = useState("jewellery");
  const [yearsAtShop, setYearsAtShop] = useState("10");
  const [address, setAddress] = useState("");
  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  // Step 3 fields
  const [mapsUrl, setMapsUrl] = useState("");
  const [manualWriteUrl, setManualWriteUrl] = useState("");
  const [showManualFallback, setShowManualFallback] = useState(false);
  const [resolvedPlace, setResolvedPlace] = useState<{
    placeName: string;
    address: string;
    writeReviewUrl: string;
  } | null>(null);

  // Step 4 QR
  const [qrDataUrl, setQrDataUrl] = useState<string>("");

  const stepPanelRef = useRef<HTMLDivElement | null>(null);

  useGSAP(
    () => {
      if (loading) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          stepPanelRef.current,
          { opacity: 0, y: 8 },
          {
            opacity: 1,
            y: 0,
            duration: 0.18,
            ease: "power3.out",
            clearProps: "transform",
          }
        );
      });
      return () => mm.revert();
    },
    { dependencies: [step, loading], scope: stepPanelRef }
  );

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch("/api/onboarding");
        const data = (await res.json()) as {
          ok: boolean;
          business?: Business;
          signedInEmail?: string;
        };
        if (data.ok && data.business) {
          setBusiness(data.business);
          setSignedInEmail(data.signedInEmail ?? data.business.contactEmail);
          setShopName(data.business.name);
          setCategory(data.business.category ?? "jewellery");
          setYearsAtShop(String(data.business.yearsAtShop ?? 10));
          setAddress(data.business.address ?? "");
          setLogoUrl(data.business.logoUrl);
          setMapsUrl(data.business.googleMapsUrl ?? "");
          if (data.business.writeReviewUrl && data.business.resolvedPlace) {
            setResolvedPlace({
              placeName: data.business.resolvedPlace,
              address: data.business.address ?? "",
              writeReviewUrl: data.business.writeReviewUrl,
            });
          }
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (!business) return;
    const url = `${window.location.origin}/r/${business.slug}`;
    void QRCode.toDataURL(url, {
      width: 1024,
      margin: 2,
      color: { dark: "#1E1216", light: "#FFFDFC" },
    }).then(setQrDataUrl);
  }, [business]);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["image/png", "image/jpeg"].includes(file.type)) {
      setError("Upload a PNG or JPG image.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError("Logo image must be under 2 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setLogoUrl(String(reader.result));
      setError(null);
    };
    reader.readAsDataURL(file);
  };

  const saveStep2 = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/onboarding", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          step: 2,
          shopName,
          category,
          yearsAtShop: Number(yearsAtShop) || 1,
          address,
          logoUrl,
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        business?: Business;
      };
      if (!data.ok) {
        setError(data.error ?? "Could not save business details.");
      } else {
        if (data.business) setBusiness(data.business);
        setStep(3);
      }
    } finally {
      setSaving(false);
    }
  };

  const resolveStep3 = async () => {
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/onboarding", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          step: 3,
          googleMapsUrl: mapsUrl,
          manualWriteReviewUrl: manualWriteUrl || undefined,
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        business?: Business;
        resolved?: {
          resolvedPlace: string;
          resolvedAddress: string;
          writeReviewUrl: string;
        };
      };
      if (!data.ok) {
        setError(data.error ?? "Could not resolve that Maps link.");
        setShowManualFallback(true);
      } else {
        if (data.business) setBusiness(data.business);
        if (data.resolved) {
          setResolvedPlace({
            placeName: data.resolved.resolvedPlace,
            address: data.resolved.resolvedAddress,
            writeReviewUrl: data.resolved.writeReviewUrl,
          });
        }
        setShowManualFallback(false);
        pushToast("Google Business location matched.");
      }
    } finally {
      setSaving(false);
    }
  };

  const finishStep4 = async () => {
    setSaving(true);
    try {
      await fetch("/api/onboarding", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ step: 4 }),
      });
      router.push("/dashboard");
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadPdf = () => {
    if (!qrDataUrl || !business) return;
    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a6" });
    doc.setFillColor(244, 237, 236);
    doc.rect(0, 0, 105, 148, "F");
    doc.setTextColor(30, 18, 22);
    doc.setFontSize(16);
    doc.text(business.name, 52.5, 22, { align: "center" });
    doc.setFontSize(9);
    doc.setTextColor(87, 67, 74);
    doc.text(business.address || business.city || "", 52.5, 29, { align: "center" });
    doc.addImage(qrDataUrl, "PNG", 32.5, 42, 40, 40);
    doc.setFontSize(10);
    doc.setTextColor(30, 18, 22);
    doc.text("Scan to review us. No typing needed.", 52.5, 96, { align: "center" });
    doc.save(`${business.slug}-print-card-a6.pdf`);
  };

  return (
    <OnboardingBackdrop
      topRightAction={
        <Link
          href="/dashboard"
          className="inline-flex h-9 items-center rounded-pill border border-white/25 bg-black/35 px-4 text-small font-medium text-white hover:bg-black/55"
        >
          Save and exit
        </Link>
      }
    >
      {/* Top Progress Chrome */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div className="flex flex-wrap items-center gap-4 text-small">
          {[
            { n: 1, label: "Account" },
            { n: 2, label: "Business" },
            { n: 3, label: "Google link" },
            { n: 4, label: "QR code" },
          ].map((s) => {
            const done = s.n < step;
            const active = s.n === step;
            return (
              <button
                key={s.n}
                type="button"
                disabled={s.n === 1}
                onClick={() => {
                  if (s.n >= 2 && s.n <= 4) setStep(s.n as 2 | 3 | 4);
                }}
                className={`inline-flex items-center gap-1.5 font-medium ${
                  active ? "text-fg" : done ? "text-green" : "text-muted"
                }`}
              >
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-pill text-[11px] font-semibold ${
                    done
                      ? "bg-green text-white"
                      : active
                      ? "bg-crimson text-white"
                      : "border border-border bg-surface-2 text-muted"
                  }`}
                >
                  {done ? <Check className="h-3 w-3" /> : s.n}
                </span>
                {s.label}
              </button>
            );
          })}
        </div>

        <span className="hidden text-caption text-muted sm:inline">
          Signed in as {signedInEmail}
        </span>
      </div>

      {loading ? (
        <div className="mt-7 space-y-4">
          <div className="h-6 w-48 animate-pulse rounded bg-surface-2" />
          <div className="h-64 w-full animate-pulse rounded-card bg-surface-2" />
        </div>
      ) : (
        <div ref={stepPanelRef}>
          {error && (
            <div
              role="alert"
              className="mt-5 rounded-control border border-red/30 bg-red/10 px-4 py-2.5 text-small text-red"
            >
              {error}
            </div>
          )}

          {/* STEP 2: BUSINESS */}
          {step === 2 && (
            <div className="mt-7 grid grid-cols-1 gap-8 lg:grid-cols-12">
              <form onSubmit={saveStep2} className="space-y-4 lg:col-span-7">
                <div>
                  <p className="label-caps text-muted">Step 2 of 4</p>
                  <h1 className="mt-1 text-[24px] font-semibold heading-tight">
                    Which shop is this?
                  </h1>
                  <p className="mt-1 text-small text-fg-2">
                    This is what the customer sees at the top of the page, so use the name on your board, not the name on the GST certificate.
                  </p>
                </div>

                <div>
                  <label htmlFor="shop-name" className="block text-small font-medium">
                    Shop name
                  </label>
                  <Input
                    id="shop-name"
                    required
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    placeholder="Your shop name"
                    className="mt-1.5"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-small font-medium">What you sell</label>
                    <Select value={category} onValueChange={setCategory}>
                      <SelectTrigger className="mt-1.5">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {SHOP_CATEGORIES.map((c) => (
                          <SelectItem key={c.value} value={c.value}>
                            {c.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label htmlFor="years-shop" className="block text-small font-medium">
                      Years at this shop
                    </label>
                    <Input
                      id="years-shop"
                      type="number"
                      min={0}
                      max={200}
                      value={yearsAtShop}
                      onChange={(e) => setYearsAtShop(e.target.value)}
                      className="mt-1.5 tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="shop-address" className="block text-small font-medium">
                    Shop address
                  </label>
                  <Input
                    id="shop-address"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="1542, Laxmi Road, Shagun Chowk, Pune"
                    className="mt-1.5"
                  />
                </div>

                <div>
                  <label className="block text-small font-medium">Shop logo (optional)</label>
                  <label className="mt-1.5 inline-flex cursor-pointer items-center gap-2 rounded-control border border-border bg-surface-2 px-4 py-2 text-small font-medium hover:bg-surface">
                    <Upload className="h-4 w-4 text-muted" />
                    <span>Upload PNG or JPG (max 2 MB)</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg"
                      onChange={handleLogoUpload}
                      className="sr-only"
                    />
                  </label>
                </div>

                <div className="pt-2">
                  <Button type="submit" disabled={saving}>
                    {saving ? "Saving…" : "Continue"}
                  </Button>
                </div>
              </form>

              <div className="lg:col-span-5">
                <p className="label-caps text-muted">How it sits on the page</p>
                <div className="mt-3 rounded-card border border-border bg-surface-2 p-5">
                  <div className="flex items-center gap-3">
                    <ShopAvatar name={shopName || "Shop"} logoUrl={logoUrl} />
                    <div>
                      <p className="text-body font-semibold">
                        {shopName || "Your shop name"}
                      </p>
                      <p className="text-caption text-muted">
                        {address || "Street and city"}
                      </p>
                    </div>
                  </div>
                  <p className="mt-5 text-[16px] font-semibold">
                    How was your visit today?
                  </p>
                  <div className="mt-2 flex gap-2 text-[22px] text-gold">
                    ☆☆☆☆☆
                  </div>
                  <p className="mt-2 text-caption text-muted">
                    The name and the street are the first thing they read.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: GOOGLE LINK */}
          {step === 3 && (
            <div className="mt-7 grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-7">
                <div>
                  <p className="label-caps text-muted">Step 3 of 4</p>
                  <h1 className="mt-1 text-[24px] font-semibold heading-tight">
                    Where should the review go?
                  </h1>
                  <p className="mt-1 text-small text-fg-2">
                    Paste your shop&apos;s Google Maps link. We pull the place from it and build the write-review page your customers land on.
                  </p>
                </div>

                <div>
                  <label htmlFor="maps-url" className="block text-small font-medium">
                    Google Maps link
                  </label>
                  <div className="mt-1.5 flex gap-2">
                    <Input
                      id="maps-url"
                      value={mapsUrl}
                      onChange={(e) => setMapsUrl(e.target.value)}
                      placeholder="https://maps.app.goo.gl/counter-showroom"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={resolveStep3}
                      disabled={saving}
                    >
                      {saving ? "Checking…" : "Check"}
                    </Button>
                  </div>
                </div>

                {showManualFallback && (
                  <div className="rounded-control border border-amber/35 bg-amber/10 p-4 space-y-2">
                    <p className="text-small font-medium text-fg">
                      Short link not resolving? Open your Business Profile on Google, tap Read reviews, then Get more reviews, and paste the write-review link directly:
                    </p>
                    <Input
                      value={manualWriteUrl}
                      onChange={(e) => setManualWriteUrl(e.target.value)}
                      placeholder="https://search.google.com/local/writereview?placeid=..."
                    />
                  </div>
                )}

                {resolvedPlace && (
                  <div className="rounded-control border border-border bg-surface-2 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="label-caps text-green">We found this place</p>
                        <p className="mt-1 text-body font-semibold">
                          {resolvedPlace.placeName}
                        </p>
                        <p className="text-small text-fg-2">{resolvedPlace.address}</p>
                      </div>
                      <a
                        href={resolvedPlace.writeReviewUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Button type="button" variant="outline" size="sm">
                          Test
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Button>
                      </a>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap gap-3 pt-2">
                  <Button
                    type="button"
                    disabled={!resolvedPlace}
                    onClick={() => setStep(4)}
                  >
                    Confirm and continue
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setStep(2)}
                  >
                    Back
                  </Button>
                </div>
              </div>

              <div className="lg:col-span-5">
                <p className="label-caps text-muted">What the customer sees</p>
                <div className="mt-3 rounded-card border border-border bg-surface-2 p-5">
                  <div className="flex items-center gap-3">
                    <ShopAvatar name={shopName || "Shop"} logoUrl={logoUrl} />
                    <div>
                      <p className="text-body font-semibold">{shopName}</p>
                      <p className="text-caption text-muted">{address}</p>
                    </div>
                  </div>
                  <p className="mt-5 text-[16px] font-semibold">
                    How was your visit today?
                  </p>
                  <div className="mt-2 flex gap-2 text-[22px] text-gold">☆☆☆☆☆</div>
                  <p className="mt-3 text-caption text-muted">
                    Test opens the real page in a new tab, so you see exactly what they will.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: QR CODE */}
          {step === 4 && business && (
            <div className="mt-7 grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="space-y-5 lg:col-span-7">
                <div>
                  <p className="label-caps text-muted">Step 4 of 4</p>
                  <h1 className="mt-1 text-[24px] font-semibold heading-tight">
                    One code, and you are live.
                  </h1>
                  <p className="mt-1 text-small text-fg-2">
                    This is the code for your shop. Print it at A6 and stand it on the counter.
                  </p>
                </div>

                <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                  <div className="rounded-card border border-border bg-[#FFFDFC] p-4 text-center text-[#1E1216] shadow-card">
                    {qrDataUrl ? (
                      <img
                        src={qrDataUrl}
                        alt={`QR code for ${business.name}`}
                        width={212}
                        height={212}
                        className="mx-auto rounded-[12px]"
                      />
                    ) : (
                      <div className="flex h-[212px] w-[212px] items-center justify-center">
                        <QrCode className="h-12 w-12 text-muted" />
                      </div>
                    )}
                    <p className="mt-2 text-small font-semibold">{business.name}</p>
                    <p className="text-[11px] text-[#7A656B]">Scan to review</p>
                  </div>

                  <div className="flex-1 space-y-3">
                    <div>
                      <p className="label-caps text-muted">Your page</p>
                      <div className="mt-1.5 flex items-center justify-between rounded-control border border-border bg-surface-2 px-3 py-2">
                        <span className="truncate font-mono text-small">
                          /r/{business.slug}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            void navigator.clipboard.writeText(
                              `${window.location.origin}/r/${business.slug}`
                            );
                            pushToast("Link copied");
                          }}
                          aria-label="Copy link"
                          className="text-muted hover:text-fg"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Button type="button" size="sm" onClick={handleDownloadPdf}>
                        Download print card
                      </Button>
                      {qrDataUrl && (
                        <a href={qrDataUrl} download={`${business.slug}-qr-1024.png`}>
                          <Button type="button" variant="outline" size="sm">
                            Download PNG
                          </Button>
                        </a>
                      )}
                      <Link href={`/r/${business.slug}?test=1`} target="_blank">
                        <Button type="button" variant="outline" size="sm">
                          Test scan
                        </Button>
                      </Link>
                    </div>

                    <div className="rounded-control border border-green/30 bg-green/10 px-3.5 py-2.5 text-caption text-fg">
                      Live now. Scans start showing on the dashboard within a minute of the first customer.
                    </div>
                  </div>
                </div>

                <Button type="button" onClick={finishStep4} disabled={saving}>
                  {saving ? "Opening dashboard…" : "Go to dashboard"}
                </Button>
              </div>

              <div className="lg:col-span-5">
                <p className="label-caps text-muted">On the counter</p>
                <div className="mt-3 rounded-card border border-border bg-surface-2 p-6 text-center">
                  {qrDataUrl && (
                    <img
                      src={qrDataUrl}
                      alt="A6 card preview"
                      width={128}
                      height={128}
                      className="mx-auto rounded-[10px] border border-border bg-white p-2"
                    />
                  )}
                  <p className="mt-3 label-caps text-muted">Scan to review</p>
                  <p className="mt-2 text-caption text-fg-2">
                    A6, matte, 300 gsm. The standee is the same card on a folded base.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </OnboardingBackdrop>
  );
}
