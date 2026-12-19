import { NextRequest, NextResponse } from "next/server";
import { getOwnerSession } from "@/lib/auth";
import { createAuditLog, readStore, updateStore } from "@/lib/store";

export async function GET(req: NextRequest) {
  const session = getOwnerSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const store = readStore();
  const list = store.feedback
    .filter((f) => f.businessId === session.businessId)
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

  const tab = req.nextUrl.searchParams.get("tab") ?? "unseen";
  const counts = {
    unseen: list.filter((f) => f.status === "unseen").length,
    seen: list.filter((f) => f.status === "seen").length,
    all: list.length,
  };

  const items = list.filter((f) => {
    if (tab === "unseen") return f.status === "unseen";
    if (tab === "seen") return f.status === "seen";
    return true;
  });

  return NextResponse.json({ ok: true, counts, items });
}

export async function PATCH(req: NextRequest) {
  const session = getOwnerSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json()) as {
    feedbackId?: string;
    status?: "seen" | "unseen";
    internalNote?: string;
  };

  if (!body.feedbackId) {
    return NextResponse.json({ ok: false, error: "Missing feedbackId" }, { status: 400 });
  }

  const updated = updateStore((s) => {
    const item = s.feedback.find(
      (f) => f.id === body.feedbackId && f.businessId === session.businessId
    );
    if (!item) return null;

    if (body.status === "seen") {
      item.status = "seen";
      item.seenAt = new Date().toISOString();
    } else if (body.status === "unseen") {
      item.status = "unseen";
      item.seenAt = null;
    }

    if (typeof body.internalNote === "string") {
      item.internalNote = body.internalNote.trim() || null;
    }

    createAuditLog(s, session.userId, session.businessId, "feedback.updated", {
      feedbackId: item.id,
      status: item.status,
      hasNote: Boolean(item.internalNote),
    });

    return item;
  });

  if (!updated) {
    return NextResponse.json({ ok: false, error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true, item: updated });
}
