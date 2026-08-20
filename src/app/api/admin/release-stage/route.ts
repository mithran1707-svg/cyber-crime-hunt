import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { requireAdmin } from "@/lib/admin-guard";

export const dynamic = "force-dynamic";

// Releases (or locks) a stage by key. This is the single action that
// makes a stage visible/enterable to participants — nothing else does.
export async function POST(req: NextRequest) {
  const guard = requireAdmin();
  if (guard) return guard;

  const body = await req.json();
  const key = String(body?.key ?? "");
  const release = body?.release !== false; // default true

  if (!key) return NextResponse.json({ error: "Missing stage key." }, { status: 400 });

  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("stages")
    .update({
      is_released: release,
      released_at: release ? new Date().toISOString() : null,
      updated_at: new Date().toISOString()
    })
    .eq("key", key)
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  return NextResponse.json({ ok: true, stage: data });
}
