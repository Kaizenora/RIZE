"use client";

import React, { useMemo, useState } from "react";
import { Paperclip, Search } from "lucide-react";
import { PageTopBar } from "@/components/persistent-shell";
import { Button } from "@/components/ui/button";
import { Card, Input, Textarea } from "@/components/ui/primitives";
import { PageReveal } from "@/lib/motion";
import { useToast } from "@/components/toast-provider";
import type { SupportThread } from "@/lib/types";

export function AdminSupportClient({
  threads: initialThreads,
}: {
  adminEmail?: string;
  threads: SupportThread[];
}) {
  const { pushToast } = useToast();
  const [threads, setThreads] = useState(initialThreads);
  const [selectedId, setSelectedId] = useState(initialThreads[0]?.id ?? "");
  const [query, setQuery] = useState("");
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return threads.filter((t) => {
      if (unreadOnly && !t.unread) return false;
      if (!q) return true;
      return (
        t.businessName.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q)
      );
    });
  }, [threads, query, unreadOnly]);

  const active = threads.find((t) => t.id === selectedId) ?? filtered[0] ?? null;

  const sendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!active || !replyText.trim()) return;
    setSending(true);
    try {
      const res = await fetch("/api/admin/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reply_support",
          threadId: active.id,
          note: replyText,
        }),
      });
      if (res.ok) {
        setThreads((prev) =>
          prev.map((t) =>
            t.id === active.id
              ? {
                  ...t,
                  unread: false,
                  messages: [
                    ...t.messages,
                    {
                      id: `local_${Date.now()}`,
                      sender: "admin",
                      senderName: "You",
                      body: replyText.trim(),
                      timestampLabel: "You · just now",
                      createdAt: new Date().toISOString(),
                    },
                  ],
                }
              : t
          )
        );
        setReplyText("");
        pushToast(`Reply sent to ${active.ownerName}`);
      }
    } finally {
      setSending(false);
    }
  };

  const resolveThread = async () => {
    if (!active) return;
    await fetch("/api/admin/actions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "resolve_support", threadId: active.id }),
    });
    setThreads((prev) =>
      prev.map((t) =>
        t.id === active.id ? { ...t, unread: false, resolved: true } : t
      )
    );
    pushToast("Marked resolved");
  };

  return (
    <>
      <PageTopBar
        kicker="Super admin"
        title="Support"
        subtitle="Four owner messages waiting. Oldest is two days old, which is the one number we watch."
      />
      <PageReveal>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Thread List */}
          <Card className="overflow-hidden lg:col-span-4">
            <div className="flex items-center gap-2 border-b border-border p-3.5">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search messages"
                  className="h-9 pl-9"
                />
              </div>
              <button
                type="button"
                onClick={() => setUnreadOnly((v) => !v)}
                className={`rounded-pill border px-3 py-1.5 text-caption font-medium ${
                  unreadOnly
                    ? "border-transparent bg-crimson text-white dark:bg-crimson-dark"
                    : "border-border bg-surface-2 text-fg-2"
                }`}
              >
                Unread
              </button>
            </div>

            <div className="divide-y divide-border">
              {filtered.map((t) => {
                const isSelected = active?.id === t.id;
                const latest = t.messages[t.messages.length - 1];
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedId(t.id)}
                    className={`w-full p-4 text-left transition-colors duration-150 ${
                      isSelected ? "bg-surface-2" : "hover:bg-surface-2/50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-small font-semibold">{t.businessName}</span>
                      <span className="font-mono text-caption text-muted">
                        {t.ageLabel}
                      </span>
                    </div>
                    <p className="mt-0.5 text-caption font-medium text-fg-2">
                      {t.subject}
                    </p>
                    <p className="mt-1 line-clamp-1 text-caption text-muted">
                      {latest?.body}
                    </p>
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Right Conversation */}
          <Card className="flex flex-col justify-between p-6 lg:col-span-8 min-h-[540px]">
            {active ? (
              <>
                <div>
                  <div className="border-b border-border pb-4">
                    <h2 className="text-[18px] font-semibold">
                      {active.businessName} — {active.subject}
                    </h2>
                    <p className="mt-0.5 text-caption text-muted">
                      {active.ownerName} · {active.ownerEmail} · {active.city} ·{" "}
                      {active.planSummary}
                    </p>
                  </div>

                  <div className="mt-5 space-y-4">
                    {active.messages.map((m) => (
                      <div
                        key={m.id}
                        className={`flex flex-col ${
                          m.sender === "admin" ? "items-end" : "items-start"
                        }`}
                      >
                        <span className="mb-1 text-[11px] text-muted">
                          {m.timestampLabel}
                        </span>
                        <div
                          className={`max-w-[80%] rounded-control px-4 py-3 text-body ${
                            m.sender === "admin"
                              ? "bg-ink text-white dark:bg-[#F5ECEF] dark:text-[#1E1216]"
                              : "border border-border bg-surface-2 text-fg"
                          }`}
                        >
                          {m.body}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Saved replies + composer */}
                <form onSubmit={sendReply} className="mt-8 border-t border-border pt-4 space-y-3">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setReplyText(
                          "New A6 print pack dispatched today via courier, tracking shared shortly."
                        )
                      }
                      className="rounded-pill border border-border bg-surface-2 px-3 py-1 text-caption font-medium text-fg-2 hover:text-fg"
                    >
                      Send new pack
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setReplyText(
                          "We are shipping a replacement standee today at no charge."
                        )
                      }
                      className="rounded-pill border border-border bg-surface-2 px-3 py-1 text-caption font-medium text-fg-2 hover:text-fg"
                    >
                      Ship today
                    </button>
                    <button
                      type="button"
                      onClick={() => void resolveThread()}
                      className="rounded-pill border border-border bg-surface-2 px-3 py-1 text-caption font-medium text-fg-2 hover:text-fg"
                    >
                      Close as resolved
                    </button>
                  </div>

                  <Textarea
                    rows={3}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={`Reply to ${active.ownerName.split(" ")[0]}. Saved replies can be edited before sending.`}
                  />

                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-caption text-muted">
                      <Paperclip className="h-3.5 w-3.5" />
                      Attach
                    </span>
                    <Button type="submit" size="sm" disabled={sending}>
                      {sending ? "Sending…" : "Send reply"}
                    </Button>
                  </div>
                </form>
              </>
            ) : (
              <p className="text-small text-muted">Select a thread</p>
            )}
          </Card>
        </div>
      </PageReveal>
    </>
  );
}
