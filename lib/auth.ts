import crypto from "crypto";
import { cookies } from "next/headers";

const SESSION_COOKIE = "rz_v3_session";
const ADMIN_SESSION_COOKIE = "rz_v3_admin_session";
const SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 30; // 30 days for owner
const ADMIN_MAX_AGE_SEC = 60 * 30; // 30 minutes for super admin

function getSessionSecret(): string {
  return (
    process.env.SESSION_SECRET ||
    "reviewzy-v3-dev-session-secret-change-in-production"
  );
}

export interface SessionPayload {
  userId: string;
  businessId: string;
  email: string;
  isSuperAdmin: boolean;
  exp: number;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, expected] = storedHash.split(":");
  if (!salt || !expected) return false;
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return crypto.timingSafeEqual(
    Buffer.from(derived, "hex"),
    Buffer.from(expected, "hex")
  );
}

export function signToken(payload: SessionPayload): string {
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(data)
    .digest("base64url");
  return `${data}.${sig}`;
}

export function verifyToken(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(data)
    .digest("base64url");
  if (sig.length !== expectedSig.length) return null;
  const valid = crypto.timingSafeEqual(
    Buffer.from(sig),
    Buffer.from(expectedSig)
  );
  if (!valid) return null;
  try {
    const parsed = JSON.parse(
      Buffer.from(data, "base64url").toString("utf8")
    ) as SessionPayload;
    if (!parsed.userId || !parsed.exp || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function setOwnerSessionCookie(
  user: Omit<SessionPayload, "exp">
): Promise<void> {
  const payload: SessionPayload = {
    ...user,
    exp: Date.now() + SESSION_MAX_AGE_SEC * 1000,
  };
  const cookieStore = cookies();
  cookieStore.set(SESSION_COOKIE, signToken(payload), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SEC,
  });
}

export async function setAdminSessionCookie(
  user: Omit<SessionPayload, "exp">
): Promise<void> {
  const payload: SessionPayload = {
    ...user,
    isSuperAdmin: true,
    exp: Date.now() + ADMIN_MAX_AGE_SEC * 1000,
  };
  const cookieStore = cookies();
  cookieStore.set(ADMIN_SESSION_COOKIE, signToken(payload), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ADMIN_MAX_AGE_SEC,
  });
}

export function clearOwnerSessionCookie(): void {
  const cookieStore = cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export function clearAdminSessionCookie(): void {
  const cookieStore = cookies();
  cookieStore.delete(ADMIN_SESSION_COOKIE);
}

export function getOwnerSession(): SessionPayload | null {
  const cookieStore = cookies();
  const raw = cookieStore.get(SESSION_COOKIE)?.value;
  return verifyToken(raw);
}

export function getAdminSession(): SessionPayload | null {
  const cookieStore = cookies();
  const rawAdmin = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  const parsedAdmin = verifyToken(rawAdmin);
  if (parsedAdmin && parsedAdmin.isSuperAdmin) return parsedAdmin;

  // Single-login unified session: allow owner session with isSuperAdmin flag
  const rawOwner = cookieStore.get(SESSION_COOKIE)?.value;
  const parsedOwner = verifyToken(rawOwner);
  if (parsedOwner && parsedOwner.isSuperAdmin) return parsedOwner;

  return null;
}

export function hashIpDaily(ip: string): string {
  const day = new Date().toISOString().slice(0, 10);
  const salt = process.env.IP_HASH_SALT || "reviewzy-daily-salt";
  return crypto
    .createHash("sha256")
    .update(`${ip}:${day}:${salt}`)
    .digest("hex")
    .slice(0, 24);
}
