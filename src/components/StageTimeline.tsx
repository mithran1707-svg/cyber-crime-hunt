"use client";

export interface TimelineItem {
  key: string;
  title: string;
  state: "completed" | "current" | "locked";
}

export default function StageTimeline({ items }: { items: TimelineItem[] }) {
  return (
    <div className="flex md:flex-col gap-2 overflow-x-auto md:overflow-visible pb-2 md:pb-0">
      {items.map((item, i) => (
        <div key={item.key} className="flex md:flex-row items-center gap-2 shrink-0 md:shrink">
          <div
            className={`flex items-center gap-2 rounded-full md:rounded-md px-3 py-1.5 border text-xs whitespace-nowrap ${
              item.state === "current"
                ? "border-neon text-neon bg-neon/10"
                : item.state === "completed"
                ? "border-neon2/40 text-neon2"
                : "border-border text-inkdim"
            }`}
          >
            <span
              className={`status-dot ${
                item.state === "current" ? "bg-neon animate-pulse" : item.state === "completed" ? "bg-neon2" : "bg-inkdim"
              }`}
            />
            {String(i).padStart(2, "0")} · {item.title}
          </div>
        </div>
      ))}
    </div>
  );
}
