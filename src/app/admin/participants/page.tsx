"use client";

import { useEffect, useState } from "react";

export default function ParticipantsPage() {
  const [participants, setParticipants] = useState<any[]>([]);
  const [stats, setStats] = useState<any>({ total: 0, active: 0, completed: 0 });
  const [q, setQ] = useState("");

  async function load(search = "") {
    const res = await fetch(`/api/admin/participants${search ? `?q=${encodeURIComponent(search)}` : ""}`);
    const data = await res.json();
    setParticipants(data.participants ?? []);
    setStats(data.stats ?? {});
  }

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    const t = setTimeout(() => load(q), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-black text-ink">PARTICIPANTS</h1>
          <p className="text-inkdim text-sm">
            {stats.total} registered · {stats.active} active · {stats.completed} completed
          </p>
        </div>
        <a href="/api/admin/participants/export" className="btn-secondary">
          ⬇ Export CSV
        </a>
      </div>

      <input
        className="input-field max-w-sm"
        placeholder="Search by name, reg no, or unique ID…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />

      <div className="panel overflow-x-auto">
        <table className="w-full text-sm min-w-[720px]">
          <thead>
            <tr className="text-left text-inkdim border-b border-border">
              <th className="p-3">S.No</th>
              <th className="p-3">Student Name</th>
              <th className="p-3">Registration No</th>
              <th className="p-3">Unique ID</th>
              <th className="p-3">Status</th>
              <th className="p-3">Current Stage</th>
              <th className="p-3">Score</th>
            </tr>
          </thead>
          <tbody>
            {participants.map((p, i) => (
              <tr key={p.id} className="border-b border-border/50 hover:bg-black/20">
                <td className="p-3 text-inkdim">{i + 1}</td>
                <td className="p-3 text-ink font-medium">{p.name}</td>
                <td className="p-3 text-inkdim">{p.registration_number}</td>
                <td className="p-3 text-neon font-bold">{p.unique_id}</td>
                <td className="p-3">
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full border ${
                      p.status === "completed"
                        ? "border-neon2/40 text-neon2"
                        : p.status === "disqualified"
                        ? "border-alert/40 text-alert"
                        : "border-neon/40 text-neon"
                    }`}
                  >
                    {p.status}
                  </span>
                </td>
                <td className="p-3 text-inkdim">{p.current_stage_key}</td>
                <td className="p-3 font-bold text-ink">{p.score}</td>
              </tr>
            ))}
            {participants.length === 0 && (
              <tr>
                <td colSpan={7} className="p-6 text-center text-inkdim">
                  No participants found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
