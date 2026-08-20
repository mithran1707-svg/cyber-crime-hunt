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
    .from("questions")
    .select("order_index")
    .eq("stage_id", body.stage_id)
    .order("order_index", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data, error } = await supabase
    .from("questions")
    .insert({
      stage_id: body.stage_id,
      order_index: (maxOrder?.order_index ?? -1) + 1,
      q_type: body.q_type ?? "single_choice",
      prompt: body.prompt ?? "Untitled question",
      options: body.options ?? [],
      correct_answer: body.correct_answer ?? [],
      points: body.points ?? 10
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ question: data });
}
