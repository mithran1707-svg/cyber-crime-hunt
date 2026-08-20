import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import crypto from "crypto";

const ADMIN_COOKIE = "cch_admin_session";
export const PARTICIPANT_COOKIE = "cch_participant_session";

function getJwtSecret(): string {
  const secret = process.env.ADMIN_JWT_SECRET;
  if (!secret) {
    throw new Error("Missing ADMIN_JWT_SECRET environment variable. Set it in .env.local (any long random string).");
  }
  return secret;
}

// ---------------- Admin session (JWT in httpOnly cookie) ----------------

export function createAdminSessionCookie(username: string) {
  const token = jwt.sign({ role: "admin", username }, getJwtSecret(), { expiresIn: "12h" });
  cookies().set(ADMIN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 12
  });
}

export function clearAdminSessionCookie() {
  cookies().set(ADMIN_COOKIE, "", { path: "/", maxAge: 0 });
}

export function verifyAdminSession(): { username: string } | null {
  const token = cookies().get(ADMIN_COOKIE)?.value;
  if (!token) return null;
  try {
    const payload = jwt.verify(token, getJwtSecret()) as { role: string; username: string };
    if (payload.role !== "admin") return null;
    return { username: payload.username };
  } catch {
    return null;
  }
}

// ---------------- Participant session (opaque token mapped in DB) ----------------

export function generateParticipantSessionToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

export function setParticipantSessionCookie(token: string) {
  cookies().set(PARTICIPANT_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    // Session lasts the whole event window; participants may refresh/reconnect at any time.
    maxAge: 60 * 60 * 8
  });
}

export function getParticipantSessionToken(): string | null {
  return cookies().get(PARTICIPANT_COOKIE)?.value ?? null;
}

export function clearParticipantSessionCookie() {
  cookies().set(PARTICIPANT_COOKIE, "", { path: "/", maxAge: 0 });
}
