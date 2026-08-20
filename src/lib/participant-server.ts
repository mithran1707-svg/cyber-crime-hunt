import { getSupabase } from "./supabase";
import { getParticipantSessionToken } from "./auth";
import type { Participant, Stage } from "./types";

/**
 * Resolves the currently logged-in participant from the httpOnly
 * session cookie. Returns null if not logged in or token invalid.
 * This is the ONLY way participant identity is established —
 * there is no participant-supplied ID trusted anywhere else.
 */
export async function getCurrentParticipant(): Promise<Participant | null> {
  const token = getParticipantSessionToken();
  if (!token) return null;

  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("participants")
    .select("*")
    .eq("session_token", token)
    .maybeSingle();

  if (error || !data) return null;

  // touch last_seen_at (best-effort, ignore failure)
  await supabase
    .from("participants")
    .update({ last_seen_at: new Date().toISOString() })
    .eq("id", data.id);

  return data as Participant;
}

export async function getAllStagesOrdered(): Promise<Stage[]> {
  const supabase = getSupabase();
  const { data, error } = await supabase.from("stages").select("*").order("order_index", { ascending: true });
  if (error) throw error;
  return (data ?? []) as Stage[];
}

export async function getStageByKey(key: string): Promise<Stage | null> {
  const supabase = getSupabase();
  const { data, error } = await supabase.from("stages").select("*").eq("key", key).maybeSingle();
  if (error) throw error;
  return (data as Stage) ?? null;
}

/**
 * Server-side gate: is this participant currently allowed to view/act
 * on the given stage? A stage is accessible only if:
 *   1. It is released by the admin, AND
 *   2. The participant has reached at least this stage in order
 *      (i.e. every prior stage's gate was passed via PROCEED),
 * This is what prevents URL-guessing / skipping ahead — it is
 * checked on every API route, not just hidden in the UI.
 */
export function isStageUnlockedForParticipant(stage: Stage, participant: Participant, allStages: Stage[]): boolean {
  if (!stage.is_released) return false;
  const stageOrder = allStages.find((s) => s.key === stage.key)?.order_index ?? Infinity;
  const participantOrder = allStages.find((s) => s.key === participant.current_stage_key)?.order_index ?? -1;
  return stageOrder <= participantOrder;
}
