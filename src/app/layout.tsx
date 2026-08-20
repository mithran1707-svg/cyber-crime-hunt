import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CYBER CRIME HUNT // Drestien Week",
  description: "A solo digital-forensics investigation game."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          href="https://fonts.googleapis.com/css2?family=Orbitron:wght@500;700;900&family=JetBrains+Mono:wght@400;500;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-bg text-ink font-mono antialiased">
        <div className="fixed inset-0 pointer-events-none bg-[radial-gradient(circle_at_50%_0%,rgba(0,255,178,0.06),transparent_60%)]" />
        <div className="fixed inset-0 pointer-events-none opacity-[0.04] bg-[linear-gradient(rgba(0,255,178,0.6)_1px,transparent_1px),linear-gradient(90deg,rgba(0,255,178,0.6)_1px,transparent_1px)] bg-[size:36px_36px]" />
        <div className="relative min-h-screen">{children}</div>
      </body>
    </html>
  );
}
