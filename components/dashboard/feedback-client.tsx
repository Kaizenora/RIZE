"use client";

import React, { useMemo, useState } from "react";
import { MessageCircle, Phone } from "lucide-react";
import { PageTopBar, usePersistentShell } from "@/components/persistent-shell";
import { Button } from "@/components/ui/button";
import { Card, CardInset, Textarea } from "@/components/ui/primitives";
import { PageReveal } from "@/lib/motion";
import {
  formatFeedbackDate,
  formatIstDateTime,
  STAR_BAND_META,
} from "@/lib/format";
import { useToast } from "@/components/toast-provider";
import type { Business, FeedbackItem, PlanTier } from "@/lib/types";

type FeedbackTab = "unseen" | "seen" | "all";

export function FeedbackClient({
  initialFeedback,
}: {
  overview?: {
    business: Business;
    plan: PlanTier | null;
    daysLeft: number;
  };
  initialFeedback: FeedbackItem[];
}) {
  const { pushToast } = useToast();
  const { setUnseenCountOverride } = usePersistentShell();
  const [items, setItems] = useState<FeedbackItem[]>(initialFeedback);
  const [tab, setTab] = useState<FeedbackTab>("unseen");
  const [selectedId, setSelectedId] = useState<string>(
    initialFeedback.find((f) => f.status === "unseen")?.id ??
      initialFeedback[0]?.id ??
      ""
  );
  const [noteDraft, setNoteDraft] = useState<string>(
    initialFeedback.find((f) => f.status === "unseen")?.internalNote ??
      initialFeedback[0]?.internalNote ??
      ""
  );
  const [saving, setSaving] = useState(false);

  const counts = useMemo(
    () => ({
      unseen: items.filter((i) => i.status === "unseen").length,
      seen: items.filter((i) => i.status === "seen").length,
      all: items.length,
    }),
    [items]
  );

  const filtered = useMemo(() => {
    return items.filter((i) => {
      if (tab === "unseen") return i.status === "unseen";
      if (tab === "seen") return i.status === "seen";
      return true;
    });
  }, [items, tab]);

  const selectedItem = items.find((i) => i.id === selectedId) ?? filtered[0] ?? null;

  const selectRow = (item: FeedbackItem) => {
    setSelectedId(item.id);
    setNoteDraft(item.internalNote ?? "");
  };

  const toggleStatus = async (item: FeedbackItem, nextStatus: "seen" | "unseen") => {
    setSaving(true);
    try {
      const res = await fetch("/api/owner/feedback", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ feedbackId: item.id, status: nextStatus }),
      });
      const data = (await res.json()) as { ok: boolean; item?: FeedbackItem };
      if (data.ok && data.item) {
        const nextItems = items.map((x) => (x.id === data.item!.id ? data.item! : x));
        setItems(nextItems);
        setUnseenCountOverride(nextItems.filter((i) => i.status === "unseen").length);
        pushToast(nextStatus === "seen" ? "Marked as seen" : "Marked as unseen");
      }
    } finally {
      setSaving(false);
    }
  };

  const saveNote = async () => {
    if (!selectedItem) return;
    setSaving(true);
    try {
      const res = await fetch("/api/owner/feedback", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          feedbackId: selectedItem.id,
          internalNote: noteDraft,
        }),
      });
      const data = (await res.json()) as { ok: boolean; item?: FeedbackItem };
      if (data.ok && data.item) {
        setItems((prev) =>
          prev.map((x) => (x.id === data.item!.id ? data.item! : x))
        );
        pushToast("Internal note saved");
      }
    } finally {
      setSaving(false);
    }
  };

  const getBandColor = (rating: number) =>
    STAR_BAND_META.find((b) => b.stars === rating)?.barColor ?? "#D14343";

  return (
    <>
      <PageTopBar
        kicker="Feedback"
        title="Customer messages"
        subtitle="Read what customers shared privately, then mark each message as seen once you have checked it."
        actions={
          <span className="inline-flex h-9 items-center rounded-pill border border-border bg-surface px-3.5 text-small font-medium text-fg-2 tabular-nums">
            {counts.unseen} unseen
          </span>
        }
      />
      <PageReveal>
        <div className="mb-5 flex flex-wrap gap-2">
          {(
            [
              { key: "unseen", label: "Unseen", count: counts.unseen },
              { key: "seen", label: "Seen", count: counts.seen },
              { key: "all", label: "All", count: counts.all },
            ] as const
          ).map((t) => {
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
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

        {items.length === 0 ? (
          <Card className="p-10 text-center">
            <p className="text-[16px] font-semibold">Nothing here yet.</p>
            <p className="mt-1 text-small text-fg-2">
              When a customer rates you 1 to 3 stars on your QR page, their message lands here instead of on Google.
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Table */}
            <Card className="overflow-hidden lg:col-span-8">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border bg-surface-2/60">
                      <th className="px-4 py-3 label-caps text-muted">Rating</th>
                      <th className="px-4 py-3 label-caps text-muted">Reviewer</th>
                      <th className="px-4 py-3 label-caps text-muted">Feedback</th>
                      <th className="px-4 py-3 label-caps text-muted">Date</th>
                      <th className="px-4 py-3 label-caps text-muted">Status</th>
                      <th className="px-4 py-3 label-caps text-muted text-right">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filtered.map((item) => {
                      const activeRow = selectedItem?.id === item.id;
                      const color = getBandColor(item.rating);
                      return (
                        <tr
                          key={item.id}
                          onClick={() => selectRow(item)}
                          className={`cursor-pointer transition-colors duration-150 ${
                            activeRow ? "bg-surface-2" : "hover:bg-surface-2/50"
                          }`}
                        >
                          <td className="px-4 py-3.5 align-top whitespace-nowrap">
                            <span
                              className="inline-flex items-center rounded-pill px-2.5 py-0.5 text-caption font-semibold"
                              style={{
                                backgroundColor: `${color}22`,
                                color,
                              }}
                            >
                              {item.rating} star
                            </span>
                          </td>
                          <td className="px-4 py-3.5 align-top text-small font-medium whitespace-nowrap">
                            {item.customerName || "Anonymous"}
                          </td>
                          <td className="px-4 py-3.5 align-top text-small text-fg-2 max-w-[260px]">
                            <p className="line-clamp-2">{item.message}</p>
                          </td>
                          <td className="px-4 py-3.5 align-top font-mono text-caption text-muted whitespace-nowrap">
                            {formatFeedbackDate(item.createdAt)}
                          </td>
                          <td className="px-4 py-3.5 align-top whitespace-nowrap">
                            <span
                              className={`inline-flex rounded-pill px-2.5 py-0.5 text-caption font-medium ${
                                item.status === "unseen"
                                  ? "bg-crimson/12 text-crimson dark:bg-crimson-dark/20 dark:text-crimson-dark"
                                  : "bg-surface-2 text-muted"
                              }`}
                            >
                              {item.status === "unseen" ? "Unseen" : "Seen"}
                            </span>
                          </td>
                          <td
                            className="px-4 py-3.5 align-top text-right whitespace-nowrap"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {item.status === "unseen" ? (
                              <Button
                                size="sm"
                                variant="secondary"
                                disabled={saving}
                                onClick={() => void toggleStatus(item, "seen")}
                              >
                                Mark seen
                              </Button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => void toggleStatus(item, "unseen")}
                                className="text-caption text-muted hover:text-fg"
                              >
                                — (undo)
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>

            {/* Right Side Detail Panel */}
            <div className="lg:col-span-4">
              {selectedItem ? (
                <Card className="p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <span
                      className="rounded-pill px-2.5 py-0.5 text-caption font-semibold"
                      style={{
                        backgroundColor: `${getBandColor(selectedItem.rating)}22`,
                        color: getBandColor(selectedItem.rating),
                      }}
                    >
                      {selectedItem.rating} star
                    </span>
                    <span className="text-caption text-muted">
                      {formatIstDateTime(selectedItem.createdAt)}
                    </span>
                  </div>

                  <div>
                    <p className="text-body font-semibold">
                      {selectedItem.customerName || "Anonymous customer"}
                    </p>
                    <p className="mt-2 text-body text-fg-2">{selectedItem.message}</p>
                  </div>

                  {selectedItem.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {selectedItem.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-pill border border-border bg-surface-2 px-2.5 py-0.5 text-caption text-fg-2"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}

                  <CardInset className="p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-caption text-muted">
                        Phone left by customer
                      </span>
                      <span className="text-[11px] font-medium text-muted">
                        Private
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-small font-medium">
                      {selectedItem.customerPhone || "No phone number shared"}
                    </p>
                  </CardInset>

                  <div>
                    <label htmlFor="internal-note" className="label-caps text-muted">
                      Internal note
                    </label>
                    <Textarea
                      id="internal-note"
                      rows={3}
                      value={noteDraft}
                      onChange={(e) => setNoteDraft(e.target.value)}
                      placeholder="Write what you did or who to follow up with…"
                      className="mt-1.5"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={saving}
                      onClick={() =>
                        void toggleStatus(
                          selectedItem,
                          selectedItem.status === "unseen" ? "seen" : "unseen"
                        )
                      }
                    >
                      {selectedItem.status === "unseen" ? "Mark seen" : "Mark unseen"}
                    </Button>
                    <Button size="sm" disabled={saving} onClick={saveNote}>
                      Save note
                    </Button>
                  </div>

                  {selectedItem.customerPhone && (
                    <div className="grid grid-cols-2 gap-2.5 border-t border-border pt-3">
                      <a href={`tel:${selectedItem.customerPhone.replace(/\s+/g, "")}`}>
                        <Button variant="outline" size="sm" className="w-full">
                          <Phone className="h-3.5 w-3.5" />
                          Call
                        </Button>
                      </a>
                      <a
                        href={`https://wa.me/${selectedItem.customerPhone.replace(/\D/g, "")}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Button variant="outline" size="sm" className="w-full">
                          <MessageCircle className="h-3.5 w-3.5 text-green" />
                          WhatsApp
                        </Button>
                      </a>
                    </div>
                  )}
                </Card>
              ) : (
                <Card className="p-6 text-center text-small text-muted">
                  Select a message to read the full note.
                </Card>
              )}
            </div>
          </div>
        )}
      </PageReveal>
    </>
  );
}
