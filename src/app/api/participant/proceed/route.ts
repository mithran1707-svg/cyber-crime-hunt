import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { getCurrentParticipant, getAllStagesOrdered } from "@/lib/participant-server";

export const dynamic = "force-dynamic";

// Participants NEVER auto-advance. This is the only route that moves
// a participant's current_stage_key forward, and it only does so if
// the target stage has been released by the admin.
export async function POST() {
  const participant = await getCurrentParticipant();
  if (!participant) return NextResponse.json({ error: "Not logged in." }, { status: 401 });

  const stages = await getAllStagesOrdered();
  const current = stages.find((s) => s.key === participant.current_stage_key);
  if (!current) return NextResponse.json({ error: "Invalid stage state." }, { status: 400 });

  const next = stages.find((s) => s.order_index === current.order_index + 1);
  if (!next) {
    return NextResponse.json({ error: "You are already at the final stage." }, { status: 400 });
  }

  if (!next.is_released) {
    return NextResponse.json(
      { error: `${next.title} has not been unlocked by the organizer yet.`, locked: true, nextStageTitle: next.title },
      { status: 423 }
    );
  }

  const supabase = getSupabase();
  const isLastStage = !stages.some((s) => s.order_index === next.order_index + 1);

  const { error } = await supabase
    .from("participants")
    .update({
      current_stage_key: next.key,
      status: isLastStage ? "completed" : "active",
      completed_at: isLastStage ? new Date().toISOString() : null
    })
    .eq("id", participant.id);

  if (error) return NextResponse.json({ error: "Could not advance stage." }, { status: 500 });

  return NextResponse.json({ ok: true, newStageKey: next.key, newStageTitle: next.title });
}
