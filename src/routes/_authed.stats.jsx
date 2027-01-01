import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Award, Flame, Lock, Sparkles } from "lucide-react";
import { localBackend } from "@/api/localClient";
import PageHeader from "@/components/PageHeader";
import useCountUp from "@/lib/useCountUp";
import { useApp } from "@/lib/AppContext";
import { isScheduled } from "@/lib/habits";
import { levelFor, levelProgress } from "@/lib/points";
import {
  MONTHS,
  addDays,
  isoDate,
  jalaliMonthLength,
  jalaliToDate,
  minutesToLabel,
  startOfDay,
  startOfWeek,
  toJalali,
  todayISO,
} from "@/lib/jalali";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/stats")({
  component: StatsPage,
});

const ACHIEVEMENTS = [
  { id: "first", title: "First seed", text: "Complete a task", test: (s) => s.tasks >= 1 },
  { id: "week", title: "Steady week", text: "A 7-day habit streak", test: (s) => s.streak >= 7 },
  { id: "deep", title: "Deep work", text: "10 hours of focus", test: (s) => s.focusAll >= 600 },
  { id: "bloom", title: "Full bloom", text: "50 tasks completed", test: (s) => s.tasks >= 50 },
  { id: "scholar", title: "Scholar", text: "Earn 1,000 points", test: (s) => s.earnedAll >= 1000 },
  { id: "collector", title: "Collector", text: "Add 5 courses", test: (s) => s.courses >= 5 },
];

function buildPeriod(range) {
  const now = new Date();
  if (range === "week") {
    const start = startOfWeek(now);
    const end = addDays(start, 6);
    return { start, end, prevStart: addDays(start, -7), prevEnd: addDays(end, -7) };
  }
  if (range === "month") {
    const j = toJalali(now);
    const start = jalaliToDate(j.jy, j.jm, 1);
    const end = jalaliToDate(j.jy, j.jm, jalaliMonthLength(j.jy, j.jm));
    const pj = j.jm === 1 ? { jy: j.jy - 1, jm: 12 } : { jy: j.jy, jm: j.jm - 1 };
    return {
      start,
      end,
      prevStart: jalaliToDate(pj.jy, pj.jm, 1),
      prevEnd: jalaliToDate(pj.jy, pj.jm, jalaliMonthLength(pj.jy, pj.jm)),
    };
  }
  const j = toJalali(now);
  return {
    start: jalaliToDate(j.jy, 1, 1),
    end: jalaliToDate(j.jy, 12, jalaliMonthLength(j.jy, 12)),
    prevStart: jalaliToDate(j.jy - 1, 1, 1),
    prevEnd: jalaliToDate(j.jy - 1, 12, jalaliMonthLength(j.jy - 1, 12)),
  };
}

const inRange = (iso, start, end) => iso && iso >= isoDate(start) && iso <= isoDate(end);

function StatsPage() {
  const { points, settings } = useApp();
  const [range, setRange] = useState("week");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const [sessions, tasks, logs, habits, ledger, courses] = await Promise.all([
      localBackend.entities.StudySession.filter({}, { sort: "-date", limit: 500 }),
      localBackend.entities.Task.filter({}, { sort: "-created_date", limit: 400 }),
      localBackend.entities.HabitLog.filter({}, { sort: "-date", limit: 800 }),
      localBackend.entities.Habit.filter({}, { limit: 60 }),
      localBackend.entities.Ledger.filter({}, { sort: "-created_date", limit: 500 }),
      localBackend.entities.Course.filter({}, { sort: "name", limit: 50 }),
    ]);
    setData({
      sessions: sessions.items || [],
      tasks: tasks.items || [],
      logs: logs.items || [],
      habits: (habits.items || []).filter((h) => !h.archived),
      ledger: ledger.items || [],
      courses: courses.items || [],
    });
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const view = useMemo(() => {
    if (!data) return null;
    const { start, end, prevStart, prevEnd } = buildPeriod(range);
    const logsByHabit = new Map();
    data.logs.forEach((l) => {
      if (!logsByHabit.has(l.habit_id)) logsByHabit.set(l.habit_id, new Set());
      logsByHabit.get(l.habit_id).add(l.date);
    });

    const focusIn = (s, e) => data.sessions.filter((x) => inRange(x.date, s, e)).reduce((a, b) => a + (b.minutes || 0), 0);
    const tasksIn = (s, e) => data.tasks.filter((t) => t.done && t.completed_at && inRange(String(t.completed_at).slice(0, 10), s, e)).length;

    const rateFor = (s, e) => {
      let due = 0;
      let done = 0;
      let d = startOfDay(s);
      const last = startOfDay(e);
      while (d <= last) {
        const iso = isoDate(d);
        data.habits.forEach((h) => {
          if (isScheduled(h, d)) {
            due += 1;
            if (logsByHabit.get(h.id)?.has(iso)) done += 1;
          }
        });
        d = addDays(d, 1);
      }
      return due ? done / due : 0;
    };

    const ledgerIn = (s, e) => {
      let earned = 0;
      let spent = 0;
      data.ledger.forEach((row) => {
        const iso = String(row.created_date || "").slice(0, 10);
        if (!inRange(iso, s, e)) return;
        if (row.kind === "undo") return;
        if (row.delta > 0) earned += row.delta;
        else spent += Math.abs(row.delta);
      });
      return { earned, spent };
    };

    const perCourseMap = new Map();
    data.sessions.filter((x) => inRange(x.date, start, end)).forEach((s) => {
      const name = s.course_name || "No course";
      perCourseMap.set(name, (perCourseMap.get(name) || 0) + (s.minutes || 0));
    });

    let series = [];
    if (range === "year") {
      series = MONTHS.map((m, i) => {
        const j = toJalali(new Date());
        const ms = jalaliToDate(j.jy, i + 1, 1);
        const me = jalaliToDate(j.jy, i + 1, jalaliMonthLength(j.jy, i + 1));
        return {
          label: m.slice(0, 3),
          minutes: data.sessions.filter((x) => inRange(x.date, ms, me)).reduce((a, b) => a + (b.minutes || 0), 0),
        };
      });
    } else {
      let d = startOfDay(start);
      const last = startOfDay(end);
      while (d <= last) {
        const iso = isoDate(d);
        series.push({
          label: String(toJalali(d).jd),
          minutes: data.sessions.filter((x) => x.date === iso).reduce((a, b) => a + (b.minutes || 0), 0),
        });
        d = addDays(d, 1);
      }
    }

    const cur = ledgerIn(start, end);
    const prev = ledgerIn(prevStart, prevEnd);
    const focus = focusIn(start, end);
    const prevFocus = focusIn(prevStart, prevEnd);

    const streak = data.habits.reduce((best, h) => {
      const set = logsByHabit.get(h.id) || new Set();
      let count = 0;
      let d = startOfDay(new Date());
      if (isScheduled(h, d) && !set.has(isoDate(d))) d = addDays(d, -1);
      for (let i = 0; i < 400; i += 1) {
        if (isScheduled(h, d)) {
          if (set.has(isoDate(d))) count += 1;
          else break;
        }
        d = addDays(d, -1);
      }
      return Math.max(best, count);
    }, 0);

    return {
      focus,
      prevFocus,
      tasks: tasksIn(start, end),
      prevTasks: tasksIn(prevStart, prevEnd),
      rate: rateFor(start, end),
      prevRate: rateFor(prevStart, prevEnd),
      earned: cur.earned,
      spent: cur.spent,
      prevEarned: prev.earned,
      series,
      perCourse: [...perCourseMap.entries()].map(([name, minutes]) => ({ name, minutes })).sort((a, b) => b.minutes - a.minutes).slice(0, 6),
      streak,
      tasksAll: data.tasks.filter((t) => t.done).length,
      focusAll: data.sessions.reduce((a, b) => a + (b.minutes || 0), 0),
      earnedAll: data.ledger.filter((r) => r.delta > 0).reduce((a, b) => a + b.delta, 0),
      courses: data.courses.length,
    };
  }, [data, range]);

  const animatedPoints = useCountUp(points);
  const level = view ? levelFor(view.earnedAll) : 1;

  const delta = (a, b) => {
    if (!b) return a ? "new" : "—";
    const pct = Math.round(((a - b) / b) * 100);
    return `${pct > 0 ? "+" : ""}${pct}%`;
  };

  if (loading || !view) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-52 animate-pulse rounded-xl bg-surface" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl border border-line bg-surface" />
          ))}
        </div>
        <div className="h-64 animate-pulse rounded-2xl border border-line bg-surface" />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Stats"
        subtitle="Real numbers from what you actually did."
        action={
          <div className="flex gap-1 rounded-full border border-line p-0.5">
            {["week", "month", "year"].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className="h-8 rounded-full px-3 text-[12px] capitalize transition"
                style={range === r ? { background: "var(--brand)", color: "var(--brand-ink)", fontWeight: 600 } : { color: "var(--muted)" }}
              >
                {r}
              </button>
            ))}
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Tile label="Focus time" value={minutesToLabel(view.focus)} note={delta(view.focus, view.prevFocus)} />
        <Tile label="Tasks done" value={view.tasks} note={delta(view.tasks, view.prevTasks)} />
        <Tile label="Habit rate" value={`${Math.round(view.rate * 100)}%`} note={delta(view.rate, view.prevRate)} />
        <Tile label="Points earned" value={view.earned} note={`${view.spent} spent`} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <section className="rounded-2xl border border-line bg-surface p-4 lg:col-span-2">
          <h2 className="mb-3 text-lg">Focus minutes</h2>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={view.series} margin={{ top: 4, right: 4, left: -22, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--line)" />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: "var(--muted)" }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                <YAxis tick={{ fontSize: 10, fill: "var(--muted)" }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 12, fontSize: 12 }}
                  labelStyle={{ color: "var(--muted)" }}
                  formatter={(v) => [`${v} min`, "Focus"]}
                />
                <Bar dataKey="minutes" radius={[6, 6, 0, 0]} fill="var(--brand)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-2xl border border-line bg-surface p-4">
          <h2 className="mb-3 text-lg">Time per course</h2>
          {view.perCourse.length === 0 ? (
            <p className="text-sm text-muted">No study sessions in this period.</p>
          ) : (
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={view.perCourse} layout="vertical" margin={{ top: 0, right: 8, left: 4, bottom: 0 }}>
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="name" width={92} tick={{ fontSize: 10, fill: "var(--muted)" }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 12, fontSize: 12 }}
                    formatter={(v) => [`${v} min`, "Studied"]}
                  />
                  <Bar dataKey="minutes" radius={[0, 6, 6, 0]} fill="var(--gold)">
                    {view.perCourse.map((_, i) => (
                      <Cell key={i} fill={i % 2 ? "var(--gold)" : "var(--brand)"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-line bg-surface p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg">Level {level}</h2>
            <span className="flex items-center gap-1.5 text-[13px] text-muted">
              <Sparkles className="h-4 w-4" style={{ color: "var(--gold)" }} />
              {animatedPoints} pts
            </span>
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full" style={{ background: "var(--soft)" }}>
            <div className="h-full rounded-full transition-all" style={{ width: `${levelProgress(view.earnedAll)}%`, background: "var(--brand)" }} />
          </div>
          <p className="mt-2 text-[11px] text-muted">Earn {Math.max(0, level ** 2 * 100 - view.earnedAll)} more points to reach level {level + 1}.</p>
          <div className="mt-4 grid grid-cols-2 gap-3 text-[13px]">
            <div className="rounded-xl border border-line px-3 py-2">
              <p className="text-[11px] text-muted">Best streak</p>
              <p className="flex items-center gap-1 font-medium">
                <Flame className="h-3.5 w-3.5" style={{ color: "var(--gold)" }} />
                {view.streak} days
              </p>
            </div>
            <div className="rounded-xl border border-line px-3 py-2">
              <p className="text-[11px] text-muted">All-time focus</p>
              <p className="font-medium">{minutesToLabel(view.focusAll)}</p>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-line bg-surface p-5">
          <h2 className="mb-3 text-lg">Achievements</h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {ACHIEVEMENTS.map((a) => {
              const unlocked = a.test(view);
              return (
                <li
                  key={a.id}
                  className={cn("flex items-center gap-2.5 rounded-xl border px-3 py-2", !unlocked && "opacity-60")}
                  style={{ borderColor: unlocked ? "var(--brand)" : "var(--line)" }}
                >
                  <span
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-full"
                    style={{ background: "var(--soft)", color: unlocked ? "var(--brand)" : "var(--muted)" }}
                  >
                    {unlocked ? <Award className="h-4 w-4" /> : <Lock className="h-3.5 w-3.5" />}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] font-medium">{a.title}</span>
                    <span className="block truncate text-[11px] text-muted">{a.text}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}

function Tile({ label, value, note }) {
  return (
    <div className="rounded-2xl border border-line bg-surface px-4 py-3">
      <p className="text-[11px] uppercase tracking-[0.14em] text-muted">{label}</p>
      <p className="mt-1 font-heading text-[22px] font-semibold leading-tight">{value}</p>
      <p className="mt-0.5 text-[11px] text-muted">{note}</p>
    </div>
  );
}
