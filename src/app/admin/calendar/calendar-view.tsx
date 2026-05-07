"use client";

import {
  useState,
  useTransition,
  useActionState,
  useEffect,
} from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  X,
  MapPin,
  Calendar,
  Loader2,
  Trash2,
  Users,
} from "lucide-react";
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  addMonths,
  subMonths,
  isSameDay,
  isSameMonth,
  parseISO,
  startOfWeek,
  endOfWeek,
} from "date-fns";
import { toast } from "sonner";
import { createEvent, updateEvent, deleteEvent } from "@/lib/calendar/actions";
import type { EventState } from "@/lib/calendar/actions";
import type { CalendarEvent, CalendarProfile } from "@/lib/calendar/types";

/* ------------------------------------------------------------------ */
/* Types                                                                */
/* ------------------------------------------------------------------ */

type CalendarViewProps = {
  events: CalendarEvent[];
  profiles: CalendarProfile[];
  isAdmin: boolean;
};

type EventModalProps = {
  mode: "create" | "edit";
  event: CalendarEvent | null;
  profiles: CalendarProfile[];
  prefillDate: string;
  isAdmin: boolean;
  onClose: () => void;
};

/* ------------------------------------------------------------------ */
/* Constants                                                            */
/* ------------------------------------------------------------------ */

const DAY_HEADERS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

/* ------------------------------------------------------------------ */
/* CalendarView                                                         */
/* ------------------------------------------------------------------ */

export function CalendarView({ events, profiles, isAdmin }: CalendarViewProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");
  const [prefillDate, setPrefillDate] = useState<string>("");

  const today = new Date();

  /* ── Grid computation ─────────────────────────────────────────── */
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
  const days = eachDayOfInterval({ start: gridStart, end: gridEnd });

  /* ── Helpers ──────────────────────────────────────────────────── */
  const getEventsForDay = (day: Date): CalendarEvent[] =>
    events.filter((evt) => isSameDay(parseISO(evt.starts_at), day));

  const eventsThisMonth = events.filter((evt) =>
    isSameMonth(parseISO(evt.starts_at), currentMonth)
  );

  /* ── Modal openers ────────────────────────────────────────────── */
  const openCreate = (date: Date) => {
    setPrefillDate(format(date, "yyyy-MM-dd"));
    setSelectedEvent(null);
    setModalMode("create");
    setShowModal(true);
  };

  const openEdit = (evt: CalendarEvent, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedEvent(evt);
    setModalMode("edit");
    setShowModal(true);
  };

  const closeModal = () => setShowModal(false);

  /* ── Render ───────────────────────────────────────────────────── */
  return (
    <div>
      {/* ── Header ─────────────────────────────────────────────── */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCurrentMonth((m) => subMonths(m, 1))}
            aria-label="Previous month"
            className="p-1.5 rounded-md text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-hover)] transition-colors"
          >
            <ChevronLeft className="size-4" />
          </button>

          <h3 className="text-xl font-serif w-48 text-center select-none">
            {format(currentMonth, "MMMM yyyy")}
          </h3>

          <button
            type="button"
            onClick={() => setCurrentMonth((m) => addMonths(m, 1))}
            aria-label="Next month"
            className="p-1.5 rounded-md text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-hover)] transition-colors"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => openCreate(today)}
          className="inline-flex items-center gap-1.5 h-9 px-4 rounded-md bg-[var(--color-brand-600)] hover:bg-[var(--color-brand-700)] text-white text-sm font-medium transition-colors"
        >
          <Plus className="size-4" />
          New event
        </button>
      </div>

      {/* ── Day-of-week headers ─────────────────────────────────── */}
      <div className="grid grid-cols-7 mb-px">
        {DAY_HEADERS.map((day) => (
          <div
            key={day}
            className="py-2 text-center text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]"
          >
            {day}
          </div>
        ))}
      </div>

      {/* ── Day grid ────────────────────────────────────────────── */}
      <div className="grid grid-cols-7 gap-px bg-[var(--color-border)] border border-[var(--color-border)] rounded-lg overflow-hidden">
        {days.map((day) => {
          const dayEvents = getEventsForDay(day);
          const inMonth = isSameMonth(day, currentMonth);
          const isToday = isSameDay(day, today);
          const shown = dayEvents.slice(0, 2);
          const extra = dayEvents.length - 2;

          return (
            <div
              key={day.toISOString()}
              onClick={() => openCreate(day)}
              className={[
                "min-h-[80px] p-1.5 cursor-pointer transition-colors",
                inMonth
                  ? "bg-[var(--color-surface)] hover:bg-[var(--color-surface-hover)]"
                  : "bg-[var(--color-surface-muted)] hover:bg-[var(--color-surface-hover)]",
              ].join(" ")}
            >
              {/* Day number */}
              <div className="flex justify-end mb-1">
                {isToday ? (
                  <span className="bg-[var(--color-brand-500)] text-white rounded-full w-6 h-6 flex items-center justify-center text-xs font-medium leading-none">
                    {format(day, "d")}
                  </span>
                ) : (
                  <span
                    className={[
                      "text-xs w-6 h-6 flex items-center justify-center leading-none",
                      inMonth
                        ? "text-[var(--color-ink)]"
                        : "text-[var(--color-ink-subtle)]",
                    ].join(" ")}
                  >
                    {format(day, "d")}
                  </span>
                )}
              </div>

              {/* Event pills */}
              <div className="space-y-0.5">
                {shown.map((evt) => (
                  <div
                    key={evt.id}
                    onClick={(e) => openEdit(evt, e)}
                    className="text-xs px-1.5 py-0.5 rounded bg-[var(--color-brand-100)] text-[var(--color-brand-800)] truncate cursor-pointer hover:bg-[var(--color-brand-200)] transition-colors"
                  >
                    {evt.title}
                  </div>
                ))}
                {extra > 0 && (
                  <p className="text-xs text-[var(--color-ink-subtle)] px-1.5">
                    +{extra} more
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Empty state ─────────────────────────────────────────── */}
      {eventsThisMonth.length === 0 && (
        <div className="mt-10 flex flex-col items-center gap-3 text-center">
          <Calendar className="size-8 text-[var(--color-ink-subtle)]" />
          <p className="text-sm text-[var(--color-ink-subtle)]">
            No events this month. Click any day to schedule one.
          </p>
        </div>
      )}

      {/* ── Modal (AnimatePresence for exit animation) ───────────── */}
      <AnimatePresence>
        {showModal && (
          <EventModal
            key="event-modal"
            mode={modalMode}
            event={selectedEvent}
            profiles={profiles}
            prefillDate={prefillDate}
            isAdmin={isAdmin}
            onClose={closeModal}
          />
        )}
      </AnimatePresence>

      {/* ── .cal-input styles ───────────────────────────────────── */}
      <style>{`
        .cal-input {
          width: 100%;
          border-radius: 0.375rem;
          border: 1px solid var(--color-border-strong);
          background: var(--color-surface);
          padding: 0.5rem 0.75rem;
          font-size: 0.875rem;
          color: var(--color-ink);
          transition: border-color 150ms ease, box-shadow 150ms ease;
        }
        .cal-input:focus {
          outline: none;
          border-color: var(--color-brand-500);
          box-shadow: 0 0 0 3px color-mix(in oklab, var(--color-brand-500) 20%, transparent);
        }
        .cal-input::placeholder {
          color: var(--color-ink-subtle);
        }
      `}</style>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* EventModal                                                           */
/* ------------------------------------------------------------------ */

function EventModal({
  mode,
  event,
  profiles,
  prefillDate,
  onClose,
}: EventModalProps) {
  const [createState, createAction, createPending] = useActionState<
    EventState | null,
    FormData
  >(createEvent, null);

  const [updateState, updateAction, updatePending] = useActionState<
    EventState | null,
    FormData
  >(updateEvent, null);

  const [deletePending, startDelete] = useTransition();

  const [selectedAttendees, setSelectedAttendees] = useState<string[]>(
    event?.attendee_ids ?? []
  );
  const [confirmDelete, setConfirmDelete] = useState(false);

  /* ── Side-effects ─────────────────────────────────────────────── */
  useEffect(() => {
    if (createState?.ok) {
      toast.success(createState.message);
      onClose();
    } else if (createState && !createState.ok) {
      toast.error(createState.message);
    }
  }, [createState]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (updateState?.ok) {
      toast.success(updateState.message);
      onClose();
    } else if (updateState && !updateState.ok) {
      toast.error(updateState.message);
    }
  }, [updateState]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ── Derived values ───────────────────────────────────────────── */
  const isPending = createPending || updatePending || deletePending;

  const fallbackDate = prefillDate || format(new Date(), "yyyy-MM-dd");

  const defaultStart = event
    ? format(parseISO(event.starts_at), "yyyy-MM-dd'T'HH:mm")
    : `${fallbackDate}T09:00`;

  const defaultEnd = event
    ? format(parseISO(event.ends_at), "yyyy-MM-dd'T'HH:mm")
    : `${fallbackDate}T10:00`;

  /* ── Handlers ─────────────────────────────────────────────────── */
  const toggleAttendee = (id: string) =>
    setSelectedAttendees((prev) =>
      prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id]
    );

  const handleDelete = () => {
    if (!event) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    startDelete(async () => {
      const result = await deleteEvent(event.id);
      if (result.ok) {
        toast.success(result.message);
        onClose();
      } else {
        toast.error(result.message);
        setConfirmDelete(false);
      }
    });
  };

  /* ── Render ───────────────────────────────────────────────────── */
  return (
    <>
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        onClick={onClose}
        className="fixed inset-0 z-50 bg-black/50"
        aria-hidden="true"
      />

      {/* Modal panel container */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          transition={{ type: "spring", damping: 25, stiffness: 350 }}
          className="pointer-events-auto relative w-full max-w-md bg-[var(--color-surface)] rounded-xl border border-[var(--color-border)] shadow-xl overflow-hidden max-h-[90vh] overflow-y-auto"
        >
          {/* ── Modal header ──────────────────────────────────── */}
          <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-4 border-b border-[var(--color-border)] bg-[var(--color-surface)]">
            <h3 className="text-base font-medium text-[var(--color-ink)]">
              {mode === "create" ? "New event" : "Edit event"}
            </h3>
            <button
              type="button"
              onClick={onClose}
              className="p-0.5 rounded-md text-[var(--color-ink-subtle)] hover:text-[var(--color-ink)] transition-colors"
              aria-label="Close"
            >
              <X className="size-4" />
            </button>
          </div>

          {/* ── Form ──────────────────────────────────────────── */}
          <form
            action={mode === "create" ? createAction : updateAction}
            className="p-5 space-y-4"
          >
            {/* Hidden fields */}
            {mode === "edit" && event && (
              <input type="hidden" name="id" value={event.id} />
            )}
            <input
              type="hidden"
              name="attendee_ids_json"
              value={JSON.stringify(selectedAttendees)}
            />

            {/* Title */}
            <div>
              <label className="block text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)] mb-1.5">
                Title{" "}
                <span className="text-[var(--color-danger)]" aria-hidden="true">
                  *
                </span>
              </label>
              <input
                name="title"
                required
                maxLength={200}
                defaultValue={event?.title ?? ""}
                placeholder="What's happening?"
                className="cal-input"
              />
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)] mb-1.5">
                Description
              </label>
              <textarea
                name="description"
                rows={3}
                maxLength={2000}
                defaultValue={event?.description ?? ""}
                placeholder="Add details (optional)"
                className="cal-input"
                style={{ resize: "vertical" }}
              />
            </div>

            {/* Start / End */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)] mb-1.5">
                  Starts{" "}
                  <span
                    className="text-[var(--color-danger)]"
                    aria-hidden="true"
                  >
                    *
                  </span>
                </label>
                <input
                  name="starts_at"
                  type="datetime-local"
                  required
                  defaultValue={defaultStart}
                  className="cal-input"
                />
              </div>
              <div>
                <label className="block text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)] mb-1.5">
                  Ends{" "}
                  <span
                    className="text-[var(--color-danger)]"
                    aria-hidden="true"
                  >
                    *
                  </span>
                </label>
                <input
                  name="ends_at"
                  type="datetime-local"
                  required
                  defaultValue={defaultEnd}
                  className="cal-input"
                />
              </div>
            </div>

            {/* Location */}
            <div>
              <label className="block text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)] mb-1.5">
                Location
              </label>
              <div className="relative">
                <MapPin className="absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-[var(--color-ink-subtle)] pointer-events-none" />
                <input
                  name="location"
                  defaultValue={event?.location ?? ""}
                  placeholder="Add a location"
                  className="cal-input pl-8"
                />
              </div>
            </div>

            {/* Attendees */}
            {profiles.length > 0 && (
              <div>
                <p className="flex items-center gap-1.5 text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)] mb-1.5">
                  <Users className="size-3.5" />
                  Attendees
                </p>
                <div className="max-h-36 overflow-y-auto rounded-md border border-[var(--color-border-strong)] divide-y divide-[var(--color-border)]">
                  {profiles.map((p) => (
                    <label
                      key={p.id}
                      className="flex items-center gap-2.5 px-3 py-2 cursor-pointer hover:bg-[var(--color-surface-muted)] transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={selectedAttendees.includes(p.id)}
                        onChange={() => toggleAttendee(p.id)}
                        className="rounded accent-[var(--color-brand-600)] shrink-0"
                      />
                      <span className="flex-1 text-sm text-[var(--color-ink)] truncate">
                        {p.full_name ?? p.email}
                      </span>
                      {p.full_name && (
                        <span className="text-xs text-[var(--color-ink-subtle)] truncate hidden sm:block">
                          {p.email}
                        </span>
                      )}
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* ── Form actions ──────────────────────────────────── */}
            <div className="flex items-center justify-between gap-3 pt-2 border-t border-[var(--color-border)]">
              {/* Delete — edit mode only */}
              {mode === "edit" && event ? (
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={isPending}
                  className={[
                    "inline-flex items-center gap-1.5 h-9 px-3 rounded-md text-sm font-medium transition-colors disabled:opacity-60",
                    confirmDelete
                      ? "bg-[var(--color-danger)] text-white hover:opacity-90"
                      : "text-[var(--color-danger)] hover:bg-red-50",
                  ].join(" ")}
                >
                  {deletePending ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Trash2 className="size-4" />
                  )}
                  {confirmDelete ? "Confirm delete" : "Delete"}
                </button>
              ) : (
                /* Spacer so the right-side buttons stay at the end */
                <span />
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-9 px-4 rounded-md text-sm text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-muted)] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex items-center gap-1.5 h-9 px-5 rounded-md bg-[var(--color-brand-600)] hover:bg-[var(--color-brand-700)] text-white text-sm font-medium transition-colors disabled:opacity-60"
                >
                  {(createPending || updatePending) && (
                    <Loader2 className="size-4 animate-spin" />
                  )}
                  {mode === "create" ? "Create event" : "Save changes"}
                </button>
              </div>
            </div>
          </form>
        </motion.div>
      </div>
    </>
  );
}
