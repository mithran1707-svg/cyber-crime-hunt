export type StageType =
  | "registration"
  | "crime_scene"
  | "investigation"
  | "lock"
  | "plot_twist"
  | "final_investigation"
  | "final_accusation"
  | "results"
  | "leaderboard"
  | "generic";

export interface Stage {
  id: string;
  event_id: string;
  order_index: number;
  key: string;
  title: string;
  description: string;
  type: StageType;
  content: Record<string, any>;
  points: number;
  time_limit_seconds: number | null;
  is_released: boolean;
  released_at: string | null;
  allow_answer_change: boolean;
}

export type EvidenceType = "text" | "image" | "pdf" | "audio" | "video";

export interface Evidence {
  id: string;
  stage_id: string;
  order_index: number;
  title: string;
  description: string;
  evidence_type: EvidenceType;
  content_url: string | null;
  content_text: string | null;
  clue: string | null;
  points: number;
  is_visible: boolean;
}

export type QuestionType = "single_choice" | "multi_choice" | "true_false" | "text" | "dropdown" | "evidence_select";

export interface QuestionOption {
  id: string;
  label: string;
}

// Client-safe question shape — correct_answer is stripped before sending to participants.
export interface QuestionPublic {
  id: string;
  stage_id: string;
  order_index: number;
  q_type: QuestionType;
  prompt: string;
  options: QuestionOption[];
  points: number;
}

export interface QuestionFull extends QuestionPublic {
  correct_answer: string[];
}

export interface Participant {
  id: string;
  unique_id: string;
  name: string;
  registration_number: string;
  status: "active" | "completed" | "disqualified";
  current_stage_key: string;
  score: number;
  correct_count: number;
  wrong_count: number;
  registered_at: string;
  last_seen_at: string;
  completed_at: string | null;
  attendance: boolean;
}

export interface ParticipantPublic {
  id: string;
  unique_id: string;
  name: string;
  registration_number: string;
  status: string;
  current_stage_key: string;
  score: number;
  registered_at: string;
}

export interface EventRow {
  id: string;
  title: string;
  description: string;
  case_story: string;
  time_bonus_enabled: boolean;
  registration_open: boolean;
}

export interface EventState {
  id: number;
  results_released: boolean;
  leaderboard_released: boolean;
}
