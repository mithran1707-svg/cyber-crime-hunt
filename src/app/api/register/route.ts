import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { generateParticipantSessionToken, setParticipantSessionCookie } from "@/lib/auth";

export const dynamic = "force-dynamic";

function sanitize(input: string) {
  return input.trim().replace(/\s+/g, " ").slice(0, 120);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name = sanitize(String(body?.name ?? ""));
    const registrationNumber = sanitize(String(body?.registrationNumber ?? "")).replace(/\s/g, "");

    if (!name || name.length < 2) {
      return NextResponse.json({ error: "Please enter a valid full name." }, { status: 400 });
    }
    if (!registrationNumber || registrationNumber.length < 3) {
      return NextResponse.json({ error: "Please enter a valid registration number." }, { status: 400 });
    }

    const supabase = getSupabase();

    // Check event registration is open
    const { data: event } = await supabase.from("events").select("registration_open").limit(1).maybeSingle();
    if (event && event.registration_open === false) {
      return NextResponse.json({ error: "Registration is currently closed by the organizer." }, { status: 403 });
    }

    // Duplicate registration number check
    const { data: existing } = await supabase
      .from("participants")
      .select("id, unique_id, session_token")
      .eq("registration_number", registrationNumber)
      .maybeSingle();

    if (existing) {
      // Same student re-opening the page — log them back in instead of erroring hard,
      // but do NOT allow re-registration under the same number as a "new" entry.
      setParticipantSessionCookie(existing.session_token);
      return NextResponse.json({
        alreadyRegistered: true,
        uniqueId: existing.unique_id,
        message: "This registration number is already registered. Logging you back in."
      });
    }

    // Generate next sequential unique ID: CCH-001, CCH-002, ...
    // (Using a normal select instead of `head: true` count — that combination
    // triggers a PGRST125 "Invalid path" error through some serverless/edge
    // fetch layers, including Vercel.)
    const { data: existingIds, error: countError } = await supabase
      .from("participants")
      .select("id");

    if (countError) throw countError;

    const nextNumber = (existingIds?.length ?? 0) + 1;
    const uniqueId = `CCH-${String(nextNumber).padStart(3, "0")}`;
    const sessionToken = generateParticipantSessionToken();

    const { data: inserted, error: insertError } = await supabase
      .from("participants")
      .insert({
        name,
        registration_number: registrationNumber,
        unique_id: uniqueId,
        session_token: sessionToken,
        status: "active",
        current_stage_key: "registration",
        score: 0,
        attendance: true
      })
      .select("id, unique_id")
      .single();

    if (insertError) {
      // Race condition on unique constraints (regno or unique_id) — surface a clean error
      if (String(insertError.message).toLowerCase().includes("duplicate")) {
        return NextResponse.json({ error: "This registration number is already registered." }, { status: 409 });
      }
      throw insertError;
    }

    setParticipantSessionCookie(sessionToken);

    return NextResponse.json({
      alreadyRegistered: false,
      uniqueId: inserted.unique_id,
      message: "Registration successful."
    });
  } catch (err: any) {
    console.error("register error", err);
    return NextResponse.json({ error: "Registration failed. Please try again." }, { status: 500 });
  }
}
