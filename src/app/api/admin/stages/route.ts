import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { requireAdmin } from "@/lib/admin-guard";

export const dynamic = "force-dynamic";

export async function GET() {
  const guard = requireAdmin();
  if (guard) return guard;

  const supabase = getSupabase();
  const { data: stages, error } = await supabase.from("stages").select("*").order("order_index", { ascending: true });
  if (error) {
    console.error("admin/stages GET error", error);
    return NextResponse.json({ error: `${error.code ?? ""} ${error.message ?? "Could not load stages."}`.trim() }, { status: 500 });
  }

  const { data: evidence } = await supabase.from("evidence").select("*").order("order_index", { ascending: true });
  const { data: questions } = await supabase.from("questions").select("*").order("order_index", { ascending: true });

  return NextResponse.json({ stages, evidence: evidence ?? [], questions: questions ?? [] });
}

// Add a brand-new custom stage (admin can extend beyond the default 10).
export async function POST(req: NextRequest) {
  const guard = requireAdmin();
  if (guard) return guard;

  const body = await req.json();
  const supabase = getSupabase();

  const { data: event } = await supabase.from("events").select("id").limit(1).maybeSingle();
  const { data: maxOrder } = await supabase.from("stages").select("order_index").order("order_index", { ascending: false }).limit(1).maybeSingle();

  const key = String(body.key ?? "").trim() || `stage_${Date.now()}`;
  const insertPayload = {
    event_id: event?.id,
    order_index: (maxOrder?.order_index ?? -1) + 1,
    key,
    title: body.title ?? "New Stage",
    description: body.description ?? "",
    type: body.type ?? "generic",
    content: body.content ?? {},
    points: body.points ?? 0,
    time_limit_seconds: body.time_limit_seconds ?? null,
    is_released: false,
    allow_answer_change: body.allow_answer_change ?? false
  };

  const { data, error } = await supabase.from("stages").insert(insertPayload).select("*").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  return NextResponse.json({ stage: data });
}
