export type JournalMood = "great" | "good" | "okay" | "tough";

export type DailyLog = {
  id: string;
  user_id: string;
  log_date: string;
  content: string;
  hours: number | null;
  mood: JournalMood | null;
  created_at: string;
  updated_at: string;
};

export const MOOD_OPTIONS: { value: JournalMood; label: string; emoji: string }[] = [
  { value: "great", label: "Great", emoji: "🔥" },
  { value: "good", label: "Good", emoji: "✨" },
  { value: "okay", label: "Okay", emoji: "🌤" },
  { value: "tough", label: "Tough", emoji: "🌧" },
];
