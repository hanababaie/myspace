import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight, Flame, Pencil, Plus, Sprout, Trash2 } from "lucide-react";
import { localBackend } from "@/api/localClient";
import PageHeader from "@/components/PageHeader";
import Btn from "@/components/Btn";
import EmptyState from "@/components/EmptyState";
import HabitDialog from "@/components/HabitDialog";
import Flower from "@/components/Flower";
import { useApp } from "@/lib/AppContext";
import { addPoints, reversePoints } from "@/lib/points";
import { habitStreak, isScheduled } from "@/lib/habits";
import { addDays, formatJalali, isoDate, startOfWeek, todayISO, WEEKDAYS, WEEKDAYS_LONG } from "@/lib/jalali";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/habits")({
  validateSearch: (search) => ({ new: search.new }),
  component: HabitsPage,
});

function HabitsPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const { refreshPoints } = useApp();
  const [habits, setHabits] = useState([]);
  const [logs, setLogs] = useState([]);
  const [weekOffset, setWeekOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState({ open: false, habit: null });

  const load = useCallback(async () => {
    const [h, l] = await Promise.all([
      localBackend.entities.Habit.filter({}, { sort: "created_date", limit: 60 }),
      localBackend.entities.HabitLog.filter({}),
    ]);
    setHabits((h.items || []).filter((x) => !x.archived));
    setLogs(l.items || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (search.new) {
      setDialog({ open: true, habit: null });
      navigate({ to: "/habits", search: {}, replace: true });
    }
  }, [search.new, navigate]);

  const week = useMemo(() => {
    const base = addDays(startOfWeek(new Date()), weekOffset * 7);
    return Array.from({ length: 7 }, (_, i) => addDays(base, i));
  }, [weekOffset]);

  const logIndex = useMemo(() => {
    const map = new Map();
    logs.forEach((l) => {
      const key = `${l.habit_id}:${l.date}`;
      map.set(key, l);
    });
    return map;
  }, [logs]);

  const logsByHabit = useMemo(() => {
    const map = new Map();
    logs.forEach((l) => {
      if (!map.has(l.habit_id)) map.set(l.habit_id, new Set());
      map.get(l.habit_id).add(l.date);
    });
    return map;
  }, [logs]);

  const toggle = async (habit, date) => {
    const iso = isoDate(date);
    if (iso > todayISO()) return;
    const existing = logIndex.get(`${habit.id}:${iso}`);
    if (existing) {
      await localBackend.entities.HabitLog.delete(existing.id);
      await reversePoints(`habit:${habit.id}:${iso}`);
    } else {
      await localBackend.entities.HabitLog.create({ habit_id: habit.id, date: iso });
      await addPoints({ delta: 5, kind: "habit", reason: habit.name, ref_id: `habit:${habit.id}:${iso}` });
    }
    await Promise.all([load(), refreshPoints()]);
  };

  const save = async (payload, id) => {
    if (id) await localBackend.entities.Habit.update(id, payload);
    else await localBackend.entities.Habit.create(payload);
    await load();
  };

  const remove = async (habit) => {
    await localBackend.entities.Habit.delete(habit.id);
    setHabits((list) => list.filter((h) => h.id !== habit.id));
    toast("Habit removed", {
      action: {
        label: "Undo",
        onClick: async () => {
          await localBackend.entities.Habit.create({ name: habit.name, days: habit.days || [] });
          await load();
        },
      },
    });
  };

  const weekLabel = `${formatJalali(week[0], { year: false })} – ${formatJalali(week[6])}`;

  return (
    <div>
      <PageHeader
        title="Habits"
        subtitle="Tiny, repeated, real. Your week runs Saturday to Friday."
        action={
          <Btn onClick={() => setDialog({ open: true, habit: null })}>
            <Plus className="h-4 w-4" />
            New habit
          </Btn>
        }
      />

      <div className="mb-4 flex items-center justify-between rounded-2xl border border-line bg-surface px-3 py-2">
        <button type="button" onClick={() => setWeekOffset((o) => o - 1)} aria-label="Previous week" className="grid h-9 w-9 place-items-center rounded-lg text-muted hover:bg-soft hover:text-ink">
          <ChevronLeft className="h-4 w-4" />
        </button>
        <div className="text-center">
          <p className="text-[13px] font-medium">{weekOffset === 0 ? "This week" : weekLabel}</p>
          <p className="text-[11px] text-muted">{weekLabel}</p>
        </div>
        <button
          type="button"
          onClick={() => setWeekOffset((o) => Math.min(0, o + 1))}
          disabled={weekOffset === 0}
          aria-label="Next week"
          className="grid h-9 w-9 place-items-center rounded-lg text-muted hover:bg-soft hover:text-ink disabled:opacity-40"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {loading ? (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-2xl border border-line bg-surface" />
          ))}
        </div>
      ) : habits.length === 0 ? (
        <EmptyState
          icon={Sprout}
          title="Plant your first habit"
          text="Choose one small thing you can repeat. Watering it daily is how the garden grows."
          action={
            <Btn onClick={() => setDialog({ open: true, habit: null })}>
              <Plus className="h-4 w-4" />
              Add a habit
            </Btn>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-line bg-surface">
          <div className="grid grid-cols-[1fr_repeat(7,minmax(34px,44px))] items-center gap-1 border-b border-line px-3 py-2 text-[10px] uppercase tracking-wide text-muted">
            <span>Habit</span>
            {week.map((d) => (
              <span key={d.toISOString()} className={cn("text-center", isoDate(d) === todayISO() && "font-semibold text-ink")}>
                {WEEKDAYS[(d.getDay() + 1) % 7].charAt(0)}
                <span className="block text-[9px] normal-case">{d.getDate()}</span>
              </span>
            ))}
          </div>
          {habits.map((habit) => {
            const set = logsByHabit.get(habit.id) || new Set();
            const streak = habitStreak(habit, set);
            return (
              <div key={habit.id} className="grid grid-cols-[1fr_repeat(7,minmax(34px,44px))] items-center gap-1 border-b border-line px-3 py-2.5 last:border-b-0">
                <div className="flex min-w-0 items-center gap-2">
                  <Flower open={set.has(todayISO()) ? 1 : 0.3} size={20} />
                  <div className="min-w-0">
                    <p className="truncate text-[13px]">{habit.name}</p>
                    <p className="flex items-center gap-1 text-[10px] text-muted">
                      <Flame className="h-3 w-3" style={{ color: streak ? "var(--gold)" : "var(--muted)" }} />
                      {streak} day{streak === 1 ? "" : "s"}
                    </p>
                  </div>
                  <div className="ml-auto flex shrink-0">
                    <button type="button" onClick={() => setDialog({ open: true, habit })} aria-label="Edit habit" className="grid h-7 w-7 place-items-center rounded-md text-muted hover:bg-soft hover:text-ink">
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button type="button" onClick={() => remove(habit)} aria-label="Delete habit" className="grid h-7 w-7 place-items-center rounded-md text-muted hover:bg-soft hover:text-ink">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                {week.map((d) => {
                  const iso = isoDate(d);
                  const done = set.has(iso);
                  const scheduled = isScheduled(habit, d);
                  const future = iso > todayISO();
                  return (
                    <button
                      key={iso}
                      type="button"
                      disabled={future}
                      onClick={() => toggle(habit, d)}
                      aria-label={`${habit.name} on ${WEEKDAYS_LONG[(d.getDay() + 1) % 7]} ${formatJalali(d)}`}
                      title={formatJalali(d)}
                      className={cn(
                        "mx-auto grid h-9 w-9 place-items-center rounded-full border transition",
                        !scheduled && "opacity-35",
                        future && "cursor-not-allowed opacity-20",
                      )}
                      style={
                        done
                          ? { background: "var(--brand)", borderColor: "var(--brand)" }
                          : { borderColor: "var(--line)", background: "transparent" }
                      }
                    >
                      {done ? <Flower open={1} size={18} tone="var(--brand-ink)" core="var(--brand-ink)" /> : scheduled ? <span className="h-1.5 w-1.5 rounded-full" style={{ background: "var(--line)" }} /> : null}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}

      <HabitDialog open={dialog.open} habit={dialog.habit} onClose={() => setDialog({ open: false, habit: null })} onSaved={save} />
    </div>
  );
}
