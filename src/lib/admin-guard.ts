import { NextResponse } from "next/server";
import { verifyAdminSession } from "./auth";

/** Throws a NextResponse-style guard for any admin API route. */
export function requireAdmin(): NextResponse | null {
  const session = verifyAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Admin authentication required." }, { status: 401 });
  }
  return null;
}
