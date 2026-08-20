import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { requireAdmin } from "@/lib/admin-guard";

export const dynamic = "force-dynamic";

export async function GET() {
  const guard = requireAdmin();
  if (guard) return guard;

  const supabase = getSupabase();

  const { data: stagesRaw, error: stagesError } = await supabase
    .from("stages")
    .select("*")
    .order("order_index", { ascending: true });
  const { data: participantsRaw, error: participantsError } = await supabase
    .from("participants")
    .select("current_stage_key, status, last_seen_at");
  const { data: eventState, error: eventStateError } = await supabase
    .from("event_state")
    .select("*")
    .eq("id", 1)
    .maybeSingle();

  // Log the real Supabase error (visible in Vercel Runtime Logs) instead of
  // silently returning null, which previously crashed the dashboard on
  // stages.map(...). Common causes: wrong Supabase key (anon instead of
  // service_role), or schema.sql not fully applied.
  if (stagesError) console.error("admin/state stages error", stagesError);
  if (participantsError) console.error("admin/state participants error", participantsError);
  if (eventStateError) console.error("admin/state eventState error", eventStateError);

  const stages = stagesRaw ?? [];
  const participants = participantsRaw ?? [];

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
