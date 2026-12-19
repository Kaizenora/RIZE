import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { generateCustomerReviewDraft, buildReviewFallbackTemplate } from "@/lib/ai";
import { getBusinessBySlugOrRedirect, readStore, updateStore } from "@/lib/store";
import { syncDraftToSupabase, syncReviewToSupabase } from "@/lib/supabase-sync";
import type { DraftStatus, ReplyLanguage, ReviewItem } from "@/lib/types";

export async function POST(req: NextRequest) {
  const body = (await req.json()) as {
    slug?: string;
    scanId?: string | null;
    draftId?: string | null;
    action: "rate" | "generate" | "save_edit" | "copy" | "open_google" | "mark_posted";
    rating?: number;
    chips?: string[];
    ownWords?: string;
    finalText?: string;
    mode?: "default" | "shorter" | "rewrite" | "hinglish";
  };

  const { business } = getBusinessBySlugOrRedirect((body.slug ?? "").trim());
  if (!business) {
    return NextResponse.json({ ok: false, error: "Shop not found" }, { status: 404 });
  }

  if (business.status === "paused" || business.status === "expired") {
    return NextResponse.json(
      { ok: false, error: "This review page is not active right now." },
      { status: 403 }
    );
  }

  const nowIso = new Date().toISOString();

  if (body.action === "rate") {
    const rating = Math.min(5, Math.max(1, Math.round(body.rating ?? 5)));
    const draft = updateStore((s) => {
      if (body.draftId) {
        const existing = s.reviewDrafts.find(
          (d) => d.id === body.draftId && d.businessId === business.id
        );
        if (existing) {
          existing.rating = rating;
          return existing;
        }
      }
      const created = {
        id: `draft_${crypto.randomUUID().slice(0, 8)}`,
        businessId: business.id,
        scanId: body.scanId ?? null,
        rating,
        chips: [],
        ownWords: null,
        language: business.replyLanguage,
        draftText: null,
        finalText: null,
        status: "rated" as DraftStatus,
        generationCount: 0,
        copiedAt: null,
        openedGoogleAt: null,
        markedPostedAt: null,
        createdAt: nowIso,
      };
      s.reviewDrafts.unshift(created);
      return created;
    });

    return NextResponse.json({ ok: true, draft });
  }

  if (body.action === "generate") {
    const store = readStore();
    const rating = Math.min(5, Math.max(1, Math.round(body.rating ?? 5)));
    const chips = Array.isArray(body.chips) ? body.chips.slice(0, 8) : [];
    const ownWords = (body.ownWords ?? "").trim().slice(0, 200);

    const existingDraft = body.draftId
      ? store.reviewDrafts.find((d) => d.id === body.draftId)
      : undefined;

    // Rate limits: 5 per session, 10 per business per hour in production (50 in dev)
    const sessionGens = existingDraft?.generationCount ?? 0;
    const hourAgo = Date.now() - 3600_000;
    const bizHourlyGens = store.aiGenerations.filter(
      (g) =>
        g.businessId === business.id &&
        new Date(g.createdAt).getTime() >= hourAgo
    ).length;
    const maxHourly = process.env.NODE_ENV === "production" ? 10 : 50;

    if (sessionGens >= 5 || bizHourlyGens >= maxHourly) {
      const fallbackText = buildReviewFallbackTemplate({
        businessId: business.id,
        shopName: business.name,
        category: business.category ?? "shop",
        city: business.city ?? "",
        rating,
        chips,
        ownWords,
        language: business.replyLanguage,
        mode: body.mode,
      });
      return NextResponse.json({
        ok: true,
        text: fallbackText,
        usedFallback: true,
        rateLimited: true,
      });
    }

    const aiRes = await generateCustomerReviewDraft({
      businessId: business.id,
      shopName: business.name,
      category: business.category ?? "shop",
      city: business.city ?? "",
      rating,
      chips,
      ownWords,
      language: (business.replyLanguage || "english") as ReplyLanguage,
      mode: body.mode ?? "default",
    });

    const updatedDraft = updateStore((s) => {
      let target = body.draftId
        ? s.reviewDrafts.find((d) => d.id === body.draftId)
        : undefined;
      if (!target) {
        target = {
          id: `draft_${crypto.randomUUID().slice(0, 8)}`,
          businessId: business.id,
          scanId: body.scanId ?? null,
          rating,
          chips,
          ownWords: ownWords || null,
          language: business.replyLanguage,
          draftText: aiRes.text,
          finalText: aiRes.text,
          status: "generated",
          generationCount: 1,
          copiedAt: null,
          openedGoogleAt: null,
          markedPostedAt: null,
          createdAt: nowIso,
        };
        s.reviewDrafts.unshift(target);
      } else {
        target.chips = chips;
        target.ownWords = ownWords || null;
        target.draftText = aiRes.text;
        target.finalText = aiRes.text;
        target.status = "generated";
        target.generationCount += 1;
      }

      s.aiGenerations.unshift({
        id: `ai_${crypto.randomUUID().slice(0, 8)}`,
        businessId: business.id,
        kind: "review_draft",
        model: aiRes.model,
        inputTokens: aiRes.inputTokens,
        outputTokens: aiRes.outputTokens,
        latencyMs: aiRes.latencyMs,
        output: aiRes.text,
        flagged: aiRes.flagged,
        costInr: aiRes.costInr,
        createdAt: nowIso,
      });

      return target;
    });

    if (updatedDraft) {
      void syncDraftToSupabase(updatedDraft);
    }

    return NextResponse.json({
      ok: true,
      draft: updatedDraft,
      text: aiRes.text,
      usedFallback: aiRes.usedFallback,
    });
  }

  if (body.action === "save_edit") {
    const text = (body.finalText ?? "").trim();
    const updated = updateStore((s) => {
      const target = body.draftId
        ? s.reviewDrafts.find((d) => d.id === body.draftId)
        : undefined;
      if (!target) return null;
      target.finalText = text;
      return target;
    });
    return NextResponse.json({ ok: true, draft: updated });
  }

  if (body.action === "copy") {
    const text = (body.finalText ?? "").trim();
    const updated = updateStore((s) => {
      const target = body.draftId
        ? s.reviewDrafts.find((d) => d.id === body.draftId)
        : undefined;
      if (target) {
        target.finalText = text || target.finalText;
        target.copiedAt = nowIso;
        target.status = "copied";
      }
      if (body.scanId) {
        const scan = s.qrScans.find((q) => q.id === body.scanId);
        if (scan) {
          scan.whatHappened = `Rated ${target?.rating ?? 5}, draft copied`;
          scan.resultBadge = "Copied";
        }
      }
      return target ?? null;
    });
    return NextResponse.json({ ok: true, draft: updated });
  }

  if (body.action === "open_google") {
    updateStore((s) => {
      const target = body.draftId
        ? s.reviewDrafts.find((d) => d.id === body.draftId)
        : undefined;
      if (target) {
        target.openedGoogleAt = nowIso;
        target.status = "opened_google";
      }
      if (body.scanId) {
        const scan = s.qrScans.find((q) => q.id === body.scanId);
        if (scan) {
          scan.whatHappened = `Rated ${target?.rating ?? 5}, copied and opened Google`;
          scan.resultBadge = "Posted";
        }
      }
    });
    return NextResponse.json({ ok: true });
  }

  if (body.action === "mark_posted") {
    const text = (body.finalText ?? "").trim();
    const createdReview = updateStore((s) => {
      const target = body.draftId
        ? s.reviewDrafts.find((d) => d.id === body.draftId)
        : undefined;
      if (target) {
        target.status = "posted";
        target.markedPostedAt = nowIso;
        if (text) target.finalText = text;

        const existingRev = s.reviews.find((r) => r.draftId === target.id);
        if (!existingRev) {
          const item: ReviewItem = {
            id: `rev_${crypto.randomUUID().slice(0, 8)}`,
            businessId: business.id,
            source: "qr_flow",
            externalReviewId: null,
            draftId: target.id,
            reviewerName: "Customer from counter QR",
            rating: target.rating,
            comment: target.finalText || target.draftText || null,
            reviewedAt: nowIso,
            replyState: "none",
            suggestedReply: null,
            replyText: null,
            replyPostedAt: null,
            replyPostedVia: null,
            reportedAt: null,
            reportCount: 0,
            createdAt: nowIso,
          };
          s.reviews.unshift(item);
          return item;
        }
      }
      return null;
    });
    if (createdReview) {
      void syncReviewToSupabase(createdReview);
    }
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ ok: false, error: "Invalid action" }, { status: 400 });
}
