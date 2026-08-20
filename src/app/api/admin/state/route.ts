import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { requireAdmin } from "@/lib/admin-guard";

export const dynamic = "force-dynamic";

export async function GET() {
  const guard = requireAdmin();
  if (guard) return guard;

  const supabase = getSupabase();

  const { data: stages } = await supabase.from("stages").select("*").order("order_index", { ascending: true });
  const { data: participants } = await supabase.from("participants").select("current_stage_key, status, last_seen_at");
  const { data: eventState } = await supabase.from("event_state").select("*").eq("id", 1).maybeSingle();

  const total = participants?.length ?? 0;
  const active = participants?.filter((p) => p.status === "active").length ?? 0;
  const completed = participants?.filter((p) => p.status === "completed").length ?? 0;

  const onlineThreshold = Date.now() - 2 * 60 * 1000; // seen in last 2 minutes
  const online = participants?.filter((p) => new Date(p.last_seen_at).getTime() > onlineThreshold).length ?? 0;

  const latestReleased = [...(stages ?? [])].reverse().find((s) => s.is_released);

  const perStageCounts: Record<string, number> = {};
  for (const s of stages ?? []) perStageCounts[s.key] = 0;
  for (const p of participants ?? []) {
    if (perStageCounts[p.current_stage_key] !== undefined) perStageCounts[p.current_stage_key]++;
  }

  return NextResponse.json({
    stats: { total, active, completed, online },
    currentReleasedStage: latestReleased ? { key: latestReleased.key, title: latestReleased.title } : null,
    stages,
    perStageCounts,
    eventState
  });
}
