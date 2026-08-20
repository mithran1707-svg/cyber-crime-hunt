"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";

const NAV = [
  { href: "/admin/dashboard", label: "Overview" },
  { href: "/admin/control", label: "Event Control" },
  { href: "/admin/builder", label: "Event Builder" },
  { href: "/admin/participants", label: "Participants" },
  { href: "/admin/leaderboard", label: "Leaderboard & Results" }
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [authed, setAuthed] = useState<boolean | null>(null);

  useEffect(() => {
    if (pathname === "/admin/login") {
      setAuthed(true);
      return;
    }
    fetch("/api/admin/me")
      .then((r) => {
        if (!r.ok) throw new Error();
        setAuthed(true);
      })
      .catch(() => {
        setAuthed(false);
        router.replace("/admin/login");
      });
  }, [pathname, router]);

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
  }

  if (pathname === "/admin/login") return <>{children}</>;

  if (authed === null) {
    return (
      <div className="min-h-screen flex items-center justify-center text-neon font-mono animate-pulse">
        Authenticating…
      </div>
    );
  }
  if (!authed) return null;

  return (
    <div className="min-h-screen">
      <header className="border-b border-border bg-panel/70 backdrop-blur sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <div className="font-display font-black text-sm tracking-widest">
            CYBER<span className="text-alert">CRIME</span> HUNT <span className="text-inkdim font-normal">/ ADMIN</span>
          </div>
          <button onClick={handleLogout} className="btn-ghost text-xs py-1.5 px-3">
            Logout
          </button>
        </div>
        <nav className="max-w-6xl mx-auto px-4 flex gap-1 overflow-x-auto pb-2 no-scrollbar">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`text-xs whitespace-nowrap px-3 py-2 rounded-md border transition-colors ${
                pathname === item.href
                  ? "border-neon text-neon bg-neon/10"
                  : "border-transparent text-inkdim hover:text-ink hover:border-border"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </header>
      <div className="max-w-6xl mx-auto px-4 py-6">{children}</div>
    </div>
  );
}
