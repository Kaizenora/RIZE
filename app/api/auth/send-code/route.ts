import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { readStore, updateStore } from "@/lib/store";

export async function POST(req: NextRequest) {
  const body = (await req.json()) as { email?: string };
  const email = (body.email ?? "").trim().toLowerCase();

  if (!email || !email.includes("@")) {
    return NextResponse.json(
      { ok: false, error: "Enter a valid email address." },
      { status: 400 }
    );
  }

  const now = Date.now();
  const store = readStore();
  const existing = store.emailOtps.find((o) => o.email === email);
  if (existing && now - existing.lastSentAt < 60_000) {
    const waitSec = Math.ceil((60_000 - (now - existing.lastSentAt)) / 1000);
    return NextResponse.json(
      { ok: false, error: `Wait ${waitSec}s before requesting another code.` },
      { status: 429 }
    );
  }

  const code = String(crypto.randomInt(100000, 999999));
  updateStore((s) => {
    s.emailOtps = s.emailOtps.filter((o) => o.email !== email);
    s.emailOtps.push({
      email,
      code,
      expiresAt: now + 10 * 60_000,
      attempts: 0,
      lastSentAt: now,
    });
  });

  // In production, send via email provider; in local/demo mode, expose devPreviewCode
  return NextResponse.json({
    ok: true,
    expiresInMinutes: 10,
    devPreviewCode: process.env.NODE_ENV !== "production" ? code : undefined,
  });
}
