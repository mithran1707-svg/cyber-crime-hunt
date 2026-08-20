"use client";

export default function WaitingForOrganizer({ message, subtext }: { message: string; subtext?: string }) {
  return (
    <div className="panel p-8 md:p-12 text-center">
      <div className="flex items-center justify-center gap-2 mb-4">
        <span className="status-dot bg-warn animate-blink" />
        <span className="label-tag text-warn">Standby</span>
      </div>
      <h2 className="font-display text-lg md:text-2xl text-ink mb-2 tracking-wide">{message}</h2>
      {subtext && <p className="text-inkdim text-sm max-w-md mx-auto">{subtext}</p>}
      <div className="mt-6 flex justify-center gap-1">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="w-1.5 h-1.5 rounded-full bg-neon2 animate-blink"
            style={{ animationDelay: `${i * 0.2}s` }}
          />
        ))}
      </div>
    </div>
  );
}
