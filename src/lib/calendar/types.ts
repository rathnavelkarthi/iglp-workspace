export type CalendarEvent = {
  id: string;
  created_by: string;
  title: string;
  description: string | null;
  starts_at: string;
  ends_at: string;
  location: string | null;
  attendee_ids: string[];
  created_at: string;
  updated_at: string;
};

export type CalendarProfile = {
  id: string;
  full_name: string | null;
  email: string;
};
