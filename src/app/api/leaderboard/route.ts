import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { getCurrentParticipant } from "@/lib/participant-server";

export const dynamic = "force-dynamic";

export async function GET() {
  const participant = await getCurrentParticipant();
  if (!participant) return NextResponse.json({ error: "Not logged in." }, { status: 401 });

  const supabase = getSupabase();
  const { data: state } = await supabase.from("event_state").select("leaderboard_released").eq("id", 1).maybeSingle();

  if (!state?.leaderboard_released) {
    return NextResponse.json({ released: false });
  }

  const { data: participants } = await supabase
    .from("participants")
    .select("unique_id, name, score, completed_at, registered_at")
    .order("score", { ascending: false })
    .order("completed_at", { ascending: true });

  const rows = (participants ?? []).map((p, i) => ({
    rank: i + 1,
    uniqueId: p.unique_id,
    name: p.name,
    score: p.score,
    completedAt: p.completed_at
  }));

  return NextResponse.json({ released: true, rows });
}
