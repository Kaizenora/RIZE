import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getOwnerSession } from "@/lib/auth";
import { createAuditLog, readStore, updateStore } from "@/lib/store";
import { generateOwnerReplyDraft } from "@/lib/ai";
import type { ReplyState } from "@/lib/types";

export async function GET(req: NextRequest) {
  const session = getOwnerSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const store = readStore();
  const business = store.businesses.find((b) => b.id === session.businessId);
  if (!business) {
    return NextResponse.json({ ok: false, error: "Not found" }, { status: 404 });
  }

  const allReviews = store.reviews
    .filter((r) => r.businessId === business.id)
    .sort((a, b) => new Date(b.reviewedAt).getTime() - new Date(a.reviewedAt).getTime());

  const tab = req.nextUrl.searchParams.get("tab") ?? "all";
  const counts = {
    all: allReviews.length,
    need_reply: allReviews.filter((r) =>
      r.replyState === "none" || r.replyState === "flagged"
    ).length,
    ready: allReviews.filter((r) =>
      r.replyState === "suggested" ||
      r.replyState === "edited" ||
      r.replyState === "copied"
    ).length,
    posted: allReviews.filter((r) => r.replyState === "posted").length,
    not_now: allReviews.filter((r) => r.replyState === "dismissed").length,
  };

  const filtered = allReviews.filter((r) => {
    if (tab === "need_reply") return r.replyState === "none" || r.replyState === "flagged";
    if (tab === "ready")
      return (
        r.replyState === "suggested" ||
        r.replyState === "edited" ||
        r.replyState === "copied"
      );
    if (tab === "posted") return r.replyState === "posted";
    if (tab === "not_now") return r.replyState === "dismissed";
    return true;
  });

  return NextResponse.json({
    ok: true,
    counts,
    reviews: filtered,
    writeReviewUrl: business.writeReviewUrl,
  });
}

export async function POST(req: NextRequest) {
  const session = getOwnerSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json()) as {
    reviewerName?: string;
    rating?: number;
    comment?: string;
  };

  const reviewerName = (body.reviewerName ?? "").trim() || "Customer";
  const rating = Math.min(5, Math.max(1, Math.round(body.rating ?? 5)));
  const comment = (body.comment ?? "").trim() || null;

  const store = readStore();
  const business = store.businesses.find((b) => b.id === session.businessId);
  if (!business) {
    return NextResponse.json({ ok: false, error: "Not found" }, { status: 404 });
  }

  const lastThreeReplies = store.reviews
    .filter((r) => r.businessId === business.id && r.replyText)
    .slice(0, 3)
    .map((r) => r.replyText as string);

  const aiRes = await generateOwnerReplyDraft({
    businessId: business.id,
    aboutBusiness: business.aboutBusiness ?? "",
    tone: business.replyTone,
    language: business.replyLanguage,
    reviewerName,
    rating,
    comment: comment ?? "",
    lastThreeReplies,
  });

  const newReviewId = `rev_${crypto.randomUUID().slice(0, 8)}`;
  const nowIso = new Date().toISOString();

  const created = updateStore((s) => {
    const item = {
      id: newReviewId,
      businessId: business.id,
      source: "manual" as const,
      externalReviewId: null,
      draftId: null,
      reviewerName,
      rating,
      comment,
      reviewedAt: nowIso,
      replyState: "suggested" as ReplyState,
      suggestedReply: aiRes.text,
      replyText: null,
      replyPostedAt: null,
      replyPostedVia: null,
      reportedAt: null,
      reportCount: 0,
      createdAt: nowIso,
    };
    s.reviews.unshift(item);
    s.aiGenerations.unshift({
      id: `ai_${crypto.randomUUID().slice(0, 8)}`,
      businessId: business.id,
      kind: "reply_draft",
      model: aiRes.model,
      inputTokens: aiRes.inputTokens,
      outputTokens: aiRes.outputTokens,
      latencyMs: aiRes.latencyMs,
      output: aiRes.text,
      flagged: aiRes.flagged,
      costInr: aiRes.costInr,
      createdAt: nowIso,
    });
    createAuditLog(s, session.userId, business.id, "review.manual_added", {
      reviewId: newReviewId,
      rating,
    });
    return item;
  });

  return NextResponse.json({ ok: true, review: created });
}

export async function PATCH(req: NextRequest) {
  const session = getOwnerSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json()) as {
    reviewId?: string;
    action?:
      | "not_now"
      | "remove_reply"
      | "change_text"
      | "report_reply"
      | "copy"
      | "mark_posted"
      | "suggest_reply";
    text?: string;
  };

  if (!body.reviewId || !body.action) {
    return NextResponse.json({ ok: false, error: "Missing parameters" }, { status: 400 });
  }

  const store = readStore();
  const business = store.businesses.find((b) => b.id === session.businessId);
  const target = store.reviews.find(
    (r) => r.id === body.reviewId && r.businessId === session.businessId
  );
  if (!business || !target) {
    return NextResponse.json({ ok: false, error: "Review not found" }, { status: 404 });
  }

  // Rule: a reply can only move forward (posted is terminal in phase 1)
  if (target.replyState === "posted") {
    return NextResponse.json(
      { ok: false, error: "Posted replies cannot be edited in Phase 1." },
      { status: 409 }
    );
  }

  let freshAi: Awaited<ReturnType<typeof generateOwnerReplyDraft>> | null = null;
  if (
    body.action === "suggest_reply" ||
    (body.action === "report_reply" && target.reportCount === 0)
  ) {
    const lastThree = store.reviews
      .filter((r) => r.businessId === business.id && r.replyText)
      .slice(0, 3)
      .map((r) => r.replyText as string);

    freshAi = await generateOwnerReplyDraft({
      businessId: business.id,
      aboutBusiness: business.aboutBusiness ?? "",
      tone: business.replyTone,
      language: business.replyLanguage,
      reviewerName: target.reviewerName,
      rating: target.rating,
      comment: target.comment ?? "",
      lastThreeReplies: lastThree,
      strictNoIncentive: body.action === "report_reply",
    });
  }

  const updated = updateStore((s) => {
    const rev = s.reviews.find((r) => r.id === target.id);
    if (!rev) return null;
    const nowIso = new Date().toISOString();

    switch (body.action) {
      case "not_now":
        rev.replyState = "dismissed";
        break;
      case "remove_reply":
        rev.suggestedReply = null;
        rev.replyText = null;
        rev.replyState = "none";
        break;
      case "change_text": {
        const text = (body.text ?? "").trim();
        if (!text) break;
        rev.replyText = text;
        rev.suggestedReply = text;
        rev.replyState = "edited";
        break;
      }
      case "report_reply": {
        rev.reportedAt = nowIso;
        rev.reportCount += 1;
        s.aiGenerations.unshift({
          id: `ai_${crypto.randomUUID().slice(0, 8)}`,
          businessId: business.id,
          kind: "reply_draft",
          model: "flagged",
          inputTokens: 0,
          outputTokens: 0,
          latencyMs: 0,
          output: rev.suggestedReply ?? "",
          flagged: true,
          costInr: 0,
          createdAt: nowIso,
        });
        if (rev.reportCount === 1 && freshAi) {
          rev.suggestedReply = freshAi.text;
          rev.replyState = "suggested";
          s.aiGenerations.unshift({
            id: `ai_${crypto.randomUUID().slice(0, 8)}`,
            businessId: business.id,
            kind: "reply_draft",
            model: freshAi.model,
            inputTokens: freshAi.inputTokens,
            outputTokens: freshAi.outputTokens,
            latencyMs: freshAi.latencyMs,
            output: freshAi.text,
            flagged: freshAi.flagged,
            costInr: freshAi.costInr,
            createdAt: nowIso,
          });
        } else {
          // Second report stops offering AI -> "Write your own reply"
          rev.suggestedReply = null;
          rev.replyState = "flagged";
        }
        break;
      }
      case "copy":
        rev.replyState = "copied";
        if (!rev.replyText && rev.suggestedReply) {
          rev.replyText = rev.suggestedReply;
        }
        break;
      case "mark_posted":
        rev.replyState = "posted";
        rev.replyPostedAt = nowIso;
        rev.replyPostedVia = "manual";
        if (!rev.replyText && rev.suggestedReply) {
          rev.replyText = rev.suggestedReply;
        }
        break;
      case "suggest_reply":
        if (freshAi) {
          rev.suggestedReply = freshAi.text;
          rev.replyState = "suggested";
          s.aiGenerations.unshift({
            id: `ai_${crypto.randomUUID().slice(0, 8)}`,
            businessId: business.id,
            kind: "reply_draft",
            model: freshAi.model,
            inputTokens: freshAi.inputTokens,
            outputTokens: freshAi.outputTokens,
            latencyMs: freshAi.latencyMs,
            output: freshAi.text,
            flagged: freshAi.flagged,
            costInr: freshAi.costInr,
            createdAt: nowIso,
          });
        }
        break;
    }

    createAuditLog(s, session.userId, business.id, `review.${body.action}`, {
      reviewId: rev.id,
      replyState: rev.replyState,
    });
    return rev;
  });

  return NextResponse.json({ ok: true, review: updated });
}
