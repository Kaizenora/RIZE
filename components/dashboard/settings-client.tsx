"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Check, ExternalLink, Lock, MapPin, Upload } from "lucide-react";
import { PageTopBar } from "@/components/persistent-shell";
import { ShopAvatar } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import { Card, CardInset, Input, Textarea } from "@/components/ui/primitives";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SHOP_CATEGORIES } from "@/lib/tokens";
import { PageReveal } from "@/lib/motion";
import { useToast } from "@/components/toast-provider";
import type { Business, PlanTier, ReplyLanguage, ReplyTone } from "@/lib/types";

export function SettingsClient({
  overview,
}: {
  overview: {
    business: Business;
    plan: PlanTier | null;
    daysLeft: number;
    unseenFeedbackCount: number;
  };
}) {
  const { pushToast } = useToast();
  const [business, setBusiness] = useState<Business>(overview.business);
  const [email, setEmail] = useState(overview.business.contactEmail);
  const [replyTone, setReplyTone] = useState<ReplyTone>(overview.business.replyTone);
  const [replyLanguage, setReplyLanguage] = useState<ReplyLanguage>(
    overview.business.replyLanguage
  );
  const [aboutBusiness, setAboutBusiness] = useState(
    overview.business.aboutBusiness ?? ""
  );
  const [mapsUrl, setMapsUrl] = useState(overview.business.googleMapsUrl ?? "");
  const [mapsWarning, setMapsWarning] = useState<string | null>(null);
  const [shopName, setShopName] = useState(overview.business.name);
  const [ownerName, setOwnerName] = useState(overview.business.ownerName);
  const [contactPhone, setContactPhone] = useState(
    overview.business.contactPhone ?? ""
  );
  const [address, setAddress] = useState(overview.business.address ?? "");
  const [category, setCategory] = useState(overview.business.category ?? "jewellery");
  const [slug, setSlug] = useState(overview.business.slug);
  const [logoUrl, setLogoUrl] = useState<string | null>(overview.business.logoUrl);

  const [savingBlock, setSavingBlock] = useState<string | null>(null);
  const [replyDirty, setReplyDirty] = useState(false);

  const saveBlock = async (block: "account" | "reply_prefs" | "maps_link" | "profile") => {
    setSavingBlock(block);
    setMapsWarning(null);
    try {
      const payload =
        block === "account"
          ? { block, contactEmail: email }
          : block === "reply_prefs"
          ? { block, replyTone, replyLanguage, aboutBusiness }
          : block === "maps_link"
          ? { block, googleMapsUrl: mapsUrl }
          : {
              block,
              shopName,
              ownerName,
              contactPhone,
              address,
              category,
              slug,
              logoUrl,
            };

      const res = await fetch("/api/owner/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        warning?: string | null;
        message?: string;
        business?: Business;
      };
      if (!data.ok) {
        pushToast(data.error ?? "Could not save", "error");
        return;
      }
      if (data.business) setBusiness(data.business);
      if (data.warning) setMapsWarning(data.warning);
      if (block === "reply_prefs") setReplyDirty(false);
      pushToast(data.message ?? "Saved");
    } finally {
      setSavingBlock(null);
    }
  };

  return (
    <>
      <PageTopBar
        kicker="Settings"
        title="Settings"
        subtitle="Five blocks, each saving on its own. Your drafts and reply tone live here."
        actions={
          <Link href={`/r/${business.slug}`} target="_blank">
            <Button variant="outline" size="sm">
              Preview customer page
              <ExternalLink className="h-3.5 w-3.5" />
            </Button>
          </Link>
        }
      />
      <PageReveal>
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Main 5 blocks */}
          <div className="space-y-6 xl:col-span-9">
            {/* Block 1: Account */}
            <Card id="block-account" className="p-6">
              <h2 className="text-[17px] font-semibold">Account</h2>
              <p className="mt-0.5 text-small text-fg-2">
                The email you sign in with. Changing it sends a confirmation to the new address.
              </p>
              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="flex-1"
                />
                <span className="inline-flex h-10 items-center gap-1.5 rounded-pill bg-green/15 px-3 text-caption font-medium text-green">
                  <Check className="h-3.5 w-3.5" />
                  Verified
                </span>
                <Button
                  size="sm"
                  disabled={savingBlock === "account"}
                  onClick={() => void saveBlock("account")}
                >
                  Save details
                </Button>
              </div>
            </Card>

            {/* Block 2: Reply preferences */}
            <Card id="block-reply" className="p-6 space-y-4">
              <div>
                <h2 className="text-[17px] font-semibold">Reply preferences</h2>
                <p className="mt-0.5 text-small text-fg-2">
                  These go into every draft. Change the tone once and all future replies follow.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div>
                  <label className="block text-small font-medium">Reply tone</label>
                  <Select
                    value={replyTone}
                    onValueChange={(v) => {
                      setReplyTone(v as ReplyTone);
                      setReplyDirty(true);
                    }}
                  >
                    <SelectTrigger className="mt-1.5">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="friendly">Friendly</SelectItem>
                      <SelectItem value="formal">Formal</SelectItem>
                      <SelectItem value="casual">Casual</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="block text-small font-medium">Reply language</label>
                  <Select
                    value={replyLanguage}
                    onValueChange={(v) => {
                      setReplyLanguage(v as ReplyLanguage);
                      setReplyDirty(true);
                    }}
                  >
                    <SelectTrigger className="mt-1.5">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="english">English</SelectItem>
                      <SelectItem value="hindi">Hindi</SelectItem>
                      <SelectItem value="marathi">Marathi</SelectItem>
                      <SelectItem value="hinglish">Hinglish</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-small font-medium text-muted">
                    <Lock className="h-3.5 w-3.5" />
                    Auto-reply mode
                  </label>
                  <Select disabled value="off">
                    <SelectTrigger className="mt-1.5">
                      <SelectValue placeholder="Off" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="off">Off</SelectItem>
                      <SelectItem value="four_five">Only for 4-5 star reviews</SelectItem>
                      <SelectItem value="all">All new reviews</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="mt-1 text-[11px] text-muted">
                    Needs Google Business Profile access. Coming February 2027.
                  </p>
                </div>
              </div>

              <div>
                <label htmlFor="about-biz" className="block text-small font-medium">
                  About your business
                </label>
                <Textarea
                  id="about-biz"
                  rows={3}
                  maxLength={1000}
                  value={aboutBusiness}
                  onChange={(e) => {
                    setAboutBusiness(e.target.value);
                    setReplyDirty(true);
                  }}
                  placeholder="Tone and brand notes our AI weaves into every Google reply…"
                  className="mt-1.5"
                />
                <div className="mt-1.5 flex items-center justify-between text-caption text-muted">
                  <span>Tone and brand notes our AI weaves into every Google reply.</span>
                  <span className="font-mono tabular-nums">
                    {aboutBusiness.length} / 1000
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-border pt-4">
                <p className="text-caption text-fg-2">
                  Auto-reply turns on when Google Business Profile access is approved. Until then you get a suggested reply for every review, ready to copy.
                </p>
                <Button
                  size="sm"
                  disabled={savingBlock === "reply_prefs"}
                  onClick={() => void saveBlock("reply_prefs")}
                >
                  Save reply settings
                </Button>
              </div>
            </Card>

            {/* Block 3: Google Maps link */}
            <Card id="block-maps" className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-[17px] font-semibold">Google Maps link</h2>
                  <p className="mt-0.5 text-small text-fg-2">
                    If this opens the wrong location, update it here and we&apos;ll check it before saving.
                  </p>
                </div>
                <span className="rounded-pill bg-green/15 px-2.5 py-0.5 text-caption font-medium text-green">
                  Checked
                </span>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <Input
                  value={mapsUrl}
                  onChange={(e) => setMapsUrl(e.target.value)}
                  className="flex-1 font-mono text-small"
                />
                <Button
                  variant="outline"
                  size="sm"
                  disabled={savingBlock === "maps_link"}
                  onClick={() => void saveBlock("maps_link")}
                >
                  Check link
                </Button>
              </div>

              {mapsWarning && (
                <div className="rounded-control border border-amber/35 bg-amber/10 px-4 py-2.5 text-small text-fg">
                  {mapsWarning}
                </div>
              )}

              <CardInset className="flex items-center justify-between p-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-control bg-crimson/12 text-crimson dark:text-crimson-dark">
                    <MapPin className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-body font-semibold">
                      {business.resolvedPlace || business.name}
                    </p>
                    <p className="text-caption text-fg-2">{business.address}</p>
                    <p className="text-[11px] font-medium text-green">
                      Place id matched · write-review link ready
                    </p>
                  </div>
                </div>
                {business.writeReviewUrl && (
                  <a
                    href={business.writeReviewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-caption font-medium text-crimson hover:underline dark:text-crimson-dark"
                  >
                    Test tab
                  </a>
                )}
              </CardInset>
            </Card>

            {/* Block 4: Business profile */}
            <Card id="block-profile" className="p-6 space-y-4">
              <div>
                <h2 className="text-[17px] font-semibold">Business profile</h2>
                <p className="mt-0.5 text-small text-fg-2">
                  This is what the customer sees at the top of the review page.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div>
                  <label className="block text-small font-medium">Shop name</label>
                  <Input
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <label className="block text-small font-medium">Owner name</label>
                  <Input
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <label className="block text-small font-medium">Contact number</label>
                  <Input
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <label className="block text-small font-medium">Shop address</label>
                  <Input
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <label className="block text-small font-medium">Category</label>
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
                  <label className="block text-small font-medium">Page link (90d redirect)</label>
                  <Input
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    className="mt-1.5 font-mono text-small"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-4">
                <div className="flex items-center gap-3">
                  <ShopAvatar name={shopName} logoUrl={logoUrl} />
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-pill border border-border bg-surface-2 px-3 py-1.5 text-caption font-medium hover:bg-surface">
                    <Upload className="h-3.5 w-3.5" />
                    Replace logo
                    <input
                      type="file"
                      accept="image/png,image/jpeg"
                      className="sr-only"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const r = new FileReader();
                        r.onload = () => setLogoUrl(String(r.result));
                        r.readAsDataURL(f);
                      }}
                    />
                  </label>
                </div>

                <Button
                  size="sm"
                  disabled={savingBlock === "profile"}
                  onClick={() => void saveBlock("profile")}
                >
                  Save profile
                </Button>
              </div>
            </Card>

            {/* Block 5: Google connection placeholder */}
            <Card id="block-google" className="p-6 space-y-4">
              <div>
                <h2 className="text-[17px] font-semibold">Google connection</h2>
                <p className="mt-0.5 text-small text-fg-2">
                  Review sync and replies from inside the app switch on when Google approves access.
                </p>
              </div>

              <CardInset className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-pill border border-border bg-surface font-semibold text-fg">
                    G
                  </span>
                  <div>
                    <p className="text-body font-semibold">
                      {business.name} · {business.city ?? "Pune"}
                    </p>
                    <p className="text-caption text-muted">
                      Reviews, replies and ratings stay manual until this connects.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="rounded-pill border border-border bg-surface px-3 py-1 text-caption text-muted">
                    Not connected
                  </span>
                  <Button variant="outline" size="sm" disabled>
                    Connect Google
                  </Button>
                </div>
              </CardInset>

              <p className="text-caption text-muted">
                Until then, every reply you approve is one you paste on Google yourself.
              </p>
            </Card>
          </div>

          {/* Right Sticky Index Rail */}
          <div className="xl:col-span-3">
            <Card className="sticky top-6 p-5 space-y-4">
              <p className="label-caps text-muted">On this page</p>
              <nav className="space-y-2.5 text-small">
                {[
                  { id: "block-account", label: "Account", state: "Saved" },
                  {
                    id: "block-reply",
                    label: "Reply preferences",
                    state: replyDirty ? "Editing" : "Saved",
                  },
                  { id: "block-maps", label: "Google Maps link", state: "Checked" },
                  { id: "block-profile", label: "Business profile", state: "Saved" },
                  { id: "block-google", label: "Google connection", state: "Locked" },
                ].map((row) => (
                  <a
                    key={row.id}
                    href={`#${row.id}`}
                    className="flex items-center justify-between rounded-[8px] px-2 py-1 hover:bg-surface-2"
                  >
                    <span className="text-fg">{row.label}</span>
                    <span className="text-caption text-muted">{row.state}</span>
                  </a>
                ))}
              </nav>

              <div className="border-t border-border pt-3">
                <p className="text-small font-medium text-green">✓ One thing at a time</p>
                <p className="mt-1 text-caption text-fg-2">
                  Each block saves on its own, so a half finished edit never touches the rest of your settings.
                </p>
              </div>
            </Card>
          </div>
        </div>
      </PageReveal>
    </>
  );
}
