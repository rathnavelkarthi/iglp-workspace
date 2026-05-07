import { requireUser } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { CalendarView } from "@/app/admin/calendar/calendar-view";
import { PageEnter } from "@/components/motion";
import type { CalendarEvent, CalendarProfile } from "@/lib/calendar/types";

export const dynamic = "force-dynamic";

export default async function EmployeeCalendarPage() {
  await requireUser();
  const supabase = await createSupabaseServerClient();

  const [{ data: events }, { data: profiles }] = await Promise.all([
    // RLS automatically filters to own + attended events
    supabase.from("events").select("*").order("starts_at"),
    supabase
      .from("profiles")
      .select("id, full_name, email")
      .eq("is_active", true)
      .order("full_name"),
  ]);

  return (
    <PageEnter className="max-w-6xl">
      <p className="text-xs font-mono uppercase tracking-[0.18em] text-[var(--color-brand-700)] mb-3">
        Calendar
      </p>
      <h2 className="text-3xl mb-2">Your calendar.</h2>
      <p className="text-[var(--color-ink-muted)] mb-8">
        Your events and team meetings.
      </p>
      <CalendarView
        events={(events ?? []) as CalendarEvent[]}
        profiles={(profiles ?? []) as CalendarProfile[]}
        isAdmin={false}
      />
    </PageEnter>
  );
}
