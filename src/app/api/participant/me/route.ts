import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { getCurrentParticipant, getAllStagesOrdered, isStageUnlockedForParticipant } from "@/lib/participant-server";
import type { QuestionFull, QuestionPublic } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const participant = await getCurrentParticipant();
  if (!participant) {
    return NextResponse.json({ error: "Not logged in." }, { status: 401 });
  }

  const supabase = getSupabase();
  const stages = await getAllStagesOrdered();

  const { data: event } = await supabase.from("events").select("*").limit(1).maybeSingle();
  const { data: eventState } = await supabase.from("event_state").select("*").eq("id", 1).maybeSingle();

  const currentStage = stages.find((s) => s.key === participant.current_stage_key) ?? stages[0];
  const nextStage = stages.find((s) => s.order_index === currentStage.order_index + 1) ?? null;

  const unlocked = isStageUnlockedForParticipant(currentStage, participant, stages);

  // Build the timeline (no secret content, just progress state) for the sidebar/stepper.
  const timeline = stages.map((s) => ({
    key: s.key,
    title: s.title,
    type: s.type,
    order_index: s.order_index,
    is_released: s.is_released,
    state:
      s.order_index < currentStage.order_index
        ? "completed"
        : s.order_index === currentStage.order_index
        ? "current"
        : "locked"
  }));

  let currentStagePayload: any = null;

  if (unlocked) {
    let evidence: any[] = [];
    let questions: QuestionPublic[] = [];
    let myAnswers: Record<string, any> = {};
    let myAccusation: any = null;

    if (["crime_scene", "investigation", "plot_twist", "final_investigation"].includes(currentStage.type)) {
      const { data } = await supabase
        .from("evidence")
        .select("*")
        .eq("stage_id", currentStage.id)
        .eq("is_visible", true)
        .order("order_index", { ascending: true });
      evidence = data ?? [];
    }

    if (currentStage.type === "lock") {
      const { data: qData } = await supabase
        .from("questions")
        .select("*")
        .eq("stage_id", currentStage.id)
        .order("order_index", { ascending: true });

      questions = ((qData ?? []) as QuestionFull[]).map(({ correct_answer, ...rest }) => rest);

      const { data: ansData } = await supabase
        .from("answers")
        .select("question_id, response, submitted_at")
        .eq("participant_id", participant.id)
        .in("question_id", (qData ?? []).map((q) => q.id));

      for (const a of ansData ?? []) {
        myAnswers[a.question_id] = { response: a.response, submitted_at: a.submitted_at };
      }
    }

    if (currentStage.type === "final_accusation") {
      const { data } = await supabase
        .from("final_accusations")
        .select("*")
        .eq("participant_id", participant.id)
        .maybeSingle();
      myAccusation = data ?? null;
    }

    if (currentStage.type === "results" && eventState?.results_released) {
      // Using normal selects instead of `head: true` counts — that combination
      // can trigger a PGRST125 "Invalid path" error through some serverless/edge
      // fetch layers, including Vercel.
      const { data: correctAnswerRows } = await supabase
        .from("answers")
        .select("id")
        .eq("participant_id", participant.id)
        .eq("is_correct", true);
      const correctTotal = correctAnswerRows?.length ?? 0;

      const { data: aboveRows } = await supabase
        .from("participants")
        .select("id")
        .gt("score", participant.score);
      const rankAbove = aboveRows?.length ?? 0;

      currentStagePayload = {
        key: currentStage.key,
        title: currentStage.title,
        type: currentStage.type,
        resultsReleased: true,
        finalScore: participant.score,
        correctAnswers: correctTotal ?? 0,
        rank: (rankAbove ?? 0) + 1,
        registeredAt: participant.registered_at,
        completedAt: participant.completed_at
      };
    } else if (currentStage.type === "results") {
      currentStagePayload = { key: currentStage.key, title: currentStage.title, type: currentStage.type, resultsReleased: false };
    } else {
      currentStagePayload = {
        key: currentStage.key,
        title: currentStage.title,
        description: currentStage.description,
        type: currentStage.type,
        content: currentStage.content,
        evidence,
        questions,
        myAnswers,
        myAccusation,
        allowAnswerChange: currentStage.allow_answer_change
      };
    }
  }

  return NextResponse.json({
    participant: {
      uniqueId: participant.unique_id,
      name: participant.name,
      registrationNumber: participant.registration_number,
      status: participant.status,
      score: participant.score,
      currentStageKey: participant.current_stage_key,
      registeredAt: participant.registered_at
    },
    event: event ? { title: event.title, description: event.description, caseStory: event.case_story } : null,
    timeline,
    unlocked,
    currentStage: currentStagePayload,
    nextStageReleased: nextStage ? nextStage.is_released : false,
    nextStageTitle: nextStage ? nextStage.title : null,
    eventState: eventState ? { resultsReleased: eventState.results_released, leaderboardReleased: eventState.leaderboard_released } : null
  });
}
