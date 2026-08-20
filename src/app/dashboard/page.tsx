"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import EvidenceCard from "@/components/EvidenceCard";
import QuestionBlock from "@/components/QuestionBlock";
import WaitingForOrganizer from "@/components/WaitingForOrganizer";
import StageTimeline from "@/components/StageTimeline";

const POLL_MS = 4000;

export default function Dashboard() {
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [proceedError, setProceedError] = useState<string | null>(null);
  const [proceeding, setProceeding] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/participant/me", { cache: "no-store" });
      if (res.status === 401) {
        router.replace("/");
        return;
      }
      const json = await res.json();
      setData(json);
      setError(null);
    } catch {
      setError("Connection lost — retrying…");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    load();
    const id = setInterval(load, POLL_MS);
    return () => clearInterval(id);
  }, [load]);

  async function handleProceed() {
    setProceeding(true);
    setProceedError(null);
    try {
      const res = await fetch("/api/participant/proceed", { method: "POST" });
      const json = await res.json();
      if (!res.ok) {
        setProceedError(json.error ?? "Cannot proceed yet.");
      }
      await load();
    } catch {
      setProceedError("Network error. Please try again.");
    } finally {
      setProceeding(false);
    }
  }

  if (loading && !data) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <div className="text-neon font-mono animate-pulse">Loading case file…</div>
      </main>
    );
  }

  if (!data) return null;

  const { participant, event, timeline, unlocked, currentStage, nextStageReleased, nextStageTitle } = data;

  return (
    <main className="min-h-screen pb-16">
      {/* Header */}
      <header className="border-b border-border bg-panel/60 backdrop-blur sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div>
            <div className="font-display font-black text-sm sm:text-base tracking-widest text-ink">
              CYBER<span className="text-neon">CRIME</span> HUNT
            </div>
            <div className="text-xs text-inkdim">{event?.title ?? ""}</div>
          </div>
          <div className="text-right">
            <div className="font-display text-neon font-bold text-sm sm:text-base">{participant.uniqueId}</div>
            <div className="text-xs text-inkdim">
              {participant.name} · <span className="text-neon2">{participant.score} pts</span>
            </div>
          </div>
        </div>
      </header>

      {error && <div className="bg-alert/10 text-alert text-center text-xs py-1">{error}</div>}

      <div className="max-w-5xl mx-auto px-4 py-6 grid md:grid-cols-[220px_1fr] gap-6">
        <aside className="md:sticky md:top-20 md:self-start">
          <StageTimeline items={timeline} />
        </aside>

        <section className="space-y-5 min-w-0">
          {!unlocked && (
            <WaitingForOrganizer
              message="Waiting for Organizer…"
              subtext={`The next stage will unlock automatically here once the organizer releases "${timeline.find((t: any) => t.state === "current")?.title ?? ""}".`}
            />
          )}

          {unlocked && currentStage && <StageRenderer currentStage={currentStage} onAnswered={load} />}

          {unlocked && currentStage && currentStage.type !== "results" && (
            <div className="panel p-5">
              {proceedError && (
                <div className="text-warn text-sm border border-warn/30 bg-warn/5 rounded-md p-3 mb-4">{proceedError}</div>
              )}
              {!nextStageReleased ? (
                <div className="text-center">
                  <p className="text-inkdim text-sm mb-3">
                    <span className="text-warn font-bold">{nextStageTitle ?? "The next stage"}</span> has not been unlocked by the organizer yet.
                  </p>
                  <button className="btn-ghost cursor-not-allowed opacity-60 w-full sm:w-auto" disabled>
                    Waiting to Proceed
                  </button>
                </div>
              ) : (
                <button onClick={handleProceed} disabled={proceeding} className="btn-primary w-full">
                  {proceeding ? "Proceeding…" : `Proceed to ${nextStageTitle} →`}
                </button>
              )}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

function StageRenderer({ currentStage, onAnswered }: { currentStage: any; onAnswered: () => void }) {
  switch (currentStage.type) {
    case "crime_scene":
    case "investigation":
    case "final_investigation":
      return (
        <div className="space-y-5">
          <div className="panel-glow p-6">
            <div className="label-tag text-alert mb-2">{currentStage.type === "crime_scene" ? "Case Briefing" : "Investigation"}</div>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-ink mb-3">{currentStage.title}</h1>
            {currentStage.content?.story && (
              <p className="text-ink/90 leading-relaxed whitespace-pre-line text-sm sm:text-base">{currentStage.content.story}</p>
            )}
          </div>
          {currentStage.evidence?.length > 0 && (
            <div>
              <div className="label-tag text-inkdim mb-3">Evidence Locker ({currentStage.evidence.length})</div>
              <div className="space-y-3">
                {currentStage.evidence.map((ev: any, i: number) => (
                  <EvidenceCard key={ev.id} evidence={ev} index={i} />
                ))}
              </div>
            </div>
          )}
        </div>
      );

    case "lock":
      return (
        <div className="space-y-5">
          <div className="panel p-5">
            <div className="label-tag text-warn mb-2">Lock Round</div>
            <h1 className="font-display text-xl font-bold text-ink mb-2">{currentStage.title}</h1>
            <p className="text-inkdim text-sm">{currentStage.content?.instructions ?? currentStage.description}</p>
          </div>
          <div className="space-y-4">
            {currentStage.questions?.map((q: any, i: number) => (
              <QuestionBlock
                key={q.id}
                question={q}
                index={i}
                existingResponse={currentStage.myAnswers?.[q.id]}
                allowChange={currentStage.allowAnswerChange}
                onSubmitted={onAnswered}
              />
            ))}
          </div>
        </div>
      );

    case "plot_twist":
      return (
        <div className="panel p-6 border-alert/40 shadow-alert relative overflow-hidden">
          <div className="absolute inset-0 bg-[repeating-linear-gradient(0deg,rgba(255,46,99,0.04)_0px,transparent_2px,transparent_4px)]" />
          <div className="relative">
            <div className="label-tag text-alert mb-2 animate-blink">⚠ Breaking Update</div>
            <h1 className="font-display text-2xl font-black text-ink mb-4">{currentStage.title}</h1>
            {currentStage.content?.story && (
              <p className="text-ink leading-relaxed whitespace-pre-line">{currentStage.content.story}</p>
            )}
          </div>
          {currentStage.evidence?.length > 0 && (
            <div className="relative mt-6 space-y-3">
              {currentStage.evidence.map((ev: any, i: number) => (
                <EvidenceCard key={ev.id} evidence={ev} index={i} />
              ))}
            </div>
          )}
        </div>
      );

    case "final_accusation":
      return <FinalAccusationForm currentStage={currentStage} onSubmitted={onAnswered} />;

    case "results":
      return <ResultsView currentStage={currentStage} />;

    default:
      return (
        <div className="panel p-6">
          <h1 className="font-display text-xl font-bold text-ink mb-2">{currentStage.title}</h1>
          <p className="text-inkdim whitespace-pre-line">{currentStage.description}</p>
        </div>
      );
  }
}

function FinalAccusationForm({ currentStage, onSubmitted }: { currentStage: any; onSubmitted: () => void }) {
  const existing = currentStage.myAccusation;
  const [culprit, setCulprit] = useState(existing?.culprit ?? "");
  const [method, setMethod] = useState(existing?.method ?? "");
  const [motive, setMotive] = useState(existing?.motive ?? "");
  const [evidenceRef, setEvidenceRef] = useState(existing?.evidence_ref ?? "");
  const [explanation, setExplanation] = useState(existing?.explanation ?? "");
  const [submitted, setSubmitted] = useState(!!existing);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const locked = submitted && !currentStage.allowAnswerChange;

  async function handleSubmit() {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/participant/accusation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ culprit, method, motive, evidenceRef, explanation })
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not submit.");
      setSubmitted(true);
      onSubmitted();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="panel-glow p-6 space-y-5">
      <div>
        <div className="label-tag text-alert mb-2">Final Accusation</div>
        <h1 className="font-display text-xl font-bold text-ink">{currentStage.title}</h1>
        <p className="text-inkdim text-sm mt-1">This is your final submission. Choose carefully.</p>
      </div>

      <fieldset disabled={locked} className="space-y-4">
        <Field label="1. Who is the culprit?" value={culprit} onChange={setCulprit} />
        <Field label="2. What was the attack method?" value={method} onChange={setMethod} />
        <Field label="3. What was the motive?" value={motive} onChange={setMotive} />
        <Field label="4. Which evidence proves your conclusion?" value={evidenceRef} onChange={setEvidenceRef} />
        <div>
          <label className="label-tag block mb-2">5. Optional explanation</label>
          <textarea className="input-field min-h-[100px]" value={explanation} onChange={(e) => setExplanation(e.target.value)} />
        </div>
      </fieldset>

      {error && <p className="text-alert text-sm">{error}</p>}

      {!locked ? (
        <button
          onClick={handleSubmit}
          disabled={submitting || !culprit || !method || !motive || !evidenceRef}
          className="btn-danger w-full"
        >
          {submitting ? "Submitting…" : submitted ? "Update Final Accusation" : "Submit Final Accusation"}
        </button>
      ) : (
        <div className="text-center text-neon text-sm border border-neon/30 bg-neon/5 rounded-md p-3">
          ✓ Final accusation locked in. Wait for the organizer to release results.
        </div>
      )}
    </div>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label className="label-tag block mb-2">{label}</label>
      <input className="input-field" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function ResultsView({ currentStage }: { currentStage: any }) {
  const [leaderboard, setLeaderboard] = useState<any>(null);

  useEffect(() => {
    if (!currentStage.resultsReleased) return;
    fetch("/api/leaderboard")
      .then((r) => r.json())
      .then(setLeaderboard)
      .catch(() => {});
  }, [currentStage.resultsReleased]);

  if (!currentStage.resultsReleased) {
    return <WaitingForOrganizer message="Investigation results are locked." subtext="The organizer will release your final score and rank shortly." />;
  }

  return (
    <div className="space-y-5">
      <div className="panel-glow p-6 text-center">
        <div className="label-tag text-neon mb-3">Case Closed</div>
        <h1 className="font-display text-2xl font-black text-ink mb-1">CYBER CRIME HUNT</h1>
        <div className="grid grid-cols-2 gap-4 mt-6 text-left">
          <Stat label="Final Score" value={String(currentStage.finalScore)} big />
          <Stat label="Rank" value={`#${currentStage.rank}`} big />
          <Stat label="Correct Answers" value={String(currentStage.correctAnswers)} />
          <Stat label="Registered" value={new Date(currentStage.registeredAt).toLocaleTimeString()} />
        </div>
      </div>

      <div className="panel p-6">
        <div className="label-tag text-inkdim mb-3">Overall Leaderboard</div>
        {!leaderboard ? (
          <p className="text-inkdim text-sm">Loading…</p>
        ) : !leaderboard.released ? (
          <p className="text-warn text-sm">Leaderboard has not been released by the organizer yet.</p>
        ) : (
          <div className="space-y-1">
            {leaderboard.rows.map((r: any) => (
              <div key={r.uniqueId} className="flex items-center justify-between text-sm py-2 border-b border-border last:border-0">
                <span className="text-inkdim w-8">#{r.rank}</span>
                <span className="flex-1 text-ink">{r.name} <span className="text-inkdim">({r.uniqueId})</span></span>
                <span className="text-neon font-bold">{r.score}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value, big }: { label: string; value: string; big?: boolean }) {
  return (
    <div className="border border-border rounded-md p-3 bg-black/30">
      <div className="text-xs text-inkdim uppercase tracking-wide">{label}</div>
      <div className={`font-display font-black text-neon ${big ? "text-2xl" : "text-lg"}`}>{value}</div>
    </div>
  );
}
