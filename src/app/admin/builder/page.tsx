"use client";

import { useEffect, useState } from "react";

const STAGE_TYPES = [
  "registration",
  "crime_scene",
  "investigation",
  "lock",
  "plot_twist",
  "final_investigation",
  "final_accusation",
  "results",
  "leaderboard",
  "generic"
];

export default function EventBuilderPage() {
  const [event, setEvent] = useState<any>(null);
  const [stages, setStages] = useState<any[]>([]);
  const [evidence, setEvidence] = useState<any[]>([]);
  const [questions, setQuestions] = useState<any[]>([]);
  const [selectedStageId, setSelectedStageId] = useState<string | null>(null);
  const [savingEvent, setSavingEvent] = useState(false);
  const [tab, setTab] = useState<"event" | "stages">("stages");
  const [loadError, setLoadError] = useState<string | null>(null);

  async function loadAll() {
    setLoadError(null);
    const [evRes, stRes] = await Promise.all([fetch("/api/admin/event"), fetch("/api/admin/stages")]);
    if (!evRes.ok || !stRes.ok) {
      const failed = !evRes.ok ? evRes : stRes;
      const body = await failed.json().catch(() => ({}));
      setLoadError(`Failed to load event data (${failed.status}): ${body.error ?? "unknown error"}. Try refreshing — if it persists, check Vercel logs.`);
      return;
    }
    const evData = await evRes.json();
    const stData = await stRes.json();
    setEvent(evData.event);
    setStages(stData.stages ?? []);
    setEvidence(stData.evidence ?? []);
    setQuestions(stData.questions ?? []);
    if (!selectedStageId && stData.stages?.length) setSelectedStageId(stData.stages[0].id);
  }

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function saveEvent() {
    setSavingEvent(true);
    await fetch("/api/admin/event", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(event)
    });
    setSavingEvent(false);
  }

  const selectedStage = stages.find((s) => s.id === selectedStageId) ?? null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-black text-ink">EVENT BUILDER</h1>
        <p className="text-inkdim text-sm">Prepare the entire event before participants arrive. Nothing here is visible to participants until you release it from Event Control.</p>
      </div>

      <div className="flex gap-2">
        <button onClick={() => setTab("event")} className={tab === "event" ? "btn-primary text-xs py-2 px-4" : "btn-ghost text-xs py-2 px-4"}>
          Event Details
        </button>
        <button onClick={() => setTab("stages")} className={tab === "stages" ? "btn-primary text-xs py-2 px-4" : "btn-ghost text-xs py-2 px-4"}>
          Stages, Evidence & Questions
        </button>
      </div>

      {loadError && (
        <div className="panel border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-300">
          {loadError}
        </div>
      )}

      {tab === "event" && event && (
        <div className="panel p-6 space-y-4 max-w-2xl">
          <div>
            <label className="label-tag block mb-2">Event Title</label>
            <input className="input-field" value={event.title} onChange={(e) => setEvent({ ...event, title: e.target.value })} />
          </div>
          <div>
            <label className="label-tag block mb-2">Event Description</label>
            <textarea className="input-field min-h-[80px]" value={event.description} onChange={(e) => setEvent({ ...event, description: e.target.value })} />
          </div>
          <div>
            <label className="label-tag block mb-2">Case Story (overview)</label>
            <textarea className="input-field min-h-[120px]" value={event.case_story} onChange={(e) => setEvent({ ...event, case_story: e.target.value })} />
          </div>
          <div className="flex items-center gap-3">
            <input type="checkbox" checked={event.registration_open} onChange={(e) => setEvent({ ...event, registration_open: e.target.checked })} className="accent-[#00ffb2]" />
            <span className="text-sm">Registration open</span>
          </div>
          <div className="flex items-center gap-3">
            <input type="checkbox" checked={event.time_bonus_enabled} onChange={(e) => setEvent({ ...event, time_bonus_enabled: e.target.checked })} className="accent-[#00ffb2]" />
            <span className="text-sm">Enable time bonus scoring</span>
          </div>
          <button className="btn-primary" onClick={saveEvent} disabled={savingEvent}>
            {savingEvent ? "Saving…" : "Save Event Details"}
          </button>
        </div>
      )}

      {tab === "stages" && (
        <div className="grid md:grid-cols-[240px_1fr] gap-6">
          <div className="space-y-2">
            {stages.map((s) => (
              <button
                key={s.id}
                onClick={() => setSelectedStageId(s.id)}
                className={`w-full text-left px-3 py-2 rounded-md border text-sm ${
                  selectedStageId === s.id ? "border-neon text-neon bg-neon/10" : "border-border text-inkdim hover:text-ink"
                }`}
              >
                <div className="text-xs opacity-70">#{s.order_index} · {s.type}</div>
                {s.title}
                {s.is_released && <span className="ml-2 text-[10px] text-neon">● live</span>}
              </button>
            ))}
            <AddStageButton onAdded={loadAll} />
          </div>

          <div>
            {selectedStage && (
              <StageEditor
                stage={selectedStage}
                evidence={evidence.filter((e) => e.stage_id === selectedStage.id)}
                questions={questions.filter((q) => q.stage_id === selectedStage.id)}
                onChange={loadAll}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function AddStageButton({ onAdded }: { onAdded: () => void }) {
  const [busy, setBusy] = useState(false);
  async function handleAdd() {
    setBusy(true);
    const key = `custom_${Date.now()}`;
    const res = await fetch("/api/admin/stages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key, title: "New Stage", type: "generic" })
    });
    setBusy(false);
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      alert(`Could not add stage: ${body.error ?? res.status}`);
      return;
    }
    onAdded();
  }
  return (
    <button onClick={handleAdd} disabled={busy} className="w-full btn-ghost text-xs py-2">
      + Add Custom Stage
    </button>
  );
}

function StageEditor({ stage, evidence, questions, onChange }: { stage: any; evidence: any[]; questions: any[]; onChange: () => void }) {
  const [local, setLocal] = useState(stage);
  const [saving, setSaving] = useState(false);

  useEffect(() => setLocal(stage), [stage]);

  async function save() {
    setSaving(true);
    await fetch(`/api/admin/stages/${stage.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: local.title,
        description: local.description,
        type: local.type,
        content: local.content,
        points: local.points,
        time_limit_seconds: local.time_limit_seconds,
        allow_answer_change: local.allow_answer_change
      })
    });
    setSaving(false);
    onChange();
  }

  async function remove() {
    if (!confirm(`Delete stage "${local.title}"? This also deletes its evidence and questions.`)) return;
    await fetch(`/api/admin/stages/${stage.id}`, { method: "DELETE" });
    onChange();
  }

  const showEvidence = ["crime_scene", "investigation", "plot_twist", "final_investigation"].includes(local.type);
  const showQuestions = local.type === "lock";
  const showAccusationConfig = local.type === "final_accusation";
  const showStory = ["crime_scene", "investigation", "plot_twist", "final_investigation"].includes(local.type);

  return (
    <div className="space-y-6">
      <div className="panel p-6 space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="label-tag block mb-2">Stage Title</label>
            <input className="input-field" value={local.title} onChange={(e) => setLocal({ ...local, title: e.target.value })} />
          </div>
          <div>
            <label className="label-tag block mb-2">Stage Type</label>
            <select className="input-field" value={local.type} onChange={(e) => setLocal({ ...local, type: e.target.value })}>
              {STAGE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="label-tag block mb-2">Description (shown to participants)</label>
          <textarea className="input-field" value={local.description} onChange={(e) => setLocal({ ...local, description: e.target.value })} />
        </div>

        {showStory && (
          <div>
            <label className="label-tag block mb-2">Story / Content Text</label>
            <textarea
              className="input-field min-h-[140px]"
              value={local.content?.story ?? ""}
              onChange={(e) => setLocal({ ...local, content: { ...local.content, story: e.target.value } })}
              placeholder="This is what participants will read for this stage."
            />
          </div>
        )}

        {showAccusationConfig && <FinalAccusationConfig local={local} setLocal={setLocal} />}

        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="label-tag block mb-2">Time Limit (seconds, optional)</label>
            <input
              type="number"
              className="input-field"
              value={local.time_limit_seconds ?? ""}
              onChange={(e) => setLocal({ ...local, time_limit_seconds: e.target.value ? Number(e.target.value) : null })}
            />
          </div>
          <div className="flex items-end gap-2">
            <input
              type="checkbox"
              checked={local.allow_answer_change}
              onChange={(e) => setLocal({ ...local, allow_answer_change: e.target.checked })}
              className="accent-[#00ffb2]"
            />
            <span className="text-sm">Allow answer changes before round closes</span>
          </div>
        </div>

        <div className="flex gap-3">
          <button className="btn-primary" onClick={save} disabled={saving}>
            {saving ? "Saving…" : "Save Stage"}
          </button>
          <button className="btn-danger" onClick={remove}>
            Delete Stage
          </button>
        </div>
      </div>

      {showEvidence && <EvidenceManager stageId={stage.id} evidence={evidence} onChange={onChange} />}
      {showQuestions && <QuestionsManager stageId={stage.id} questions={questions} onChange={onChange} />}
    </div>
  );
}

function FinalAccusationConfig({ local, setLocal }: { local: any; setLocal: (v: any) => void }) {
  const correct = local.content?.correct ?? { culprit: "", method: "", motive: "", evidence_ref: "" };
  const points = local.content?.points ?? { culprit: 25, method: 25, motive: 25, evidence_ref: 25 };

  function updateCorrect(field: string, value: string) {
    setLocal({ ...local, content: { ...local.content, correct: { ...correct, [field]: value } } });
  }
  function updatePoints(field: string, value: number) {
    setLocal({ ...local, content: { ...local.content, points: { ...points, [field]: value } } });
  }

  return (
    <div className="border border-warn/30 bg-warn/5 rounded-md p-4 space-y-3">
      <div className="label-tag text-warn">Correct Final Accusation (not shown to participants)</div>
      {(["culprit", "method", "motive", "evidence_ref"] as const).map((field) => (
        <div key={field} className="grid grid-cols-[1fr_100px] gap-2 items-center">
          <input
            className="input-field"
            placeholder={`Correct ${field.replace("_", " ")}`}
            value={correct[field] ?? ""}
            onChange={(e) => updateCorrect(field, e.target.value)}
          />
          <input
            type="number"
            className="input-field"
            value={points[field] ?? 0}
            onChange={(e) => updatePoints(field, Number(e.target.value))}
          />
        </div>
      ))}
      <p className="text-xs text-inkdim">Matching is case-insensitive exact text match. Points shown per field.</p>
    </div>
  );
}

function EvidenceManager({ stageId, evidence, onChange }: { stageId: string; evidence: any[]; onChange: () => void }) {
  const [form, setForm] = useState({ title: "", description: "", evidence_type: "text", content_text: "", content_url: "", clue: "", points: 10 });
  const [adding, setAdding] = useState(false);

  async function addEvidence() {
    setAdding(true);
    await fetch("/api/admin/evidence", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stage_id: stageId, ...form })
    });
    setForm({ title: "", description: "", evidence_type: "text", content_text: "", content_url: "", clue: "", points: 10 });
    setAdding(false);
    onChange();
  }

  async function removeEvidence(id: string) {
    await fetch(`/api/admin/evidence/${id}`, { method: "DELETE" });
    onChange();
  }

  async function toggleVisible(id: string, is_visible: boolean) {
    await fetch(`/api/admin/evidence/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_visible: !is_visible })
    });
    onChange();
  }

  async function move(id: string, dir: -1 | 1) {
    const idx = evidence.findIndex((e) => e.id === id);
    const target = evidence[idx + dir];
    if (!target) return;
    await Promise.all([
      fetch(`/api/admin/evidence/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order_index: target.order_index })
      }),
      fetch(`/api/admin/evidence/${target.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order_index: evidence[idx].order_index })
      })
    ]);
    onChange();
  }

  return (
    <div className="panel p-6 space-y-4">
      <div className="label-tag text-inkdim">Evidence Items ({evidence.length})</div>

      <div className="space-y-2">
        {evidence.map((ev, i) => (
          <div key={ev.id} className="border border-border rounded-md p-3 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs text-inkdim">
                {ev.evidence_type} · {ev.points} pts · {ev.is_visible ? "visible" : "hidden"}
              </div>
              <div className="font-bold text-ink truncate">{ev.title}</div>
              {ev.content_text && <div className="text-xs text-inkdim line-clamp-2 mt-1">{ev.content_text}</div>}
            </div>
            <div className="flex flex-col gap-1 shrink-0">
              <div className="flex gap-1">
                <button className="btn-ghost text-xs px-2 py-1" onClick={() => move(ev.id, -1)} disabled={i === 0}>
                  ↑
                </button>
                <button className="btn-ghost text-xs px-2 py-1" onClick={() => move(ev.id, 1)} disabled={i === evidence.length - 1}>
                  ↓
                </button>
              </div>
              <button className="btn-ghost text-xs px-2 py-1" onClick={() => toggleVisible(ev.id, ev.is_visible)}>
                {ev.is_visible ? "Hide" : "Show"}
              </button>
              <button className="btn-danger text-xs px-2 py-1" onClick={() => removeEvidence(ev.id)}>
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="border border-dashed border-border rounded-md p-4 space-y-3">
        <div className="text-xs text-inkdim uppercase tracking-wide">Add Evidence</div>
        <div className="grid sm:grid-cols-2 gap-3">
          <input className="input-field" placeholder="Evidence title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <select className="input-field" value={form.evidence_type} onChange={(e) => setForm({ ...form, evidence_type: e.target.value })}>
            {["text", "image", "pdf", "audio", "video"].map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <input className="input-field" placeholder="Short description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        {form.evidence_type === "text" ? (
          <textarea className="input-field min-h-[80px]" placeholder="Text content (email, chat log, transcript…)" value={form.content_text} onChange={(e) => setForm({ ...form, content_text: e.target.value })} />
        ) : (
          <input className="input-field" placeholder="Content URL (image/pdf/audio/video link)" value={form.content_url} onChange={(e) => setForm({ ...form, content_url: e.target.value })} />
        )}
        <div className="grid sm:grid-cols-2 gap-3">
          <input className="input-field" placeholder="Optional clue" value={form.clue} onChange={(e) => setForm({ ...form, clue: e.target.value })} />
          <input type="number" className="input-field" placeholder="Points" value={form.points} onChange={(e) => setForm({ ...form, points: Number(e.target.value) })} />
        </div>
        <button className="btn-secondary" onClick={addEvidence} disabled={adding || !form.title}>
          {adding ? "Adding…" : "+ Add Evidence"}
        </button>
      </div>
    </div>
  );
}

const EMPTY_QUESTION = {
  q_type: "single_choice",
  prompt: "",
  options: [
    { id: "a", label: "" },
    { id: "b", label: "" }
  ],
  correct_answer: [] as string[],
  points: 10
};

function QuestionsManager({ stageId, questions, onChange }: { stageId: string; questions: any[]; onChange: () => void }) {
  const [form, setForm] = useState<any>(EMPTY_QUESTION);
  const [adding, setAdding] = useState(false);

  function updateOption(idx: number, label: string) {
    const opts = [...form.options];
    opts[idx] = { ...opts[idx], label };
    setForm({ ...form, options: opts });
  }
  function addOption() {
    const nextId = String.fromCharCode(97 + form.options.length);
    setForm({ ...form, options: [...form.options, { id: nextId, label: "" }] });
  }

  async function addQuestion() {
    setAdding(true);
    const payload = { ...form, stage_id: stageId };
    if (form.q_type === "true_false") {
      payload.options = [
        { id: "true", label: "True" },
        { id: "false", label: "False" }
      ];
    }
    if (form.q_type === "text") {
      payload.options = [];
    }
    await fetch("/api/admin/questions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    setForm(EMPTY_QUESTION);
    setAdding(false);
    onChange();
  }

  async function removeQuestion(id: string) {
    await fetch(`/api/admin/questions/${id}`, { method: "DELETE" });
    onChange();
  }

  return (
    <div className="panel p-6 space-y-4">
      <div className="label-tag text-inkdim">Questions ({questions.length})</div>

      <div className="space-y-2">
        {questions.map((q) => (
          <div key={q.id} className="border border-border rounded-md p-3 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs text-inkdim">
                {q.q_type} · {q.points} pts
              </div>
              <div className="font-bold text-ink">{q.prompt}</div>
              <div className="text-xs text-warn mt-1">Correct: {JSON.stringify(q.correct_answer)}</div>
            </div>
            <button className="btn-danger text-xs px-2 py-1 shrink-0" onClick={() => removeQuestion(q.id)}>
              Delete
            </button>
          </div>
        ))}
      </div>

      <div className="border border-dashed border-border rounded-md p-4 space-y-3">
        <div className="text-xs text-inkdim uppercase tracking-wide">Add Question</div>
        <div className="grid sm:grid-cols-2 gap-3">
          <select className="input-field" value={form.q_type} onChange={(e) => setForm({ ...form, q_type: e.target.value, correct_answer: [] })}>
            {["single_choice", "multi_choice", "true_false", "text", "dropdown", "evidence_select"].map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <input type="number" className="input-field" placeholder="Points" value={form.points} onChange={(e) => setForm({ ...form, points: Number(e.target.value) })} />
        </div>
        <input className="input-field" placeholder="Question prompt" value={form.prompt} onChange={(e) => setForm({ ...form, prompt: e.target.value })} />

        {["single_choice", "multi_choice", "dropdown"].includes(form.q_type) && (
          <div className="space-y-2">
            <div className="text-xs text-inkdim">Options</div>
            {form.options.map((opt: any, i: number) => (
              <div key={opt.id} className="flex items-center gap-2">
                <span className="text-xs text-inkdim w-5">{opt.id}</span>
                <input className="input-field" value={opt.label} onChange={(e) => updateOption(i, e.target.value)} />
                <label className="flex items-center gap-1 text-xs text-neon shrink-0">
                  <input
                    type={form.q_type === "multi_choice" ? "checkbox" : "radio"}
                    checked={form.correct_answer.includes(opt.id)}
                    onChange={() => {
                      if (form.q_type === "multi_choice") {
                        setForm({
                          ...form,
                          correct_answer: form.correct_answer.includes(opt.id)
                            ? form.correct_answer.filter((x: string) => x !== opt.id)
                            : [...form.correct_answer, opt.id]
                        });
                      } else {
                        setForm({ ...form, correct_answer: [opt.id] });
                      }
                    }}
                  />
                  correct
                </label>
              </div>
            ))}
            <button className="btn-ghost text-xs py-1 px-3" onClick={addOption}>
              + Add Option
            </button>
          </div>
        )}

        {form.q_type === "true_false" && (
          <div className="flex gap-4 text-sm">
            {["true", "false"].map((v) => (
              <label key={v} className="flex items-center gap-2">
                <input type="radio" checked={form.correct_answer[0] === v} onChange={() => setForm({ ...form, correct_answer: [v] })} />
                {v}
              </label>
            ))}
          </div>
        )}

        {form.q_type === "text" && (
          <input
            className="input-field"
            placeholder="Accepted answer(s), comma-separated"
            value={form.correct_answer.join(", ")}
            onChange={(e) => setForm({ ...form, correct_answer: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })}
          />
        )}

        <button className="btn-secondary" onClick={addQuestion} disabled={adding || !form.prompt}>
          {adding ? "Adding…" : "+ Add Question"}
        </button>
      </div>
    </div>
  );
}
