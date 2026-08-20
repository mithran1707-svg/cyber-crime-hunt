# CYBER CRIME HUNT — Drestien Week

A full-stack, two-panel event platform for a solo digital-forensics investigation game:

- **Participant Panel** — registration, unique investigator ID, a stage-gated "command center" (crime scene, evidence, lock rounds, plot twist, final accusation, results, leaderboard).
- **Admin / Organizer Panel** — login, live dashboard, event builder (stages/evidence/questions), event control (release stages one at a time), participant table with search + CSV export, results & leaderboard release.

Built with **Next.js 14 (App Router, TypeScript)**, **Tailwind CSS**, and **Supabase (Postgres)**. Deploys to **Vercel**.

---

## 1. How the event-control system works (read this first)

Nothing advances automatically. The flow for every stage is:

```
Admin creates stage content in Event Builder
        ↓
Admin clicks "RELEASE <STAGE>" in Event Control
        ↓
Participant's dashboard (polling every 4s) unlocks that stage
        ↓
Participant reads/answers, then clicks PROCEED
        ↓
Server checks: is the NEXT stage released? 
   NO  → "has not been unlocked by the organizer yet."
   YES → participant moves forward
```

This is enforced **server-side** in `/api/participant/proceed` and `/api/participant/me` — a participant cannot skip ahead by guessing a URL or calling the API directly, because every stage read/answer checks the participant's `current_stage_key` against the stage's `is_released` flag in the database.

---

## 2. Project structure

```
src/
  app/
    page.tsx                 → participant registration/landing page
    dashboard/page.tsx        → participant command center (polls state, renders current stage)
    admin/
      login/page.tsx
      dashboard/page.tsx      → live stats overview
      control/page.tsx        → RELEASE STAGE buttons + confirmation
      builder/page.tsx        → event/stage/evidence/question editor
      participants/page.tsx   → table, search, CSV export
      leaderboard/page.tsx    → release results/leaderboard, ranked table
    api/                      → all server logic (see below)
  lib/
    supabase.ts               → server-only Supabase client (service role key)
    auth.ts                   → admin JWT cookie + participant session cookie
    participant-server.ts     → resolves logged-in participant, stage-gating logic
    scoring.ts                → server-side answer grading (never exposed to client)
    types.ts
  components/                 → EvidenceCard, QuestionBlock, StageTimeline, WaitingForOrganizer
supabase/
  schema.sql                  → full DB schema + default 10 stages (run this first)
  seed.sql                    → optional demo evidence/questions for the sample case
```

### Key security properties
- Correct answers (`questions.correct_answer`, final-accusation config) are **only** read server-side with the Supabase **service role** key. They are stripped out before any participant-facing API response.
- All admin API routes call `requireAdmin()`, which verifies a signed JWT cookie set at login.
- All participant API routes resolve identity from an **httpOnly session cookie** mapped to a `session_token` column in `participants` — never from a client-supplied ID. Refreshing the page or reconnecting keeps you logged in and your progress intact.
- Row Level Security is enabled on every table with **no policies**, so the anon/public Supabase key (which is never even used in this project) has zero access. Everything goes through the server.

---

## 3. Supabase setup

1. Create a project at [supabase.com](https://supabase.com).
2. Go to **SQL Editor → New query**, paste the entire contents of `supabase/schema.sql`, and run it. This creates all tables, locks down RLS, and inserts the default event + 10 stages (Registration → Results).
3. *(Optional, recommended for your first test run)* Run `supabase/seed.sql` the same way to load a ready-made demo case (6 evidence items + 4 questions in Crime Scene / Lock 1) so you can test the full flow immediately.
4. Go to **Project Settings → API** and copy:
   - **Project URL** → this is `SUPABASE_URL`
   - **service_role** secret key (NOT the `anon` key) → this is `SUPABASE_SERVICE_ROLE_KEY`

⚠️ The service role key bypasses Row Level Security — never put it in client-side code or commit it to git. This project only reads it inside server-side API route files.

---

## 4. Local setup

```bash
npm install
cp .env.example .env.local
```

Fill in `.env.local`:

```
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
ADMIN_USERNAME=admin
ADMIN_PASSWORD=choose-a-strong-password
ADMIN_JWT_SECRET=$(openssl rand -hex 32)
```

Then:

```bash
npm run dev
```

- Participant flow: `http://localhost:3000/`
- Admin panel: `http://localhost:3000/admin/login`

---

## 5. Deploying to Vercel

1. Push this project to a GitHub repo.
2. In [vercel.com](https://vercel.com), click **New Project** and import the repo.
3. In **Environment Variables**, add the same four variables from `.env.example` (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `ADMIN_JWT_SECRET`) for the **Production** environment.
4. Deploy. Vercel auto-detects Next.js — no extra build configuration needed.
5. Once live, open `https://<your-app>.vercel.app/admin/login` and log in with your admin credentials to start building the event.

No other setup is required — there is no separate backend to host; all API logic runs as Vercel serverless functions under `/api/*`.

---

## 6. Organizer workflow

### Before the event
1. Log in at `/admin/login`.
2. **Event Builder → Event Details**: set title, description, case story, and whether registration is open.
3. **Event Builder → Stages**: for each stage (Crime Scene, Investigation Round 1, Lock 1, Plot Twist, …), fill in the story text, add evidence items (text/image/pdf/audio/video, with optional clue and points), and for Lock stages add questions (single choice, multi choice, true/false, text, dropdown) with correct answers and points. Add more stages if you need them — nothing is hardcoded.
4. For the **Final Accusation** stage, set the correct culprit / method / motive / evidence reference and how many points each is worth.
5. Everything is saved to the database immediately — nothing needs a code deploy.

### Event day
1. Open **Event Control**. Only the next stage in sequence is clickable, to prevent accidentally skipping ahead.
2. Let participants register at the participant URL (`/`) — this is open by default and generates `CCH-001`, `CCH-002`, … automatically.
3. When ready, click **RELEASE CRIME SCENE**, confirm, and participants' dashboards unlock it within ~4 seconds (auto-polling).
4. Continue down the list: Investigation Round 1 → Lock 1 → Plot Twist → Investigation Round 2 → Lock 2 → Final Investigation → Final Accusation.
5. After Final Accusation closes, go to **Leaderboard & Results** and click **Release Results** so participants see their score/rank, then **Release Leaderboard** for the full ranked list.
6. **Participants** tab lets you search anyone and export the full CSV at any time.

---

## 7. Customization notes

- **Stage types** available in the builder: `crime_scene`, `investigation`, `lock`, `plot_twist`, `final_investigation`, `final_accusation`, `results`, `generic`. Each renders a purpose-built participant UI (see `src/app/dashboard/page.tsx` → `StageRenderer`).
- **Scoring**: every question and evidence item has its own point value. Final score = sum of all correct-answer points + final accusation points. Recalculated automatically on every submission (`src/lib/scoring.ts`).
- **Time bonus**: an `time_bonus_enabled` flag exists on the event row for you to extend if you want bonus points for speed — the scaffolding (registration time, submission timestamps) is already stored to support this.
- **Reordering evidence**: use the ↑ / ↓ buttons in the builder.
- **Answer changes**: toggle "Allow answer changes before round closes" per stage — when off, a second submission is rejected server-side (no point-farming by resubmitting).

---

## 8. Fictional content only

All crime-scene material (emails, chat logs, transaction records, device fingerprints) shipped in `supabase/seed.sql` is entirely fictional and for game purposes only. When you write your own case content, keep it fictional/simulated — this is a game, not a real security exercise.
