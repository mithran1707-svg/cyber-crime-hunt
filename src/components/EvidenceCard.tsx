"use client";

import { useState } from "react";
import type { Evidence } from "@/lib/types";

const TYPE_ICON: Record<string, string> = {
  text: "📄",
  image: "🖼️",
  pdf: "📑",
  audio: "🎧",
  video: "🎬"
};

export default function EvidenceCard({ evidence, index }: { evidence: Evidence; index: number }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="case-card">
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between gap-3 text-left"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-xl shrink-0">{TYPE_ICON[evidence.evidence_type] ?? "📄"}</span>
          <div className="min-w-0">
            <div className="label-tag text-inkdim">Evidence {String(index + 1).padStart(2, "0")}</div>
            <div className="font-bold text-ink truncate">{evidence.title}</div>
          </div>
        </div>
        <span className={`text-neon transition-transform shrink-0 ${open ? "rotate-90" : ""}`}>›</span>
      </button>

      {open && (
        <div className="mt-4 pt-4 border-t border-border space-y-3">
          {evidence.description && <p className="text-sm text-inkdim">{evidence.description}</p>}

          {evidence.evidence_type === "text" && evidence.content_text && (
            <pre className="whitespace-pre-wrap text-sm text-neon bg-black/50 border border-border rounded-md p-3 overflow-x-auto">
              {evidence.content_text}
            </pre>
          )}

          {evidence.evidence_type === "image" && evidence.content_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={evidence.content_url} alt={evidence.title} className="rounded-md border border-border w-full" />
          )}

          {evidence.evidence_type === "pdf" && evidence.content_url && (
            <a href={evidence.content_url} target="_blank" rel="noreferrer" className="btn-ghost inline-flex">
              Open PDF ↗
            </a>
          )}

          {evidence.evidence_type === "audio" && evidence.content_url && (
            <audio controls src={evidence.content_url} className="w-full" />
          )}

          {evidence.evidence_type === "video" && evidence.content_url && (
            <video controls src={evidence.content_url} className="w-full rounded-md border border-border" />
          )}

          {evidence.clue && (
            <div className="text-xs text-warn border border-warn/30 bg-warn/5 rounded-md p-2">
              💡 Clue: {evidence.clue}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
