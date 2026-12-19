"use client";

import React, { useMemo, useState } from "react";
import {
  ChevronDown,
  Copy,
  Download,
  ExternalLink,
  Flag,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { PageTopBar } from "@/components/persistent-shell";
import { ShopAvatar } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import { Card, CardInset, Input, Textarea } from "@/components/ui/primitives";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PageReveal } from "@/lib/motion";
import { formatIndianDate } from "@/lib/format";
import { useToast } from "@/components/toast-provider";
import type { Business, PlanTier, ReviewItem } from "@/lib/types";

type TabKey = "all" | "need_reply" | "ready" | "posted" | "not_now";

export function ReviewsClient({
  overview,
  initialReviews,
}: {
  overview: {
    business: Business;
    plan: PlanTier | null;
    daysLeft: number;
    unseenFeedbackCount: number;
  };
  initialReviews: ReviewItem[];
}) {
  const { pushToast } = useToast();
  const [reviews, setReviews] = useState<ReviewItem[]>(initialReviews);
  const [tab, setTab] = useState<TabKey>("all");
  const [expandedId, setExpandedId] = useState<string>(initialReviews[0]?.id ?? "");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [limit, setLimit] = useState(20);
  const [addOpen, setAddOpen] = useState(false);
  const [newReviewer, setNewReviewer] = useState("");
  const [newRating, setNewRating] = useState(5);
  const [newComment, setNewComment] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const counts = useMemo(
    () => ({
      all: reviews.length,
      need_reply: reviews.filter(
        (r) => r.replyState === "none" || r.replyState === "flagged"
      ).length,
      ready: reviews.filter(
        (r) =>
          r.replyState === "suggested" ||
          r.replyState === "edited" ||
          r.replyState === "copied"
      ).length,
      posted: reviews.filter((r) => r.replyState === "posted").length,
      not_now: reviews.filter((r) => r.replyState === "dismissed").length,
    }),
    [reviews]
  );

  const filtered = useMemo(() => {
    return reviews.filter((r) => {
      if (tab === "need_reply")
        return r.replyState === "none" || r.replyState === "flagged";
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
  }, [reviews, tab]);

  const visibleReviews = filtered.slice(0, limit);

  const runAction = async (
    reviewId: string,
    action:
      | "not_now"
      | "remove_reply"
      | "change_text"
      | "report_reply"
      | "copy"
      | "mark_posted"
      | "suggest_reply",
    text?: string
  ) => {
    setBusyId(reviewId);
    try {
      const res = await fetch("/api/owner/reviews", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reviewId, action, text }),
      });
      const data = (await res.json()) as { ok: boolean; review?: ReviewItem; error?: string };
      if (!data.ok || !data.review) {
        pushToast(data.error ?? "Action failed", "error");
        return;
      }
      setReviews((prev) =>
        prev.map((r) => (r.id === data.review!.id ? data.review! : r))
      );
      if (action === "copy") {
        const replyToCopy = data.review.replyText || data.review.suggestedReply || "";
        if (replyToCopy) {
          void navigator.clipboard.writeText(replyToCopy);
        }
        pushToast("Reply copied — paste it on Google, then tap Mark as posted.");
      } else if (action === "mark_posted") {
        pushToast("Marked as posted");
      } else if (action === "report_reply") {
        pushToast("Suggestion flagged");
      } else if (action === "change_text") {
        setEditingId(null);
        pushToast("Reply text saved");
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleAddManual = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyId("new");
    try {
      const res = await fetch("/api/owner/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reviewerName: newReviewer,
          rating: newRating,
          comment: newComment,
        }),
      });
      const data = (await res.json()) as { ok: boolean; review?: ReviewItem };
      if (data.ok && data.review) {
        setReviews((prev) => [data.review!, ...prev]);
        setExpandedId(data.review.id);
        setNewReviewer("");
        setNewComment("");
        setAddOpen(false);
        pushToast("Review added with a suggested reply");
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleExportCsv = () => {
    const header = ["Reviewer", "Rating", "Source", "Date", "ReplyState", "Comment", "Reply"];
    const rows = reviews.map((r) => [
      r.reviewerName,
      String(r.rating),
      r.source,
      formatIndianDate(r.reviewedAt),
      r.replyState,
      `"${(r.comment ?? "").replace(/"/g, '""')}"`,
      `"${(r.replyText ?? r.suggestedReply ?? "").replace(/"/g, '""')}"`,
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${overview.business.slug}-reviews.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const statusPill = (r: ReviewItem) => {
    if (r.replyState === "posted") {
      return (
        <span className="rounded-pill bg-green/15 px-2.5 py-0.5 text-caption font-medium text-green">
          Posted
        </span>
      );
    }
    if (r.replyState === "suggested" || r.replyState === "edited" || r.replyState === "copied") {
      return (
        <span className="rounded-pill bg-gold/20 px-2.5 py-0.5 text-caption font-medium text-ink dark:text-gold">
          Ready to post
        </span>
      );
    }
    if (r.replyState === "dismissed") {
      return (
        <span className="rounded-pill border border-border bg-surface-2 px-2.5 py-0.5 text-caption font-medium text-muted">
          Not now
        </span>
      );
    }
    return (
      <span className="rounded-pill bg-crimson/12 px-2.5 py-0.5 text-caption font-medium text-crimson dark:bg-crimson-dark/20 dark:text-crimson-dark">
        Need reply
      </span>
    );
  };

  return (
    <>
      <PageTopBar
        kicker="Reviews"
        title="Reviews"
        subtitle={`${counts.all} reviews on your page. ${counts.need_reply} still need a reply, ${counts.ready} are written and waiting for you to paste on Google.`}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={handleExportCsv}>
              <Download className="h-3.5 w-3.5" />
              Export
            </Button>
            <Button size="sm" onClick={() => setAddOpen(true)}>
              <Plus className="h-3.5 w-3.5" />
              Add a review
            </Button>
          </>
        }
      />
      <PageReveal>
        {/* 5 Tabs with live counts */}
        <div
          role="tablist"
          aria-label="Filter reviews by reply status"
          className="mb-5 flex flex-wrap gap-2"
        >
          {(
            [
              { key: "all", label: "All", count: counts.all },
              { key: "need_reply", label: "Need reply", count: counts.need_reply },
              { key: "ready", label: "Ready to post", count: counts.ready },
              { key: "posted", label: "Posted", count: counts.posted },
              { key: "not_now", label: "Not now", count: counts.not_now },
            ] as const
          ).map((t) => {
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.key)}
                className={`inline-flex items-center gap-2 rounded-pill border px-3.5 py-1.5 text-small font-medium transition-colors duration-150 ${
                  active
                    ? "border-transparent bg-crimson text-white dark:bg-crimson-dark"
                    : "border-border bg-surface text-fg-2 hover:bg-surface-2 hover:text-fg"
                }`}
              >
                <span>{t.label}</span>
                <span
                  className={`font-mono text-caption tabular-nums ${
                    active ? "text-white/90" : "text-muted"
                  }`}
                >
                  {t.count}
                </span>
              </button>
            );
          })}
        </div>

        {visibleReviews.length === 0 ? (
          <Card className="p-10 text-center">
            <p className="text-[16px] font-semibold">No reviews in this tab yet</p>
            <p className="mt-1 text-small text-fg-2">
              Reviews captured through your QR flow or added manually appear here with a suggested reply.
            </p>
          </Card>
        ) : (
          <div className="space-y-4">
            {visibleReviews.map((review) => {
              const isOpen = expandedId === review.id;
              const isEditing = editingId === review.id;
              const replyDisplay = review.replyText ?? review.suggestedReply;
              const sourceLabel =
                review.source === "qr_flow"
                  ? "From your QR page"
                  : review.source === "manual"
                  ? "Added by you"
                  : "Google";

              return (
                <Card key={review.id} className="overflow-hidden">
                  {/* Header row */}
                  <button
                    type="button"
                    onClick={() => setExpandedId(isOpen ? "" : review.id)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-surface-2/60"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <ShopAvatar name={review.reviewerName} size="sm" />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-body font-semibold">
                            {review.reviewerName}
                          </span>
                          <span className="text-small text-gold" aria-label={`${review.rating} out of 5 stars`}>
                            {"★".repeat(review.rating)}
                            {"☆".repeat(5 - review.rating)}
                          </span>
                          <span className="rounded-pill border border-border bg-surface-2 px-2 py-0.5 text-[11px] text-muted">
                            {sourceLabel}
                          </span>
                          {review.source === "qr_flow" && (
                            <span className="rounded-pill bg-surface-2 px-2 py-0.5 text-[11px] text-muted">
                              Customer said they posted this
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-caption text-muted">
                          {formatIndianDate(review.reviewedAt)}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2.5">
                      {statusPill(review)}
                      <ChevronDown
                        className={`h-4 w-4 text-muted transition-transform duration-150 ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </div>
                  </button>

                  {/* Expanded Body */}
                  {isOpen && (
                    <div className="border-t border-border px-5 py-5">
                      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                        {/* Customer Message */}
                        <CardInset className="p-4">
                          <p className="label-caps text-muted">Customer message</p>
                          <p className="mt-2 text-body text-fg">
                            {review.comment || "No written review from the customer."}
                          </p>
                        </CardInset>

                        {/* Suggested Reply */}
                        <CardInset className="p-4">
                          <div className="flex items-center justify-between">
                            <p className="label-caps text-muted">Suggested reply</p>
                            {replyDisplay && (
                              <button
                                type="button"
                                onClick={() => void runAction(review.id, "copy")}
                                aria-label="Copy suggested reply"
                                className="inline-flex items-center gap-1 rounded-pill px-2 py-1 text-caption font-medium text-fg-2 hover:bg-surface hover:text-fg"
                              >
                                <Copy className="h-3.5 w-3.5" />
                                Copy
                              </button>
                            )}
                          </div>

                          {isEditing ? (
                            <div className="mt-2 space-y-2.5">
                              <Textarea
                                rows={3}
                                value={editText}
                                onChange={(e) => setEditText(e.target.value)}
                              />
                              <div className="flex gap-2">
                                <Button
                                  size="sm"
                                  disabled={busyId === review.id}
                                  onClick={() =>
                                    void runAction(review.id, "change_text", editText)
                                  }
                                >
                                  Save
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => setEditingId(null)}
                                >
                                  Cancel
                                </Button>
                              </div>
                            </div>
                          ) : replyDisplay ? (
                            <div className="mt-2 space-y-3">
                              <p className="text-body text-fg">{replyDisplay}</p>

                              {review.replyState === "copied" && (
                                <div className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-border bg-surface px-3 py-2">
                                  <span className="text-caption text-fg-2">
                                    Posted it on Google?
                                  </span>
                                  <div className="flex items-center gap-2">
                                    {overview.business.writeReviewUrl && (
                                      <a
                                        href={overview.business.writeReviewUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 text-caption font-medium text-crimson hover:underline dark:text-crimson-dark"
                                      >
                                        Open Google reviews
                                        <ExternalLink className="h-3 w-3" />
                                      </a>
                                    )}
                                    <Button
                                      size="sm"
                                      onClick={() =>
                                        void runAction(review.id, "mark_posted")
                                      }
                                    >
                                      Mark as posted
                                    </Button>
                                  </div>
                                </div>
                              )}
                            </div>
                          ) : (
                            <div className="mt-2 flex items-center justify-between">
                              <p className="text-small text-muted">
                                {review.replyState === "flagged" && review.reportCount >= 2
                                  ? "Write your own reply"
                                  : "No reply yet"}
                              </p>
                              {!(review.replyState === "flagged" && review.reportCount >= 2) && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  disabled={busyId === review.id}
                                  onClick={() =>
                                    void runAction(review.id, "suggest_reply")
                                  }
                                >
                                  <Sparkles className="h-3.5 w-3.5" />
                                  Suggest reply
                                </Button>
                              )}
                            </div>
                          )}
                        </CardInset>
                      </div>

                      {/* Four Action Row */}
                      {review.replyState !== "posted" && (
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={busyId === review.id}
                              onClick={() => void runAction(review.id, "not_now")}
                            >
                              Not now
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={busyId === review.id || !replyDisplay}
                              onClick={() => void runAction(review.id, "remove_reply")}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Remove reply
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={busyId === review.id}
                              onClick={() => {
                                setEditingId(review.id);
                                setEditText(replyDisplay ?? "");
                              }}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Change text
                            </Button>
                          </div>

                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={busyId === review.id || !replyDisplay}
                            onClick={() => void runAction(review.id, "report_reply")}
                          >
                            <Flag className="h-3.5 w-3.5" />
                            Report reply
                          </Button>
                        </div>
                      )}
                    </div>
                  )}
                </Card>
              );
            })}

            {filtered.length > limit && (
              <div className="flex justify-center pt-2">
                <Button variant="outline" onClick={() => setLimit((n) => n + 20)}>
                  Load more
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Add Review Modal */}
        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add a review from Google</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleAddManual} className="space-y-4">
              <div>
                <label htmlFor="manual-reviewer" className="block text-small font-medium">
                  Customer name
                </label>
                <Input
                  id="manual-reviewer"
                  required
                  value={newReviewer}
                  onChange={(e) => setNewReviewer(e.target.value)}
                  placeholder="Priya Deshmukh"
                  className="mt-1.5"
                />
              </div>
              <div>
                <span className="block text-small font-medium">Star rating</span>
                <div className="mt-1.5 flex gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setNewRating(star)}
                      className={`h-9 w-9 rounded-control border text-body ${
                        newRating >= star
                          ? "border-gold bg-gold/20 text-ink dark:text-gold"
                          : "border-border bg-surface-2 text-muted"
                      }`}
                    >
                      ★
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label htmlFor="manual-comment" className="block text-small font-medium">
                  Review text
                </label>
                <Textarea
                  id="manual-comment"
                  rows={3}
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Paste what the customer wrote on Google…"
                  className="mt-1.5"
                />
              </div>
              <Button type="submit" className="w-full" disabled={busyId === "new"}>
                {busyId === "new" ? "Drafting reply…" : "Save and suggest reply"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </PageReveal>
    </>
  );
}
