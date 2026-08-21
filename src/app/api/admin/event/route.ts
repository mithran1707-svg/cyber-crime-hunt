import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { requireAdmin } from "@/lib/admin-guard";

export const dynamic = "force-dynamic";

export async function GET() {
  const guard = requireAdmin();
  if (guard) return guard;

  const supabase = getSupabase();
  const { data, error } = await supabase.from("events").select("*").limit(1).maybeSingle();
  if (error) {
    console.error("admin/event GET error", error);
    return NextResponse.json({ error: `${error.code ?? ""} ${error.message ?? "Could not load event."}`.trim() }, { status: 500 });
  }
  if (!data) {
    console.error("admin/event GET: no event row found in events table");
    return NextResponse.json({ error: "No row exists in the events table. Insert one via Supabase Table Editor or re-run seed.sql." }, { status: 500 });
  }
  return NextResponse.json({ event: data });
}

export async function PATCH(req: NextRequest) {
  const guard = requireAdmin();
  if (guard) return guard;

  const body = await req.json();
  const supabase = getSupabase();

  const { data: existing } = await supabase.from("events").select("id").limit(1).maybeSingle();
  if (!existing) return NextResponse.json({ error: "No event row found." }, { status: 404 });

  const patch: Record<string, any> = { updated_at: new Date().toISOString() };
  for (const field of ["title", "description", "case_story", "time_bonus_enabled", "registration_open"]) {
    if (body[field] !== undefined) patch[field] = body[field];
  }

  const { error } = await supabase.from("events").update(patch).eq("id", existing.id);
  if (error) return NextResponse.json({ error: "Could not update event." }, { status: 500 });

  return NextResponse.json({ ok: true });
}
