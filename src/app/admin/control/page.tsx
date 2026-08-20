"use client";

import { useEffect, useState } from "react";

export default function EventControlPage() {
  const [state, setState] = useState<any>(null);
  const [confirming, setConfirming] = useState<{ key: string; title: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/admin/state", { cache: "no-store" });
    if (res.ok) setState(await res.json());
  }

  useEffect(() => {
    load();
    const id = setInterval(load, 5000);
    return () => clearInterval(id);
  }, []);

  if (!state) return <div className="text-inkdim animate-pulse">Loading…</div>;

  const stages: any[] = state.stages;
  const lastReleasedIndex = stages.reduce((acc, s, i) => (s.is_released ? i : acc), -1);

  async function doRelease(key: string) {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/release-stage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, release: true })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMsg(`Released: ${data.stage.title}`);
      await load();
    } catch (e: any) {
      setMsg(`Error: ${e.message}`);
    } finally {
      setBusy(false);
      setConfirming(null);
    }
  }

  async function doLock(key: string) {
    setBusy(true);
    try {
      await fetch("/api/admin/release-stage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, release: false })
      });
      await load();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-black text-ink">EVENT CONTROL</h1>
        <p className="text-inkdim text-sm">
          Registered <b className="text-ink">{state.stats.total}</b> · Active <b className="text-neon">{state.stats.active}</b> · Completed{" "}
          <b className="text-warn">{state.stats.completed}</b> · Online <b className="text-alert">{state.stats.online}</b>
        </p>
      </div>

      {msg && <div className="text-sm text-neon2 border border-neon2/30 bg-neon2/5 rounded-md p-3">{msg}</div>}

      <div className="grid gap-3">
        {stages.map((s, i) => {
          const isNext = i === lastReleasedIndex + 1;
          const isReleased = s.is_released;
          return (
            <div
              key={s.key}
              className={`panel p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                isNext ? "border-neon shadow-neon" : isReleased ? "border-neon2/30" : "opacity-70"
              }`}
            >
              <div className="flex items-center gap-3">
                <span
                  className={`status-dot ${isReleased ? "bg-neon animate-pulse" : "bg-border"}`}
                />
                <div>
                  <div className="text-xs text-inkdim">Stage {i} · {s.type}</div>
                  <div className="font-bold text-ink">{s.title}</div>
                </div>
              </div>
              <div className="flex gap-2">
                {isReleased ? (
                  <button onClick={() => doLock(s.key)} disabled={busy} className="btn-ghost text-xs py-2 px-3">
                    Lock / Unrelease
                  </button>
                ) : (
                  <button
                    onClick={() => setConfirming({ key: s.key, title: s.title })}
                    disabled={busy || !isNext}
                    className={isNext ? "btn-primary text-xs py-2 px-4" : "btn-ghost text-xs py-2 px-4 opacity-40 cursor-not-allowed"}
                  >
                    {`RELEASE ${s.title.toUpperCase()}`}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {confirming && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="panel-glow p-6 max-w-sm w-full text-center">
            <p className="text-ink mb-6">
              Are you sure you want to release <b className="text-neon">{confirming.title}</b> to all participants?
            </p>
            <div className="flex gap-3">
              <button className="btn-ghost flex-1" onClick={() => setConfirming(null)}>
                Cancel
              </button>
              <button className="btn-primary flex-1" onClick={() => doRelease(confirming.key)} disabled={busy}>
                Yes, Release
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
