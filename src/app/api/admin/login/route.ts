import { NextRequest, NextResponse } from "next/server";
import { createAdminSessionCookie } from "@/lib/auth";

export const dynamic = "force-dynamic";

// Admin credentials are configured via environment variables
// (ADMIN_USERNAME / ADMIN_PASSWORD) — see .env.example. Nothing
// is stored in the database, and the password is never sent
// anywhere except this one server-side comparison.
export async function POST(req: NextRequest) {
  const body = await req.json();
  const username = String(body?.username ?? "");
  const password = String(body?.password ?? "");

  const expectedUser = process.env.ADMIN_USERNAME;
  const expectedPass = process.env.ADMIN_PASSWORD;

  if (!expectedUser || !expectedPass) {
    return NextResponse.json(
      { error: "Admin credentials are not configured on the server. Set ADMIN_USERNAME and ADMIN_PASSWORD." },
      { status: 500 }
    );
  }

  if (username !== expectedUser || password !== expectedPass) {
    return NextResponse.json({ error: "Invalid username or password." }, { status: 401 });
  }

  createAdminSessionCookie(username);
  return NextResponse.json({ ok: true });
}
