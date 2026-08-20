"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function AdminDashboard() {
  const [state, setState] = useState<any>(null);

  async function load() {
    const res = await fetch("/api/admin/state", { cache: "no-store" });
    if (res.ok) setState(await res.json());
  }

  useEffect(() => {
    load();
    const id = setInterval(load, 5000);
    return () => clearInterval(id);
  }, []);

  if (!state) return <div className="text-inkdim animate-pulse">Loading control data…</div>;

  const { stats, currentReleasedStage } = state;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-black text-ink">MISSION CONTROL</h1>
        <p className="text-inkdim text-sm">Live snapshot of the event. Auto-refreshes every 5s.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Total Registered" value={stats.total} color="text-neon2" />
        <StatCard label="Active Participants" value={stats.active} color="text-neon" />
        <StatCard label="Completed" value={stats.completed} color="text-warn" />
        <StatCard label="Online Now" value={stats.online} color="text-alert" />
      </div>

      <div className="panel-glow p-6">
        <div className="label-tag text-inkdim mb-1">Current Released Stage</div>
        <div className="font-display text-2xl font-black text-neon">
          {currentReleasedStage ? currentReleasedStage.title : "Registration"}
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <Link href="/admin/control" className="btn-primary justify-center">
          Go to Event Control →
        </Link>
        <Link href="/admin/builder" className="btn-secondary justify-center">
          Open Event Builder →
        </Link>
        <Link href="/admin/participants" className="btn-ghost justify-center">
          View Participants →
        </Link>
      </div>

      <div className="panel p-5">
        <div className="label-tag text-inkdim mb-3">Participants per Stage</div>
        <div className="space-y-2">
          {(state.stages ?? []).length === 0 && (
            <div className="text-inkdim text-sm">
              No stages found. Check that supabase/schema.sql has been run in your Supabase project
              and that SUPABASE_SERVICE_ROLE_KEY (not the anon key) is set in Vercel.
            </div>
          )}
          {(state.stages ?? []).map((s: any) => (
            <div key={s.key} className="flex items-center gap-3 text-sm">
              <span className={`status-dot ${s.is_released ? "bg-neon" : "bg-border"}`} />
              <span className="w-48 shrink-0 text-inkdim">{s.title}</span>
              <div className="flex-1 h-2 bg-black/40 rounded-full overflow-hidden border border-border">
                <div
                  className="h-full bg-neon"
                  style={{
                    width: `${stats.total ? ((state.perStageCounts[s.key] ?? 0) / stats.total) * 100 : 0}%`
                  }}
                />
              </div>
              <span className="w-8 text-right text-ink">{state.perStageCounts[s.key] ?? 0}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="panel p-4">
      <div className="text-xs text-inkdim uppercase tracking-wide">{label}</div>
      <div className={`font-display text-3xl font-black ${color}`}>{value}</div>
    </div>
  );
}
