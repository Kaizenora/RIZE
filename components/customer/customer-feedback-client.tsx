"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { ArrowLeft, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/primitives";
import { FEEDBACK_QUICK_TAGS } from "@/lib/format";

export function CustomerFeedbackClient({
  slug,
  businessName,
  initialRating,
  scanId,
  draftId,
}: {
  slug: string;
  businessName: string;
  initialRating: number;
  scanId: string | null;
  draftId: string | null;
}) {
  const router = useRouter();
  const storageKey = `rz_feedback_draft_${slug}`;

  const [message, setMessage] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [userEdited, setUserEdited] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [postedOpen, setPostedOpen] = useState(false);

  const openedAtRef = useRef<number>(Date.now());
  const draftIdRef = useRef<string | null>(draftId);
  const scrimRef = useRef<HTMLDivElement | null>(null);
  const sheetRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const rawOpened = window.sessionStorage.getItem(`rz_scan_${slug}_opened`);
    if (rawOpened) {
      const parsed = Number(rawOpened);
      if (Number.isFinite(parsed)) openedAtRef.current = parsed;
    }

    try {
      const saved = window.sessionStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved) as {
          message?: string;
          selectedTags?: string[];
          customerName?: string;
          customerPhone?: string;
        };
        if (parsed.message) setMessage(parsed.message);
        if (parsed.selectedTags) setSelectedTags(parsed.selectedTags);
        if (parsed.customerName) setCustomerName(parsed.customerName);
        if (parsed.customerPhone) setCustomerPhone(parsed.customerPhone);
      }
    } catch {
      // ignore
    }
  }, [slug, storageKey]);

  useEffect(() => {
    try {
      window.sessionStorage.setItem(
        storageKey,
        JSON.stringify({ message, selectedTags, customerName, customerPhone })
      );
    } catch {
      // ignore
    }
  }, [message, selectedTags, customerName, customerPhone, storageKey]);

  // GSAP Confirmation Popup Sheet Animation (220ms sheet ease-out 12px travel, 180ms scrim fade)
  useEffect(() => {
    if (!postedOpen) return;
    const mm = gsap.matchMedia();
    mm.add(
      {
        reduce: "(prefers-reduced-motion: reduce)",
        animate: "(prefers-reduced-motion: no-preference)",
      },
      (ctx) => {
        if (ctx.conditions?.reduce) return;
        gsap.fromTo(
          scrimRef.current,
          { opacity: 0 },
          { opacity: 1, duration: 0.18, ease: "power2.out" }
        );
        gsap.fromTo(
          sheetRef.current,
          { opacity: 0, y: 12 },
          { opacity: 1, y: 0, duration: 0.22, ease: "power3.out", clearProps: "transform" }
        );
      }
    );
    return () => mm.revert();
  }, [postedOpen]);

  const requestAutoDraft = async (
    tags: string[],
    mode: "default" | "shorter" | "rewrite" = "default"
  ) => {
    setGenerating(true);
    setError(null);
    try {
      const res = await fetch("/api/customer/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug,
          scanId,
          draftId: draftIdRef.current,
          action: "generate",
          rating: initialRating,
          chips: tags,
          ownWords: userEdited && mode !== "default" ? message : "",
          mode,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        text?: string;
        draft?: { id: string };
      };
      if (data.draft?.id) draftIdRef.current = data.draft.id;
      if (data.text) {
        setMessage(data.text);
      }
    } finally {
      setGenerating(false);
    }
  };

  const toggleTag = (tag: string) => {
    const next = selectedTags.includes(tag)
      ? selectedTags.filter((t) => t !== tag)
      : [...selectedTags, tag];
    setSelectedTags(next);

    // Automatically generate a review draft from the selected tags when the user hasn't typed custom text
    if (next.length > 0 && (!userEdited || !message.trim())) {
      void requestAutoDraft(next, "default");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmed = message.trim();
    if (trimmed.length < 10) {
      setError("Please write at least 10 characters or tap a tag to draft one.");
      return;
    }
    if (trimmed.length > 600) {
      setError("Keep your review under 600 characters.");
      return;
    }

    const phoneClean = customerPhone.trim().replace(/\s+/g, "");
    if (phoneClean && !/^\d{10}$/.test(phoneClean)) {
      setError("Enter a 10 digit phone number or leave it blank.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/customer/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug,
          scanId,
          draftId: draftIdRef.current,
          rating: initialRating,
          tags: selectedTags,
          message: trimmed,
          customerName,
          customerPhone: phoneClean,
          honeypot,
          openedAtMs: openedAtRef.current,
        }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!data.ok) {
        setError(data.error ?? "Could not post review. Try again.");
      } else {
        setPostedOpen(true);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDone = () => {
    window.sessionStorage.removeItem(storageKey);
    window.sessionStorage.removeItem(`rz_scan_${slug}`);
    window.sessionStorage.removeItem(`rz_scan_${slug}_opened`);
    router.push(`/r/${slug}`);
  };

  return (
    <div className="min-h-screen bg-bg text-fg flex flex-col items-center justify-center sm:py-6 sm:px-4">
      <div className="relative flex min-h-screen w-full max-w-[420px] flex-col justify-between overflow-hidden bg-surface px-5 pt-5 pb-8 sm:min-h-[820px] sm:rounded-phone sm:border sm:border-border sm:shadow-floating">
        {/* Form stays mounted underneath while popup is up */}
        <div
          aria-hidden={postedOpen}
          className={postedOpen ? "pointer-events-none select-none" : ""}
        >
          {/* Top bar */}
          <div className="flex items-center justify-between">
            <Link
              href={`/r/${slug}`}
              aria-label="Go back"
              className="flex h-9 w-9 items-center justify-center rounded-pill text-fg-2 hover:bg-surface-2 hover:text-fg"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <span className="text-small font-medium text-muted">{businessName}</span>
          </div>

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div>
              <h1 className="text-[24px] font-semibold heading-tight">
                Tell us what went wrong
              </h1>
              <p className="mt-1 text-small text-fg-2">
                Pick a few tags and we will draft the review, or write in your own words.
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <span className="rounded-pill bg-amber/20 px-2.5 py-0.5 text-caption font-semibold text-amber">
                {initialRating} star
              </span>
              <span className="text-caption text-muted">
                You can change this by going back
              </span>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-control border border-red/30 bg-red/10 px-3.5 py-2.5 text-small text-red"
              >
                {error}
              </div>
            )}

            {/* Quick tags above the box (same pattern as 4-5 star flow; tapping auto-drafts) */}
            <div>
              <p className="label-caps text-muted">Quick tags</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {FEEDBACK_QUICK_TAGS.map((tag) => {
                  const active = selectedTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleTag(tag)}
                      className={`rounded-pill border px-3 py-1.5 text-caption font-medium transition-colors duration-150 ${
                        active
                          ? "border-crimson bg-crimson/12 text-crimson dark:border-crimson-dark dark:bg-crimson-dark/20 dark:text-crimson-dark"
                          : "border-border bg-surface-2 text-fg hover:bg-surface"
                      }`}
                    >
                      {active ? `✓ ${tag}` : tag}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Draft / Message Box */}
            <div className="rounded-card border border-border bg-surface-2 p-3.5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="label-caps text-muted">Your draft, edit anything</span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    disabled={generating}
                    onClick={() => void requestAutoDraft(selectedTags, "shorter")}
                    className="rounded-pill border border-border bg-surface px-2.5 py-0.5 text-[11px] font-medium text-fg-2 hover:text-fg disabled:opacity-50"
                  >
                    Shorter
                  </button>
                  <button
                    type="button"
                    disabled={generating}
                    onClick={() => void requestAutoDraft(selectedTags, "rewrite")}
                    className="rounded-pill border border-border bg-surface px-2.5 py-0.5 text-[11px] font-medium text-fg-2 hover:text-fg disabled:opacity-50"
                  >
                    Rewrite
                  </button>
                </div>
              </div>

              {generating ? (
                <div className="space-y-2 py-3" aria-label="Writing draft">
                  <div className="h-4 w-full animate-pulse rounded bg-border" />
                  <div className="h-4 w-11/12 animate-pulse rounded bg-border" />
                  <div className="h-4 w-2/3 animate-pulse rounded bg-border" />
                </div>
              ) : (
                <Textarea
                  rows={4}
                  maxLength={600}
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    setUserEdited(true);
                  }}
                  placeholder="Tap quick tags above to generate a draft, or write what happened…"
                  aria-label="Your review"
                  className="border-transparent bg-transparent p-0 focus-visible:ring-0"
                />
              )}

              <div className="mt-2 flex items-center justify-between border-t border-border pt-2 text-caption text-muted">
                <span className="font-mono tabular-nums">{message.length} / 600</span>
                <span>Minimum 10 characters</span>
              </div>
            </div>

            {/* Optional name and phone */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="fb-name" className="block text-caption font-medium">
                  Your name <span className="text-muted">(optional)</span>
                </label>
                <Input
                  id="fb-name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Meera S."
                  className="mt-1"
                />
              </div>
              <div>
                <label htmlFor="fb-phone" className="block text-caption font-medium">
                  Phone <span className="text-muted">(optional)</span>
                </label>
                <Input
                  id="fb-phone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value.replace(/\D/g, ""))}
                  placeholder="10 digit number"
                  className="mt-1"
                />
              </div>
            </div>
            <p className="!mt-1.5 text-caption text-muted">
              Optional. Never shown publicly.
            </p>

            {/* Hidden honeypot field */}
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
              className="sr-only"
            />

            <div className="pt-2 space-y-2 text-center">
              <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={submitting || generating}
              >
                {submitting ? "Posting…" : "Post review"}
              </Button>
              <p className="text-[11px] text-muted">
                You can close this tab afterwards.
              </p>
            </div>
          </form>
        </div>

        {/* Confirmation Popup Over the Page (Done only, no X, no tap-outside, no auto-dismiss) */}
        {postedOpen && (
          <div
            ref={scrimRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="posted-title"
            className="fixed inset-0 z-50 flex items-end justify-center bg-ink/44 backdrop-blur-[2.5px] sm:items-center sm:p-4"
          >
            <div
              ref={sheetRef}
              className="w-full rounded-t-[26px] border border-border bg-surface px-6 pt-3 pb-7 text-center shadow-card sm:w-[320px] sm:rounded-[26px] sm:pt-6"
            >
              {/* Grabber on phone */}
              <div className="mx-auto mb-5 h-1 w-9 rounded-pill bg-border sm:hidden" />

              <span className="mx-auto flex h-[52px] w-[52px] items-center justify-center rounded-pill bg-green/15 text-green">
                <Check className="h-6 w-6" />
              </span>

              <h2
                id="posted-title"
                className="mt-4 text-[19.5px] font-semibold tracking-tight text-fg"
              >
                Review posted
              </h2>
              <p className="mt-1.5 text-small text-fg-2">
                Thank you for taking the time.
              </p>
              <p className="mt-2 text-caption text-muted">
                {initialRating} {initialRating === 1 ? "star" : "stars"} · {businessName}
              </p>

              <Button
                type="button"
                size="lg"
                className="mt-6 w-full"
                onClick={handleDone}
              >
                Done
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
