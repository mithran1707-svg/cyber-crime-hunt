import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { requireAdmin } from "@/lib/admin-guard";

export const dynamic = "force-dynamic";

export async function GET() {
  const guard = requireAdmin();
  if (guard) return guard;

  const supabase = getSupabase();
  const { data, error } = await supabase.from("events").select("*").limit(1).maybeSingle();
  if (error) return NextResponse.json({ error: "Could not load event." }, { status: 500 });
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
