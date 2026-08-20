import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { getCurrentParticipant, getAllStagesOrdered, isStageUnlockedForParticipant } from "@/lib/participant-server";
import { gradeAnswer, recalcParticipantScore } from "@/lib/scoring";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const participant = await getCurrentParticipant();
  if (!participant) return NextResponse.json({ error: "Not logged in." }, { status: 401 });

  const body = await req.json();
  const questionId = String(body?.questionId ?? "");
  const response = body?.response;

  if (!questionId || response === undefined) {
    return NextResponse.json({ error: "Missing question or response." }, { status: 400 });
  }

  const supabase = getSupabase();
  const { data: question, error: qErr } = await supabase.from("questions").select("*").eq("id", questionId).maybeSingle();
  if (qErr || !question) return NextResponse.json({ error: "Question not found." }, { status: 404 });

  const { data: stage, error: sErr } = await supabase.from("stages").select("*").eq("id", question.stage_id).maybeSingle();
  if (sErr || !stage) return NextResponse.json({ error: "Stage not found." }, { status: 404 });

  const allStages = await getAllStagesOrdered();

  // Server-side authorization: participant must currently be on this exact stage AND it must be released.
  if (participant.current_stage_key !== stage.key || !isStageUnlockedForParticipant(stage, participant, allStages)) {
    return NextResponse.json({ error: "This round is not currently open for you." }, { status: 403 });
  }

  const { data: existing } = await supabase
    .from("answers")
    .select("id")
    .eq("participant_id", participant.id)
    .eq("question_id", questionId)
    .maybeSingle();

  if (existing && !stage.allow_answer_change) {
    return NextResponse.json({ error: "You have already submitted an answer for this question." }, { status: 409 });
  }

  const isCorrect = gradeAnswer(question.q_type, question.correct_answer as string[], response);
  const pointsAwarded = isCorrect ? question.points : 0;

  const { error: upsertErr } = await supabase
    .from("answers")
    .upsert(
      {
        participant_id: participant.id,
        question_id: questionId,
        response,
        is_correct: isCorrect,
        points_awarded: pointsAwarded,
        submitted_at: new Date().toISOString()
      },
      { onConflict: "participant_id,question_id" }
    );

  if (upsertErr) return NextResponse.json({ error: "Could not save answer." }, { status: 500 });

  await recalcParticipantScore(participant.id);

  return NextResponse.json({ ok: true, message: "Answer submitted." });
}
