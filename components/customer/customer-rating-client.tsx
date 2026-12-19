"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, ExternalLink, Moon, Pencil, Plus, Star, Sun } from "lucide-react";
import { ShopAvatar } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/primitives";
import { STAR_WORDS } from "@/lib/format";
import { useTheme } from "@/components/theme-provider";
import type { ReplyLanguage } from "@/lib/types";

interface PublicBusinessInfo {
  id: string;
  slug: string;
  name: string;
  city: string;
  address: string | null;
  logoUrl: string | null;
  replyLanguage: ReplyLanguage;
  writeReviewUrl: string | null;
}

export function CustomerRatingClient({
  business,
  chips,
  isTest,
}: {
  business: PublicBusinessInfo;
  chips: string[];
  isTest: boolean;
}) {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();

  const [step, setStep] = useState<"rate" | "draft" | "copied">("rate");
  const [rating, setRating] = useState<number>(0);
  const [selectedChips, setSelectedChips] = useState<string[]>([]);
  const [customTagOpen, setCustomTagOpen] = useState(false);
  const [customTag, setCustomTag] = useState("");
  const [draftText, setDraftText] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [copyBlocked, setCopyBlocked] = useState(false);
  const [openedExternal, setOpenedExternal] = useState(false);
  const [postedResponse, setPostedResponse] = useState<"yes" | "not_yet" | null>(
    null
  );

  const scanIdRef = useRef<string | null>(null);
  const draftIdRef = useRef<string | null>(null);
  const advanceTimerRef = useRef<number | null>(null);
  const draftTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const key = `rz_scan_${business.slug}`;
    let sessionId = window.sessionStorage.getItem(key);
    if (!sessionId) {
      sessionId = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      window.sessionStorage.setItem(key, sessionId);
      window.sessionStorage.setItem(`${key}_opened`, String(Date.now()));
    }

    void fetch("/api/customer/scan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug: business.slug, sessionId, isTest }),
    })
      .then((r) => r.json())
      .then((d: { ok?: boolean; scanId?: string }) => {
        if (d.scanId) {
          scanIdRef.current = d.scanId;
          window.sessionStorage.setItem(`${key}_scanId`, d.scanId);
        }
      })
      .catch(() => {});
  }, [business.slug, isTest]);

  const requestDraft = async (
    nextRating: number,
    nextChips: string[],
    nextOwnWords: string,
    mode: "default" | "shorter" | "rewrite" | "hinglish" = "default"
  ) => {
    setGenerating(true);
    try {
      const res = await fetch("/api/customer/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: business.slug,
          scanId: scanIdRef.current,
          draftId: draftIdRef.current,
          action: "generate",
          rating: nextRating,
          chips: nextChips,
          ownWords: nextOwnWords,
          mode,
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        text?: string;
        draft?: { id: string };
      };
      if (data.draft?.id) draftIdRef.current = data.draft.id;
      if (data.text) setDraftText(data.text);
    } finally {
      setGenerating(false);
    }
  };

  const handleStarTap = async (star: number) => {
    if (advanceTimerRef.current) {
      window.clearTimeout(advanceTimerRef.current);
    }
    setRating(star);

    const res = await fetch("/api/customer/draft", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug: business.slug,
        scanId: scanIdRef.current,
        draftId: draftIdRef.current,
        action: "rate",
        rating: star,
      }),
    }).catch(() => null);

    if (res?.ok) {
      const d = (await res.json()) as { draft?: { id: string } };
      if (d.draft?.id) draftIdRef.current = d.draft.id;
    }

    advanceTimerRef.current = window.setTimeout(() => {
      if (star >= 4) {
        setStep("draft");
        if (!draftText) {
          void requestDraft(star, selectedChips, customTag, "default");
        }
      } else {
        const qs = new URLSearchParams({
          rating: String(star),
          ...(scanIdRef.current ? { scanId: scanIdRef.current } : {}),
          ...(draftIdRef.current ? { draftId: draftIdRef.current } : {}),
        });
        router.push(`/r/${business.slug}/feedback?${qs.toString()}`);
      }
    }, 250);
  };

  const toggleChip = (label: string) => {
    const next = selectedChips.includes(label)
      ? selectedChips.filter((c) => c !== label)
      : [...selectedChips, label];
    setSelectedChips(next);
    void requestDraft(rating || 5, next, customTag, "default");
  };

  const handleCopyAndAdvance = async () => {
    setCopyBlocked(false);
    try {
      await navigator.clipboard.writeText(draftText);
    } catch {
      setCopyBlocked(true);
      draftTextareaRef.current?.select();
    }

    await fetch("/api/customer/draft", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug: business.slug,
        scanId: scanIdRef.current,
        draftId: draftIdRef.current,
        action: "copy",
        finalText: draftText,
      }),
    }).catch(() => {});

    setStep("copied");
  };

  const handleOpenReviewBox = () => {
    setOpenedExternal(true);
    void fetch("/api/customer/draft", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug: business.slug,
        scanId: scanIdRef.current,
        draftId: draftIdRef.current,
        action: "open_google",
      }),
    });
    if (business.writeReviewUrl) {
      window.open(business.writeReviewUrl, "_blank", "noopener,noreferrer");
    }
  };

  const handleMarkPosted = async (posted: boolean) => {
    setPostedResponse(posted ? "yes" : "not_yet");
    if (posted) {
      await fetch("/api/customer/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: business.slug,
          scanId: scanIdRef.current,
          draftId: draftIdRef.current,
          action: "mark_posted",
          finalText: draftText,
        }),
      });
    }
  };

  const resetSession = () => {
    setStep("rate");
    setRating(0);
    setSelectedChips([]);
    setCustomTag("");
    setDraftText("");
    setOpenedExternal(false);
    setPostedResponse(null);
    draftIdRef.current = null;
  };

  const streetLine = business.address
    ? business.address.split(",").slice(1, 3).join(",").trim() || business.city
    : business.city;

  return (
    <div className="min-h-screen bg-bg text-fg flex flex-col items-center justify-center sm:py-6 sm:px-4">
      <div className="relative flex min-h-screen w-full max-w-[420px] flex-col justify-between bg-surface px-5 pt-6 pb-8 sm:min-h-[820px] sm:rounded-phone sm:border sm:border-border sm:shadow-floating">
        {/* Theme toggle subtle top right */}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle theme"
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-pill text-muted hover:bg-surface-2 hover:text-fg"
        >
          {theme === "dark" ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
        </button>

        {/* SCREEN 1 & 2: FIRST LOAD + STAR TAPPED */}
        {step === "rate" && (
          <>
            <div className="my-auto flex flex-col items-center text-center pt-8">
              <ShopAvatar name={business.name} logoUrl={business.logoUrl} size="lg" />
              <h1 className="mt-3 text-[18px] font-semibold heading-tight">
                {business.name}
              </h1>
              <p className="mt-0.5 text-small text-muted">{streetLine}</p>

              <h2 className="mt-8 text-[24px] font-semibold heading-tight">
                How was your visit today?
              </h2>
              <p className="mt-2 max-w-[30ch] text-small text-fg-2">
                Tap a star. It takes about twenty seconds and helps the next customer.
              </p>

              {/* Five Large Tappable Stars (>= 44px) */}
              <div
                role="radiogroup"
                aria-label="Rate your visit"
                className="mt-7 flex items-center justify-center gap-2.5"
              >
                {[1, 2, 3, 4, 5].map((star) => {
                  const filled = star <= rating;
                  return (
                    <button
                      key={star}
                      type="button"
                      role="radio"
                      aria-checked={rating === star}
                      aria-label={`${star} ${star === 1 ? "star" : "stars"} — ${STAR_WORDS[star]}`}
                      onClick={() => void handleStarTap(star)}
                      className="flex h-12 w-12 items-center justify-center rounded-control transition-transform duration-150 active:scale-95"
                    >
                      <Star
                        className={`h-9 w-9 transition-colors duration-150 ${
                          filled
                            ? "fill-gold text-gold"
                            : "text-muted/60 hover:text-gold"
                        }`}
                        strokeWidth={1.6}
                      />
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 min-h-[44px]">
                {rating === 0 ? (
                  <>
                    <p className="text-small font-medium text-fg-2">
                      Nothing picked yet
                    </p>
                    <p className="mt-0.5 text-caption text-muted">
                      One tap, that is the whole thing
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-[15px] font-semibold text-crimson dark:text-crimson-dark">
                      {STAR_WORDS[rating]}
                    </p>
                    <p className="mt-0.5 text-caption text-muted">
                      Tap again to change
                    </p>
                  </>
                )}
              </div>
            </div>

            <div className="mt-8 space-y-3 text-center">
              <div className="rounded-control border border-border bg-surface-2 px-4 py-3 text-left text-caption text-fg-2 flex items-start gap-2.5">
                <Star className="h-3.5 w-3.5 shrink-0 fill-gold text-gold mt-0.5" />
                <span>
                  Your words, in your own voice. You decide what to do with them.
                </span>
              </div>
              <p className="text-[11px] text-muted">Powered by RIZE</p>
            </div>
          </>
        )}

        {/* SCREEN 3: 4 TO 5 BRANCH — DRAFT SCREEN */}
        {step === "draft" && (
          <>
            <div className="space-y-5">
              {/* Sticky Shop Identity */}
              <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-surface pb-3 pr-8">
                <div className="flex items-center gap-2.5">
                  <ShopAvatar name={business.name} logoUrl={business.logoUrl} size="sm" />
                  <div>
                    <p className="text-small font-semibold">{business.name}</p>
                    <p className="text-[11px] text-muted">{streetLine}</p>
                  </div>
                </div>
                <span className="text-[11px] text-muted">Verified</span>
              </div>

              {/* Stars and label */}
              <div className="text-center">
                <div className="flex justify-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={`h-5 w-5 ${
                        s <= rating ? "fill-gold text-gold" : "text-muted/40"
                      }`}
                    />
                  ))}
                </div>
                <p className="mt-1 text-caption font-semibold text-crimson dark:text-crimson-dark">
                  {STAR_WORDS[rating] || "Loved it"}
                </p>

                <h2 className="mt-3 text-[22px] font-semibold heading-tight">
                  Thanks, that made our day
                </h2>
                <p className="mt-1 text-small text-fg-2">
                  Pick a few words, we will write the first draft.
                </p>
              </div>

              {/* Keyword Chips ABOVE the draft box */}
              <div>
                <p className="label-caps text-muted">What stood out</p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {chips.map((chip) => {
                    const active = selectedChips.includes(chip);
                    return (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => toggleChip(chip)}
                        className={`rounded-pill border px-3 py-1.5 text-caption font-medium transition-colors duration-150 ${
                          active
                            ? "border-crimson bg-crimson/12 text-crimson dark:border-crimson-dark dark:bg-crimson-dark/20 dark:text-crimson-dark"
                            : "border-border bg-surface-2 text-fg hover:bg-surface"
                        }`}
                      >
                        {chip}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => setCustomTagOpen((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-pill border border-dashed border-border px-3 py-1.5 text-caption text-muted hover:text-fg"
                  >
                    <Plus className="h-3 w-3" />
                    Add my own
                  </button>
                </div>

                {customTagOpen && (
                  <div className="mt-2.5 flex gap-2">
                    <Input
                      value={customTag}
                      onChange={(e) => setCustomTag(e.target.value)}
                      placeholder="Add a detail in your own words…"
                      className="h-9 text-small"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        void requestDraft(rating || 5, selectedChips, customTag, "default")
                      }
                    >
                      Apply
                    </Button>
                  </div>
                )}
              </div>

              {/* Draft Box */}
              <div className="rounded-card border border-border bg-surface-2 p-4">
                <div className="flex items-center justify-between">
                  <span className="label-caps text-muted">
                    Your draft, edit anything
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditing(true);
                      draftTextareaRef.current?.focus();
                    }}
                    className="inline-flex items-center gap-1 text-caption font-medium text-crimson dark:text-crimson-dark"
                  >
                    <Pencil className="h-3 w-3" />
                    Edit
                  </button>
                </div>

                {generating ? (
                  <div className="mt-3 space-y-2 py-2" aria-label="Preparing draft">
                    <div className="h-4 w-full animate-pulse rounded bg-border" />
                    <div className="h-4 w-11/12 animate-pulse rounded bg-border" />
                    <div className="h-4 w-3/4 animate-pulse rounded bg-border" />
                  </div>
                ) : (
                  <Textarea
                    ref={draftTextareaRef}
                    rows={4}
                    value={draftText}
                    onChange={(e) => setDraftText(e.target.value)}
                    onBlur={() => {
                      setIsEditing(false);
                      void fetch("/api/customer/draft", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          slug: business.slug,
                          draftId: draftIdRef.current,
                          action: "save_edit",
                          finalText: draftText,
                        }),
                      });
                    }}
                    className={`mt-2.5 border-transparent bg-transparent p-0 text-body focus-visible:ring-0 ${
                      isEditing ? "bg-surface p-2 border-border" : ""
                    }`}
                  />
                )}

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5">
                  <span className="text-caption text-muted tabular-nums">
                    {draftText.length} characters
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        void requestDraft(rating || 5, selectedChips, customTag, "shorter")
                      }
                      className="rounded-pill border border-border bg-surface px-2.5 py-0.5 text-[11px] font-medium text-fg-2 hover:text-fg"
                    >
                      Shorter
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void requestDraft(rating || 5, selectedChips, customTag, "rewrite")
                      }
                      className="rounded-pill border border-border bg-surface px-2.5 py-0.5 text-[11px] font-medium text-fg-2 hover:text-fg"
                    >
                      Rewrite
                    </button>
                    {business.replyLanguage === "english" && (
                      <button
                        type="button"
                        onClick={() =>
                          void requestDraft(rating || 5, selectedChips, customTag, "hinglish")
                        }
                        className="rounded-pill border border-border bg-surface px-2.5 py-0.5 text-[11px] font-medium text-fg-2 hover:text-fg"
                      >
                        Hinglish
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Pinned Copy Button */}
            <div className="mt-6 space-y-2 text-center">
              <Button
                type="button"
                size="lg"
                className="w-full"
                disabled={generating || !draftText.trim()}
                onClick={() => void handleCopyAndAdvance()}
              >
                Copy this review
              </Button>
              <p className="text-[11px] text-muted">
                You paste it yourself, nothing posts on its own
              </p>
            </div>
          </>
        )}

        {/* SCREEN 4: COPIED STATE (The ONLY customer screen that mentions Google) */}
        {step === "copied" && (
          <>
            <div className="space-y-5 pt-4">
              <div className="flex flex-col items-center text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-pill bg-green/15 text-green">
                  <Check className="h-6 w-6" />
                </span>
                <h2 className="mt-3 text-[22px] font-semibold heading-tight">
                  Copied. Now paste it on Google
                </h2>
                <p className="mt-1 max-w-[30ch] text-small text-fg-2">
                  Google opens on the review box. Long press the box, paste, then Post.
                </p>
              </div>

              {copyBlocked && (
                <p className="rounded-control border border-amber/35 bg-amber/10 px-3 py-2 text-caption text-fg">
                  Select the text below and tap Copy again if your browser blocked clipboard access.
                </p>
              )}

              <div className="rounded-card border border-border bg-surface-2 p-4">
                <p className="label-caps text-muted">Copied text</p>
                <p className="mt-2 select-all text-body text-fg">{draftText}</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void navigator.clipboard.writeText(draftText)}
                >
                  <Copy className="h-4 w-4" />
                  Copy again
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setStep("draft")}
                >
                  Edit review
                </Button>
              </div>

              {openedExternal && (
                <div className="rounded-card border border-border bg-surface-2 p-4 text-center space-y-2.5">
                  <p className="text-small font-semibold">Did you post it?</p>
                  {postedResponse === "yes" ? (
                    <p className="text-small text-green font-medium">
                      Thank you. That helps us a lot.
                    </p>
                  ) : (
                    <div className="flex justify-center gap-2.5">
                      <Button size="sm" onClick={() => void handleMarkPosted(true)}>
                        Yes
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void handleMarkPosted(false)}
                      >
                        Not yet
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="mt-6 space-y-2.5 text-center">
              <Button
                type="button"
                size="lg"
                className="w-full"
                onClick={handleOpenReviewBox}
              >
                Open Google review page
                <ExternalLink className="h-4 w-4" />
              </Button>
              <p className="text-[11px] text-muted">
                Opens {business.name} on Google Maps
              </p>
              <button
                type="button"
                onClick={resetSession}
                className="text-caption font-medium text-fg-2 hover:text-fg"
              >
                Not now, back to the shop
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
