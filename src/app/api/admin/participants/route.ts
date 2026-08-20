import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { requireAdmin } from "@/lib/admin-guard";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const guard = requireAdmin();
  if (guard) return guard;

  const search = req.nextUrl.searchParams.get("q")?.trim() ?? "";
  const supabase = getSupabase();

  let query = supabase
    .from("participants")
    .select("*")
    .order("registered_at", { ascending: true });

  if (search) {
    query = query.or(
      `name.ilike.%${search}%,registration_number.ilike.%${search}%,unique_id.ilike.%${search}%`
    );
  }

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: "Could not load participants." }, { status: 500 });

  const total = data?.length ?? 0;
  const active = data?.filter((p) => p.status === "active").length ?? 0;
  const completed = data?.filter((p) => p.status === "completed").length ?? 0;

  return NextResponse.json({
    participants: data,
    stats: { total, active, completed }
  });
}
