"use client";

import { useEffect, useState } from "react";

export default function LeaderboardAdminPage() {
  const [state, setState] = useState<any>(null);
  const [rows, setRows] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);

  async function load() {
    const [stateRes, partRes] = await Promise.all([fetch("/api/admin/state"), fetch("/api/admin/participants")]);
    setState(await stateRes.json());
    const partData = await partRes.json();
    const sorted = [...(partData.participants ?? [])].sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      const at = a.completed_at ? new Date(a.completed_at).getTime() : Infinity;
      const bt = b.completed_at ? new Date(b.completed_at).getTime() : Infinity;
      return at - bt;
    });
    setRows(sorted);
  }

  useEffect(() => {
    load();
  }, []);

  async function toggle(route: string, release: boolean) {
    setBusy(true);
    await fetch(route, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ release })
    });
    await load();
    setBusy(false);
  }

  if (!state) return <div className="text-inkdim animate-pulse">Loading…</div>;

  const resultsReleased = state.eventState?.results_released;
  const leaderboardReleased = state.eventState?.leaderboard_released;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-black text-ink">LEADERBOARD & RESULTS</h1>
        <p className="text-inkdim text-sm">Participants only see their score/rank and the leaderboard after you release them here.</p>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="panel p-5 flex items-center justify-between gap-4">
          <div>
            <div className="font-bold text-ink">Individual Results</div>
            <div className="text-xs text-inkdim">{resultsReleased ? "Released — participants can see their score" : "Locked"}</div>
          </div>
          <button
            className={resultsReleased ? "btn-ghost" : "btn-primary"}
            disabled={busy}
            onClick={() => toggle("/api/admin/release-results", !resultsReleased)}
          >
            {resultsReleased ? "Lock Results" : "Release Results"}
          </button>
        </div>

        <div className="panel p-5 flex items-center justify-between gap-4">
          <div>
            <div className="font-bold text-ink">Overall Leaderboard</div>
            <div className="text-xs text-inkdim">{leaderboardReleased ? "Released — all participants can view rankings" : "Locked"}</div>
          </div>
          <button
            className={leaderboardReleased ? "btn-ghost" : "btn-primary"}
            disabled={busy}
            onClick={() => toggle("/api/admin/release-leaderboard", !leaderboardReleased)}
          >
            {leaderboardReleased ? "Lock Leaderboard" : "Release Leaderboard"}
          </button>
        </div>
      </div>

      <div className="panel overflow-x-auto">
        <table className="w-full text-sm min-w-[640px]">
          <thead>
            <tr className="text-left text-inkdim border-b border-border">
              <th className="p-3">Rank</th>
              <th className="p-3">Student Name</th>
              <th className="p-3">Registration No</th>
              <th className="p-3">Unique ID</th>
              <th className="p-3">Score</th>
              <th className="p-3">Completed</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p, i) => (
              <tr key={p.id} className="border-b border-border/50">
                <td className="p-3 text-neon font-bold">#{i + 1}</td>
                <td className="p-3 text-ink">{p.name}</td>
                <td className="p-3 text-inkdim">{p.registration_number}</td>
                <td className="p-3 text-neon2">{p.unique_id}</td>
                <td className="p-3 font-bold text-ink">{p.score}</td>
                <td className="p-3 text-inkdim">{p.completed_at ? new Date(p.completed_at).toLocaleTimeString() : "—"}</td>
                <td className="p-3 text-inkdim">{p.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
