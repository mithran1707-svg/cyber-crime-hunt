import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { requireAdmin } from "@/lib/admin-guard";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const guard = requireAdmin();
  if (guard) return guard;

  const body = await req.json();
  const supabase = getSupabase();

  const { data: maxOrder } = await supabase
    .from("evidence")
    .select("order_index")
    .eq("stage_id", body.stage_id)
    .order("order_index", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data, error } = await supabase
    .from("evidence")
    .insert({
      stage_id: body.stage_id,
      order_index: (maxOrder?.order_index ?? -1) + 1,
      title: body.title ?? "Untitled Evidence",
      description: body.description ?? "",
      evidence_type: body.evidence_type ?? "text",
      content_url: body.content_url ?? null,
      content_text: body.content_text ?? null,
      clue: body.clue ?? null,
      points: body.points ?? 0,
      is_visible: body.is_visible ?? true
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ evidence: data });
}
