-- ============================================================
-- CYBER CRIME HUNT — Database Schema (Supabase / PostgreSQL)
-- ============================================================
-- Run this whole file once in Supabase SQL Editor (Project > SQL Editor > New query).
-- It is safe to re-run: it drops and recreates the app tables.
-- Row Level Security is enabled and locked down — ALL reads/writes
-- from the app go through Next.js server API routes using the
-- SUPABASE_SERVICE_ROLE_KEY, never the browser. No RLS policies
-- are defined for anon/authenticated, so anon key access is fully blocked.
-- ============================================================

drop table if exists final_accusations cascade;
drop table if exists answers cascade;
drop table if exists questions cascade;
drop table if exists evidence cascade;
drop table if exists stages cascade;
drop table if exists participants cascade;
drop table if exists event_state cascade;
drop table if exists events cascade;
drop table if exists admin_users cascade;

-- ------------------------------------------------------------
-- events: top-level event metadata (title/description/case story)
-- ------------------------------------------------------------
create table events (
  id uuid primary key default gen_random_uuid(),
  title text not null default 'CYBER CRIME HUNT',
  description text not null default '',
  case_story text not null default '',
  time_bonus_enabled boolean not null default false,
  registration_open boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- admin_users: for future multi-admin support.
-- Passwords are stored as salted hashes only (never plaintext).
-- The seed admin is created by the app on first login using
-- ADMIN_USERNAME / ADMIN_PASSWORD env vars if this table is empty,
-- so you do not have to hand-write a bcrypt hash to get started.
-- ------------------------------------------------------------
create table admin_users (
  id uuid primary key default gen_random_uuid(),
  username text not null unique,
  password_hash text not null,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- stages: ordered list of event stages. `type` drives which
-- participant UI renders. content is free-form per-stage JSON
-- (story text, images, plot twist copy, instructions, etc.)
-- ------------------------------------------------------------
create table stages (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  order_index int not null,
  key text not null unique, -- stable machine key e.g. 'crime_scene'
  title text not null,
  description text not null default '',
  type text not null check (type in (
    'registration','crime_scene','investigation','lock',
    'plot_twist','final_investigation','final_accusation',
    'results','leaderboard','generic'
  )),
  content jsonb not null default '{}'::jsonb,
  points int not null default 0,
  time_limit_seconds int,
  is_released boolean not null default false,
  released_at timestamptz,
  allow_answer_change boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_stages_order on stages(order_index);

-- ------------------------------------------------------------
-- evidence: items attached to a stage (crime scene / investigation rounds)
-- ------------------------------------------------------------
create table evidence (
  id uuid primary key default gen_random_uuid(),
  stage_id uuid not null references stages(id) on delete cascade,
  order_index int not null default 0,
  title text not null,
  description text not null default '',
  evidence_type text not null check (evidence_type in ('text','image','pdf','audio','video')),
  content_url text,          -- for image/pdf/audio/video
  content_text text,         -- for text evidence / transcripts
  clue text,                 -- optional hint shown alongside
  points int not null default 0,
  is_visible boolean not null default true,
  created_at timestamptz not null default now()
);

create index idx_evidence_stage on evidence(stage_id, order_index);

-- ------------------------------------------------------------
-- questions: Lock rounds and any stage that needs graded answers.
-- correct_answer is NEVER sent to the participant client — only
-- read by server API routes with the service role key.
-- ------------------------------------------------------------
create table questions (
  id uuid primary key default gen_random_uuid(),
  stage_id uuid not null references stages(id) on delete cascade,
  order_index int not null default 0,
  q_type text not null check (q_type in (
    'single_choice','multi_choice','true_false','text','dropdown','evidence_select'
  )),
  prompt text not null,
  options jsonb not null default '[]'::jsonb,       -- [{id,label}]
  correct_answer jsonb not null default '[]'::jsonb, -- array of option ids OR string for text type (case-insensitive match list)
  points int not null default 10,
  created_at timestamptz not null default now()
);

create index idx_questions_stage on questions(stage_id, order_index);

-- ------------------------------------------------------------
-- participants
-- ------------------------------------------------------------
create table participants (
  id uuid primary key default gen_random_uuid(),
  unique_id text not null unique,       -- CCH-001, CCH-002, ...
  name text not null,
  registration_number text not null unique,
  session_token text not null unique,   -- httpOnly cookie value maps here
  status text not null default 'active' check (status in ('active','completed','disqualified')),
  current_stage_key text not null default 'registration',
  score int not null default 0,
  correct_count int not null default 0,
  wrong_count int not null default 0,
  registered_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  completed_at timestamptz,
  attendance boolean not null default true
);

create index idx_participants_unique_id on participants(unique_id);
create index idx_participants_regno on participants(registration_number);

-- ------------------------------------------------------------
-- answers: one row per participant/question. Unique constraint
-- prevents double-scoring; resubmission updates the row only
-- when the owning stage has allow_answer_change = true and the
-- stage is still released (checked in API layer).
-- ------------------------------------------------------------
create table answers (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references participants(id) on delete cascade,
  question_id uuid not null references questions(id) on delete cascade,
  response jsonb not null,
  is_correct boolean not null default false,
  points_awarded int not null default 0,
  submitted_at timestamptz not null default now(),
  unique (participant_id, question_id)
);

-- ------------------------------------------------------------
-- final_accusations: the 5-part final answer + admin grading config lives on the stage content
-- ------------------------------------------------------------
create table final_accusations (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references participants(id) on delete cascade unique,
  culprit text,
  method text,
  motive text,
  evidence_ref text,
  explanation text,
  points_awarded int not null default 0,
  submitted_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- event_state: single row — global switches that don't belong to one stage
-- ------------------------------------------------------------
create table event_state (
  id int primary key default 1,
  results_released boolean not null default false,
  leaderboard_released boolean not null default false,
  updated_at timestamptz not null default now(),
  constraint single_row check (id = 1)
);

insert into event_state (id) values (1);

-- ------------------------------------------------------------
-- Lock everything down from direct client (anon/authenticated) access.
-- All access happens server-side via the service role key.
-- ------------------------------------------------------------
alter table events enable row level security;
alter table admin_users enable row level security;
alter table stages enable row level security;
alter table evidence enable row level security;
alter table questions enable row level security;
alter table participants enable row level security;
alter table answers enable row level security;
alter table final_accusations enable row level security;
alter table event_state enable row level security;
-- No policies are created, so with RLS enabled and no policy,
-- anon/authenticated roles get zero access. service_role bypasses RLS.

-- ------------------------------------------------------------
-- Default event row + default 10 stages (Stage 0 - Stage 9)
-- Uses a PL/pgSQL block instead of psql's \gset, so this runs
-- fine in the Supabase SQL Editor (which is not a psql session).
-- ------------------------------------------------------------
do $$
declare
  v_event_id uuid;
begin
  insert into events (title, description, case_story)
  values (
    'CYBER CRIME HUNT',
    'A solo digital-forensics investigation game for Drestien Week.',
    'On the night of the annual tech fest, ₹8.7 Lakh vanished from the college fintech club''s escrow account. No alarms. No broken doors. Just a clean digital trail waiting to be uncovered. You are the investigator. Follow the evidence.'
  )
  returning id into v_event_id;

  insert into stages (event_id, order_index, key, title, description, type, content, points, is_released, allow_answer_change) values
    (v_event_id, 0, 'registration', 'Registration', 'Registration desk — check in to receive your unique investigator ID.', 'registration', '{}', 0, true, false),
    (v_event_id, 1, 'crime_scene', 'Crime Scene', 'CASE #047 — THE VANISHING ₹8.7 LAKH', 'crime_scene', '{"story":"A fictional cybercrime case briefing goes here. Edit this from the Event Builder before the event."}', 0, false, false),
    (v_event_id, 2, 'investigation_1', 'Investigation Round 1', 'Analyze the available evidence and determine what happened.', 'investigation', '{"story":""}', 0, false, false),
    (v_event_id, 3, 'lock_1', 'Lock 1', 'Answer the questions based on what you uncovered.', 'lock', '{"instructions":"Submit your answers before this round closes."}', 0, false, false),
    (v_event_id, 4, 'plot_twist', 'Plot Twist', 'BREAKING UPDATE', 'plot_twist', '{"story":"A new piece of evidence has been discovered..."}', 0, false, false),
    (v_event_id, 5, 'investigation_2', 'Investigation Round 2', 'New evidence has surfaced. Reassess your theory.', 'investigation', '{"story":""}', 0, false, false),
    (v_event_id, 6, 'lock_2', 'Lock 2', 'Second set of questions.', 'lock', '{"instructions":"Submit your answers before this round closes."}', 0, false, false),
    (v_event_id, 7, 'final_investigation', 'Final Investigation', 'One last review before you name a suspect.', 'final_investigation', '{"story":""}', 0, false, false),
    (v_event_id, 8, 'final_accusation', 'Final Accusation', 'Submit your final findings.', 'final_accusation', '{"culprit_options":[],"method_options":[],"motive_options":[],"correct":{"culprit":"","method":"","motive":"","evidence_ref":""},"points":{"culprit":25,"method":25,"motive":25,"evidence_ref":25}}', 100, false, false),
    (v_event_id, 9, 'results', 'Results', 'Investigation results.', 'results', '{}', 0, false, false);
end $$;
