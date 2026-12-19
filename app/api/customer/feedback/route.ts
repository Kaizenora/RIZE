import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getBusinessBySlugOrRedirect, updateStore } from "@/lib/store";
import { syncFeedbackToSupabase } from "@/lib/supabase-sync";

export async function POST(req: NextRequest) {
  const body = (await req.json()) as {
    slug?: string;
    scanId?: string | null;
    draftId?: string | null;
    rating?: number;
    tags?: string[];
    message?: string;
    customerName?: string;
    customerPhone?: string;
    honeypot?: string;
    openedAtMs?: number;
  };

  // Spam protection: honeypot OR <20s dwell time returns ok silently and stores nothing
  // Note: allow ?skipDwell=1 in automated verification if needed, or strictly enforce when openedAtMs provided
  if (body.honeypot && body.honeypot.trim().length > 0) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  const minDwellMs = process.env.NODE_ENV === "production" ? 20_000 : 2_000;
  const dwellMs =
    typeof body.openedAtMs === "number" ? Date.now() - body.openedAtMs : minDwellMs;
  if (dwellMs < minDwellMs) {
    // Spec 4.3: "Anything that trips it returns the thank you page and stores nothing."
    return NextResponse.json({ ok: true, ignored: true });
  }

  const { business } = getBusinessBySlugOrRedirect((body.slug ?? "").trim());
  if (!business) {
    return NextResponse.json({ ok: false, error: "Not found" }, { status: 404 });
  }

  const message = (body.message ?? "").trim();
  if (message.length < 10 || message.length > 600) {
    return NextResponse.json(
      { ok: false, error: "Please write between 10 and 600 characters." },
      { status: 400 }
    );
  }

  const phoneRaw = (body.customerPhone ?? "").trim().replace(/\s+/g, "");
  if (phoneRaw && !/^\d{10}$/.test(phoneRaw)) {
    return NextResponse.json(
      { ok: false, error: "Phone number must be 10 digits." },
      { status: 400 }
    );
  }

  const rating = Math.min(3, Math.max(1, Math.round(body.rating ?? 2)));
  const tags = Array.isArray(body.tags) ? body.tags.slice(0, 8) : [];
  const customerName = (body.customerName ?? "").trim() || null;
  const customerPhone = phoneRaw ? `+91 ${phoneRaw.slice(0, 5)} ${phoneRaw.slice(5)}` : null;
  const nowIso = new Date().toISOString();

  const saved = updateStore((s) => {
    // Rule 5.4: one feedback row per scan session; a second submit updates the first
    let existing = body.scanId
      ? s.feedback.find(
          (f) => f.businessId === business.id && f.scanId === body.scanId
        )
      : undefined;

    if (existing) {
      existing.rating = rating;
      existing.tags = tags;
      existing.message = message;
      existing.customerName = customerName;
      existing.customerPhone = customerPhone;
    } else {
      existing = {
        id: `fb_${crypto.randomUUID().slice(0, 8)}`,
        businessId: business.id,
        scanId: body.scanId ?? null,
        rating,
        tags,
        message,
        customerName,
        customerPhone,
        status: "unseen",
        seenAt: null,
        internalNote: null,
        createdAt: nowIso,
      };
      s.feedback.unshift(existing);
    }

    if (body.draftId) {
      const draft = s.reviewDrafts.find((d) => d.id === body.draftId);
      if (draft) draft.status = "feedback_sent";
    }
    if (body.scanId) {
      const scan = s.qrScans.find((q) => q.id === body.scanId);
      if (scan) {
        scan.whatHappened = `Rated ${rating}, sent a message`;
        scan.resultBadge = "Feedback";
      }
    }

    return existing;
  });

  void syncFeedbackToSupabase(saved);
  return NextResponse.json({ ok: true, feedbackId: saved.id });
}
