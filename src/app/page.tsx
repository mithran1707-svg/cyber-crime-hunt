"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [regNo, setRegNo] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ uniqueId: string } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, registrationNumber: regNo })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Registration failed.");
      setResult({ uniqueId: data.uniqueId });
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  if (result) {
    return (
      <main className="min-h-screen flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md panel-glow p-6 sm:p-8 text-center">
          <div className="label-tag text-neon mb-2">Access Granted</div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink mb-6">Investigator Registered</h1>
          <div className="border border-neon/40 rounded-lg p-6 bg-black/40 mb-6">
            <div className="text-xs text-inkdim uppercase tracking-widest mb-1">Your Unique Investigator ID</div>
            <div className="font-display text-4xl sm:text-5xl font-black text-neon tracking-widest">{result.uniqueId}</div>
          </div>
          <p className="text-sm text-inkdim mb-6">Keep this ID — it identifies your case file for the entire event. Your progress is saved automatically.</p>
          <button className="btn-primary w-full" onClick={() => router.push("/dashboard")}>
            Enter Command Center →
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="label-tag text-neon2 mb-2 flicker">Drestien Week Presents</div>
          <h1 className="font-display text-3xl sm:text-4xl font-black text-ink tracking-tight">
            CYBER<span className="text-neon">CRIME</span> HUNT
          </h1>
          <p className="text-inkdim text-sm mt-3">A solo digital-forensics investigation. Register to receive your investigator ID.</p>
        </div>

        <form onSubmit={handleSubmit} className="panel p-6 sm:p-8 space-y-5">
          <div>
            <label className="label-tag block mb-2">Student Name</label>
            <input
              className="input-field"
              placeholder="e.g. Mithran"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              minLength={2}
            />
          </div>
          <div>
            <label className="label-tag block mb-2">Registration Number</label>
            <input
              className="input-field"
              placeholder="e.g. 212225220064"
              value={regNo}
              onChange={(e) => setRegNo(e.target.value)}
              required
              minLength={3}
            />
          </div>

          {error && (
            <div className="text-alert text-sm border border-alert/30 bg-alert/5 rounded-md p-3">{error}</div>
          )}

          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? "Registering…" : "Register & Get Investigator ID"}
          </button>
        </form>

        <p className="text-center text-inkdim text-xs mt-6">
          Already registered? Submitting again with the same registration number will log you back into your existing case file.
        </p>

        <div className="text-center mt-8">
          <a href="/admin/login" className="text-xs text-inkdim hover:text-neon2 transition-colors">
            Organizer / Admin Login →
          </a>
        </div>
      </div>
    </main>
  );
}
