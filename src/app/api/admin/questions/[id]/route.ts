import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { requireAdmin } from "@/lib/admin-guard";

export const dynamic = "force-dynamic";

const EDITABLE_FIELDS = ["q_type", "prompt", "options", "correct_answer", "points", "order_index"];

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const guard = requireAdmin();
  if (guard) return guard;

  const body = await req.json();
  const patch: Record<string, any> = {};
  for (const field of EDITABLE_FIELDS) {
    if (body[field] !== undefined) patch[field] = body[field];
  }

  const supabase = getSupabase();
  const { data, error } = await supabase.from("questions").update(patch).eq("id", params.id).select("*").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  return NextResponse.json({ question: data });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const guard = requireAdmin();
  if (guard) return guard;

  const supabase = getSupabase();
  const { error } = await supabase.from("questions").delete().eq("id", params.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  return NextResponse.json({ ok: true });
}
