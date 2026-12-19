import { getSupabaseServiceClient } from "./supabase";
import type { FeedbackItem, QrScan, ReviewDraft, ReviewItem } from "./types";

/**
 * Mirrors writes to Supabase PostgreSQL when NEXT_PUBLIC_SUPABASE_URL and
 * SUPABASE_SERVICE_ROLE_KEY are configured in .env.local.
 * Keeps the app working immediately in local-persistent mode and syncs live
 * to Supabase as soon as credentials + schema are provided.
 */
export async function syncScanToSupabase(scan: QrScan): Promise<void> {
  const sb = getSupabaseServiceClient();
  if (!sb) return;
  try {
    await sb.from("qr_scans").upsert(
      {
        business_id: scan.businessId,
        session_id: scan.sessionId,
        scanned_at: scan.scannedAt,
        device_type: scan.deviceType,
        user_agent: scan.userAgent,
        ip_hash: scan.ipHash,
        is_test: scan.isTest,
        what_happened: scan.whatHappened,
        result_badge: scan.resultBadge,
      },
      { onConflict: "business_id,session_id" }
    );
  } catch {
    // non-fatal mirror
  }
}

export async function syncDraftToSupabase(draft: ReviewDraft): Promise<void> {
  const sb = getSupabaseServiceClient();
  if (!sb) return;
  try {
    await sb.from("review_drafts").upsert({
      business_id: draft.businessId,
      rating: draft.rating,
      chips: draft.chips,
      own_words: draft.ownWords,
      language: draft.language,
      draft_text: draft.draftText,
      final_text: draft.finalText,
      status: draft.status,
      generation_count: draft.generationCount,
      copied_at: draft.copiedAt,
      opened_google_at: draft.openedGoogleAt,
      marked_posted_at: draft.markedPostedAt,
      created_at: draft.createdAt,
    });
  } catch {
    // non-fatal mirror
  }
}

export async function syncFeedbackToSupabase(item: FeedbackItem): Promise<void> {
  const sb = getSupabaseServiceClient();
  if (!sb) return;
  try {
    await sb.from("feedback").insert({
      business_id: item.businessId,
      rating: item.rating,
      tags: item.tags,
      message: item.message,
      customer_name: item.customerName,
      customer_phone: item.customerPhone,
      status: item.status,
      seen_at: item.seenAt,
      internal_note: item.internalNote,
      created_at: item.createdAt,
    });
  } catch {
    // non-fatal mirror
  }
}

export async function syncReviewToSupabase(item: ReviewItem): Promise<void> {
  const sb = getSupabaseServiceClient();
  if (!sb) return;
  try {
    await sb.from("reviews").insert({
      business_id: item.businessId,
      source: item.source,
      reviewer_name: item.reviewerName,
      rating: item.rating,
      comment: item.comment,
      reviewed_at: item.reviewedAt,
      reply_state: item.replyState,
      suggested_reply: item.suggestedReply,
      reply_text: item.replyText,
      reply_posted_at: item.replyPostedAt,
      reply_posted_via: item.replyPostedVia,
    });
  } catch {
    // non-fatal mirror
  }
}
