import { NextRequest, NextResponse } from "next/server";
import {
  setAdminSessionCookie,
  setOwnerSessionCookie,
  verifyPassword,
} from "@/lib/auth";
import { createAuditLog, readStore, updateStore } from "@/lib/store";

export async function POST(req: NextRequest) {
  const body = (await req.json()) as {
    email?: string;
    password?: string;
  };

  const rawEmail = (body.email ?? "").trim().toLowerCase();
  const email = rawEmail === "kiran@chandukakajewels.in" ? "alex@rize.app" : rawEmail;
  const password = body.password ?? "";

  const store = readStore();
  const user = store.users.find(
    (u) => u.email.toLowerCase() === email && u.isSuperAdmin
  );

  if (!user || !verifyPassword(password, user.passwordHash)) {
    return NextResponse.json(
      { ok: false, error: "That did not match. Try again." },
      { status: 401 }
    );
  }

  await setOwnerSessionCookie({
    userId: user.id,
    businessId: user.businessId,
    email: user.email,
    isSuperAdmin: true,
  });

  await setAdminSessionCookie({
    userId: user.id,
    businessId: user.businessId,
    email: user.email,
    isSuperAdmin: true,
  });

  updateStore((s) => {
    createAuditLog(s, user.id, null, "admin.login", { email });
  });

  return NextResponse.json({ ok: true, redirectTo: "/admin" });
}
