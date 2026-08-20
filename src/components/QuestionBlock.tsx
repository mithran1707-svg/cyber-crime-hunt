"use client";

import { useState } from "react";
import type { QuestionPublic } from "@/lib/types";

export default function QuestionBlock({
  question,
  index,
  existingResponse,
  allowChange,
  onSubmitted
}: {
  question: QuestionPublic;
  index: number;
  existingResponse: any;
  allowChange: boolean;
  onSubmitted: () => void;
}) {
  const [value, setValue] = useState<any>(existingResponse?.response ?? (question.q_type === "multi_choice" || question.q_type === "evidence_select" ? [] : ""));
  const [submitted, setSubmitted] = useState(!!existingResponse);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const locked = submitted && !allowChange;

  async function handleSubmit() {
    if (locked) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/participant/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId: question.id, response: value })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to submit.");
      setSubmitted(true);
      onSubmitted();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSubmitting(false);
    }
  }

  function toggleMulti(id: string) {
    setValue((prev: string[]) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  return (
    <div className="case-card">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="label-tag text-inkdim">Question {index + 1} · {question.points} pts</div>
        {submitted && <span className="text-xs text-neon border border-neon/30 bg-neon/5 rounded-full px-2 py-0.5">✓ Answer submitted</span>}
      </div>
      <p className="text-ink font-medium mb-4">{question.prompt}</p>

      <fieldset disabled={locked || submitting} className="space-y-2">
        {(question.q_type === "single_choice" || question.q_type === "true_false") &&
          question.options.map((opt) => (
            <label
              key={opt.id}
              className={`flex items-center gap-3 rounded-md border px-4 py-3 cursor-pointer transition-colors ${
                value === opt.id ? "border-neon bg-neon/5" : "border-border hover:border-inkdim"
              }`}
            >
              <input type="radio" name={question.id} className="accent-[#00ffb2]" checked={value === opt.id} onChange={() => setValue(opt.id)} />
              <span>{opt.label}</span>
            </label>
          ))}

        {question.q_type === "multi_choice" &&
          question.options.map((opt) => (
            <label
              key={opt.id}
              className={`flex items-center gap-3 rounded-md border px-4 py-3 cursor-pointer transition-colors ${
                (value as string[]).includes(opt.id) ? "border-neon bg-neon/5" : "border-border hover:border-inkdim"
              }`}
            >
              <input type="checkbox" className="accent-[#00ffb2]" checked={(value as string[]).includes(opt.id)} onChange={() => toggleMulti(opt.id)} />
              <span>{opt.label}</span>
            </label>
          ))}

        {question.q_type === "dropdown" && (
          <select className="input-field" value={value} onChange={(e) => setValue(e.target.value)}>
            <option value="">Select an answer…</option>
            {question.options.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        )}

        {question.q_type === "text" && (
          <input
            className="input-field"
            placeholder="Type your answer…"
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
        )}
      </fieldset>

      {error && <p className="text-alert text-sm mt-2">{error}</p>}

      {!locked && (
        <button onClick={handleSubmit} disabled={submitting || (typeof value === "string" ? !value : value.length === 0)} className="btn-primary mt-4 w-full sm:w-auto">
          {submitting ? "Submitting…" : submitted ? "Update Answer" : "Submit Answer"}
        </button>
      )}
      {locked && <p className="text-xs text-inkdim mt-3">Answers are locked for this round.</p>}
    </div>
  );
}
