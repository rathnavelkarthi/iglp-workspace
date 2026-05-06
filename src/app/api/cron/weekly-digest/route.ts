import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { sendWeeklyDigestEmail } from "@/lib/email/send";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function verifyAuth(req: Request): boolean {
  const header = req.headers.get("authorization");
  const expected = process.env.CRON_SECRET;
  if (!expected) return false;
  if (!header) return false;
  return header === `Bearer ${expected}`;
}

function mondayOfPrev(): Date {
  const d = new Date();
  const day = d.getDay();
  const diff = (day === 0 ? -6 : 1) - day - 7;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

export async function POST(req: Request) {
  if (!verifyAuth(req)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const supabase = createSupabaseAdminClient();

  const weekStart = mondayOfPrev();
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 7);

  const weekLabel = `${weekStart.toLocaleDateString("en-US", { month: "short", day: "numeric" })} – ${new Date(weekEnd.getTime() - 1).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;

  // All active users
  const { data: users, error: usersErr } = await supabase
    .from("profiles")
    .select("id, email, full_name")
    .eq("is_active", true);

  if (usersErr) {
    return NextResponse.json({ error: usersErr.message }, { status: 500 });
  }

  const results: { email: string; ok: boolean; error?: string }[] = [];

  for (const u of users ?? []) {
    // Attendance total (closed sessions)
    const { data: logs } = await supabase
      .from("attendance_logs")
      .select("duration_minutes")
      .eq("user_id", u.id)
      .gte("clock_in", weekStart.toISOString())
      .lt("clock_in", weekEnd.toISOString())
      .not("clock_out", "is", null);

    const totalMinutes = (logs ?? []).reduce(
      (s: number, l: { duration_minutes: number | null }) => s + (l.duration_minutes ?? 0),
      0
    );

    // Tasks open + completed this week
    const { data: openTasks } = await supabase
      .from("tasks")
      .select("title, status, due_date")
      .eq("assigned_to", u.id)
      .neq("status", "done")
      .order("due_date", { ascending: true, nullsFirst: false });

    const { count: completedTasks } = await supabase
      .from("tasks")
      .select("id", { count: "exact", head: true })
      .eq("assigned_to", u.id)
      .eq("status", "done")
      .gte("completed_at", weekStart.toISOString())
      .lt("completed_at", weekEnd.toISOString());

    // Skip if absolutely nothing to report
    if (totalMinutes === 0 && (openTasks ?? []).length === 0 && !completedTasks) {
      continue;
    }

    const r = await sendWeeklyDigestEmail({
      to: u.email,
      recipientName: u.full_name,
      weekLabel,
      totalMinutes,
      openTasks: (openTasks ?? []).map((t: { title: string; status: string; due_date: string | null }) => ({
        title: t.title,
        status: t.status,
        dueDate: t.due_date,
      })),
      completedTasks: completedTasks ?? 0,
    });
    results.push({ email: u.email, ok: r.ok, error: r.error });
  }

  return NextResponse.json({
    weekLabel,
    sent: results.filter((r) => r.ok).length,
    failed: results.filter((r) => !r.ok).length,
    details: results,
  });
}
