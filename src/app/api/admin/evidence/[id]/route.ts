import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { requireAdmin } from "@/lib/admin-guard";

export const dynamic = "force-dynamic";

const EDITABLE_FIELDS = [
  "title",
  "description",
  "evidence_type",
  "content_url",
  "content_text",
  "clue",
  "points",
  "is_visible",
  "order_index"
];

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const guard = requireAdmin();
  if (guard) return guard;

  const body = await req.json();
  const patch: Record<string, any> = {};
  for (const field of EDITABLE_FIELDS) {
    if (body[field] !== undefined) patch[field] = body[field];
  }

  const supabase = getSupabase();
  const { data, error } = await supabase.from("evidence").update(patch).eq("id", params.id).select("*").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  return NextResponse.json({ evidence: data });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const guard = requireAdmin();
  if (guard) return guard;

  const supabase = getSupabase();
  const { error } = await supabase.from("evidence").delete().eq("id", params.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  return NextResponse.json({ ok: true });
}
