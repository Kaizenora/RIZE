import { NextRequest, NextResponse } from "next/server";
import { readStore, updateStore } from "@/lib/store";
import {
  setAdminSessionCookie,
  setOwnerSessionCookie,
  verifyPassword,
} from "@/lib/auth";

export async function POST(req: NextRequest) {
  const body = (await req.json()) as {
    mode?: "password" | "code";
    email?: string;
    password?: string;
    code?: string;
  };

  const rawEmail = (body.email ?? "").trim().toLowerCase();
  const email = rawEmail === "kiran@chandukakajewels.in" ? "alex@rize.app" : rawEmail;
  const mode = body.mode ?? "password";

  if (!email) {
    return NextResponse.json(
      { ok: false, error: "Enter your email address." },
      { status: 400 }
    );
  }

  const now = Date.now();
  const store = readStore();

  // Check rate limit: 5 attempts per email per 15 min -> 15 min lock
  const bucketKey = `signin:${email}`;
  const existingBucket = store.rateLimits.find((b) => b.key === bucketKey);
  if (existingBucket?.lockedUntil && now < existingBucket.lockedUntil) {
    return NextResponse.json(
      {
        ok: false,
        error: "Too many attempts. Sign in is locked for 15 minutes.",
      },
      { status: 429 }
    );
  }

  const recordFailure = () => {
    updateStore((s) => {
      let bucket = s.rateLimits.find((b) => b.key === bucketKey);
      if (!bucket || now > bucket.resetAt) {
        bucket = {
          key: bucketKey,
          count: 0,
          resetAt: now + 15 * 60_000,
          lockedUntil: null,
        };
        s.rateLimits = s.rateLimits.filter((b) => b.key !== bucketKey);
        s.rateLimits.push(bucket);
      }
      bucket.count += 1;
      if (bucket.count >= 5) {
        bucket.lockedUntil = now + 15 * 60_000;
      }
    });
  };

  const user = store.users.find((u) => u.email.toLowerCase() === email);
  if (!user) {
    recordFailure();
    return NextResponse.json(
      { ok: false, error: "That did not match. Try again." },
      { status: 401 }
    );
  }

  if (mode === "password") {
    const password = body.password ?? "";
    if (!password || !verifyPassword(password, user.passwordHash)) {
      recordFailure();
      return NextResponse.json(
        { ok: false, error: "That did not match. Try again." },
        { status: 401 }
      );
    }
  } else {
    const code = (body.code ?? "").trim();
    const otp = store.emailOtps.find((o) => o.email === email);
    if (!otp || now > otp.expiresAt || otp.attempts >= 5 || otp.code !== code) {
      updateStore((s) => {
        const target = s.emailOtps.find((o) => o.email === email);
        if (target) target.attempts += 1;
      });
      recordFailure();
      return NextResponse.json(
        { ok: false, error: "That did not match. Try again." },
        { status: 401 }
      );
    }
    updateStore((s) => {
      s.emailOtps = s.emailOtps.filter((o) => o.email !== email);
    });
  }

  // Clear rate limit on success
  updateStore((s) => {
    s.rateLimits = s.rateLimits.filter((b) => b.key !== bucketKey);
  });

  await setOwnerSessionCookie({
    userId: user.id,
    businessId: user.businessId,
    email: user.email,
    isSuperAdmin: user.isSuperAdmin,
  });

  if (user.isSuperAdmin) {
    await setAdminSessionCookie({
      userId: user.id,
      businessId: user.businessId,
      email: user.email,
      isSuperAdmin: true,
    });
  }

  const business = store.businesses.find((b) => b.id === user.businessId);
  const redirectTo =
    business?.status === "draft" ? "/onboarding" : "/dashboard";

  return NextResponse.json({
    ok: true,
    redirectTo,
  });
}
