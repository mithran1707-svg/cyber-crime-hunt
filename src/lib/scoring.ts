import { getSupabase } from "./supabase";
import type { QuestionType } from "./types";

/**
 * Grades a single answer against the server-only correct_answer.
 * This never runs on the client — correct answers never leave the server.
 */
export function gradeAnswer(qType: QuestionType, correctAnswer: string[], response: unknown): boolean {
  const normalize = (v: string) => v.trim().toLowerCase();

  switch (qType) {
    case "single_choice":
    case "dropdown":
    case "true_false": {
      const r = typeof response === "string" ? response : Array.isArray(response) ? response[0] : "";
      return correctAnswer.length === 1 && normalize(String(r)) === normalize(correctAnswer[0] ?? "");
    }
    case "multi_choice":
    case "evidence_select": {
      const r = Array.isArray(response) ? response.map((x) => normalize(String(x))) : [];
      const c = correctAnswer.map(normalize);
      return r.length === c.length && c.every((x) => r.includes(x));
    }
    case "text": {
      const r = normalize(String(response ?? ""));
      return correctAnswer.some((c) => normalize(c) === r);
    }
    default:
      return false;
  }
}

/** Recomputes and persists a participant's total score from all graded sources. */
export async function recalcParticipantScore(participantId: string) {
  const supabase = getSupabase();

  const { data: answers } = await supabase
    .from("answers")
    .select("points_awarded, is_correct")
    .eq("participant_id", participantId);

  const { data: accusation } = await supabase
    .from("final_accusations")
    .select("points_awarded")
    .eq("participant_id", participantId)
    .maybeSingle();

  const answerPoints = (answers ?? []).reduce((sum, a) => sum + (a.points_awarded ?? 0), 0);
  const correctCount = (answers ?? []).filter((a) => a.is_correct).length;
  const wrongCount = (answers ?? []).length - correctCount;
  const accusationPoints = accusation?.points_awarded ?? 0;

  const total = answerPoints + accusationPoints;

  await supabase
    .from("participants")
    .update({ score: total, correct_count: correctCount, wrong_count: wrongCount })
    .eq("id", participantId);

  return total;
}
