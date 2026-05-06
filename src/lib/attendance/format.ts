/** Format minutes as "Hh MMm" (e.g. 95 → "1h 35m"). */
export function formatMinutes(minutes: number | null | undefined): string {
  if (minutes == null || minutes < 1) return "0m";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

/** ISO day string (YYYY-MM-DD) in the user's locale. */
export function isoDay(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

/** Monday of the ISO week containing `d`. */
export function weekStart(d: Date = new Date()): Date {
  const date = new Date(d);
  const day = date.getDay(); // 0=Sun … 6=Sat
  const diff = (day === 0 ? -6 : 1) - day;
  date.setDate(date.getDate() + diff);
  date.setHours(0, 0, 0, 0);
  return date;
}
