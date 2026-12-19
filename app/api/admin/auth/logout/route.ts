import { NextResponse } from "next/server";
import { clearAdminSessionCookie, clearOwnerSessionCookie } from "@/lib/auth";

export async function POST() {
  clearOwnerSessionCookie();
  clearAdminSessionCookie();
  return NextResponse.json({ ok: true });
}
