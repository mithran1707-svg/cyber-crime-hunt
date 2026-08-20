import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { getCurrentParticipant, getAllStagesOrdered, isStageUnlockedForParticipant, getStageByKey } from "@/lib/participant-server";
import { recalcParticipantScore } from "@/lib/scoring";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const participant = await getCurrentParticipant();
  if (!participant) return NextResponse.json({ error: "Not logged in." }, { status: 401 });

  const stage = await getStageByKey("final_accusation");
  if (!stage) return NextResponse.json({ error: "Final Accusation stage not configured." }, { status: 500 });

  const allStages = await getAllStagesOrdered();
  if (participant.current_stage_key !== stage.key || !isStageUnlockedForParticipant(stage, participant, allStages)) {
    return NextResponse.json({ error: "Final Accusation is not currently open for you." }, { status: 403 });
  }

  const supabase = getSupabase();
  const { data: existing } = await supabase
    .from("final_accusations")
    .select("id")
    .eq("participant_id", participant.id)
    .maybeSingle();

  if (existing && !stage.allow_answer_change) {
    return NextResponse.json({ error: "You have already submitted your final accusation." }, { status: 409 });
  }

  const body = await req.json();
  const culprit = String(body?.culprit ?? "").trim();
  const method = String(body?.method ?? "").trim();
  const motive = String(body?.motive ?? "").trim();
  const evidenceRef = String(body?.evidenceRef ?? "").trim();
  const explanation = String(body?.explanation ?? "").trim().slice(0, 2000);

  if (!culprit || !method || !motive || !evidenceRef) {
    return NextResponse.json({ error: "Please answer all required questions." }, { status: 400 });
  }

  const cfg = stage.content?.correct ?? {};
  const pts = stage.content?.points ?? { culprit: 25, method: 25, motive: 25, evidence_ref: 25 };
  const norm = (s: string) => s.trim().toLowerCase();

  let earned = 0;
  if (cfg.culprit && norm(cfg.culprit) === norm(culprit)) earned += pts.culprit ?? 0;
  if (cfg.method && norm(cfg.method) === norm(method)) earned += pts.method ?? 0;
  if (cfg.motive && norm(cfg.motive) === norm(motive)) earned += pts.motive ?? 0;
  if (cfg.evidence_ref && norm(cfg.evidence_ref) === norm(evidenceRef)) earned += pts.evidence_ref ?? 0;

  const { error } = await supabase.from("final_accusations").upsert(
    {
      participant_id: participant.id,
      culprit,
      method,
      motive,
      evidence_ref: evidenceRef,
      explanation,
      points_awarded: earned,
      submitted_at: new Date().toISOString()
    },
    { onConflict: "participant_id" }
  );

  if (error) return NextResponse.json({ error: "Could not save your accusation." }, { status: 500 });

  await recalcParticipantScore(participant.id);

  return NextResponse.json({ ok: true, message: "Final accusation submitted." });
}
