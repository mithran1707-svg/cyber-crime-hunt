import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { requireAdmin } from "@/lib/admin-guard";

export const dynamic = "force-dynamic";

function csvEscape(value: unknown): string {
  const s = String(value ?? "");
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export async function GET() {
  const guard = requireAdmin();
  if (guard) return guard;

  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("participants")
    .select("*")
    .order("score", { ascending: false });

  if (error) return NextResponse.json({ error: "Export failed." }, { status: 500 });

  const headers = [
    "S.No",
    "Student Name",
    "Registration Number",
    "Unique ID",
    "Status",
    "Current Stage",
    "Score",
    "Correct Answers",
    "Wrong Answers",
    "Registered At",
    "Completed At",
    "Attendance"
  ];

  const rows = (data ?? []).map((p, i) => [
    i + 1,
    p.name,
    p.registration_number,
    p.unique_id,
    p.status,
    p.current_stage_key,
    p.score,
    p.correct_count,
    p.wrong_count,
    p.registered_at,
    p.completed_at ?? "",
    p.attendance ? "Present" : "Absent"
  ]);

  const csv = [headers, ...rows].map((r) => r.map(csvEscape).join(",")).join("\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="cyber-crime-hunt-participants-${Date.now()}.csv"`
    }
  });
}
