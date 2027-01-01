import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { ArrowRight, Check, Flame, Plus, Sparkles, Timer as TimerIcon, CalendarClock } from "lucide-react";
import Flower from "@/components/Flower";
import ProgressRing from "@/components/ProgressRing";
import GardenHeatmap from "@/components/GardenHeatmap";
import useCountUp from "@/lib/useCountUp";
import { useApp } from "@/lib/AppContext";
import { formatJalali, toJalali, WEEKDAYS, jalaliWeekdayIndex, relativeDue, minutesToLabel } from "@/lib/jalali";
import { cn } from "@/lib/utils";

const PRIORITY_TONE = {
  high: { bg: "var(--danger)", label: "🔥 High" },
  medium: { bg: "var(--gold)", label: "⚡ Medium" },
  low: { bg: "var(--muted)", label: "🌿 Low" },
};

export default function DashboardView({ data, onToggleTask, onToggleHabit }) {
  const { settings } = useApp();
  const [now, setNow] = useState(() => new Date());
  const points = useCountUp(data.points);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(t);
  }, []);

  const hour = now.getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const greetingEmoji = hour < 12 ? "🌅" : hour < 18 ? "☀️" : "🌙";
  const j = toJalali(now);
  const maxMin = Math.max(1, ...data.week.map((w) => w.minutes));
  const level = Math.floor(Math.sqrt(Math.max(0, data.totalPoints) / 100)) + 1;

  return (
    <div className="space-y-5">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-line bg-surface p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-6 -top-8 flex gap-3 opacity-60">
          <Flower open={0.9} size={92} />
          <Flower open={0.5} size={54} className="mt-10" />
          <Flower open={0.7} size={40} className="mt-2" />
        </div>
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-md">
            <p className="text-[11px] uppercase tracking-[0.2em] text-muted">
              {WEEKDAYS[jalaliWeekdayIndex(now)]} · {formatJalali(now)}
            </p>
            <h1 className="mt-2 text-[26px] leading-tight sm:text-4xl">
              {greeting}
              {settings.name ? `, ${settings.name}` : ""} <span aria-hidden="true">{greetingEmoji}</span>
            </h1>
            <p className="mt-2 text-sm text-muted">
              {data.tasks.length
                ? `${data.tasksDone} of ${data.tasks.length} tasks done today. ${data.focusTarget > 0 ? `${minutesToLabel(data.focusToday)} of focus logged.` : ""}`
                : "A quiet day. Add a task or start a focus session to grow your garden."}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium" style={{ background: "var(--soft)", color: "var(--brand)" }}>
                <Sparkles className="h-3.5 w-3.5" />
                {points} pts
              </span>
              <span className="flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs text-muted">
                <Flame className="h-3.5 w-3.5" style={{ color: "var(--gold)" }} />
                {data.streak} day{data.streak === 1 ? "" : "s"} streak
              </span>
              <span className="rounded-full border border-line px-3 py-1.5 text-xs text-muted">
                <span aria-hidden="true">⭐</span> Level {level}
              </span>
            </div>
          </div>
          <ProgressRing value={data.progress} size={148}>
            <div className="text-center">
              <div className="font-heading text-3xl font-semibold">{Math.round(data.progress)}%</div>
              <div className="text-[10px] uppercase tracking-[0.18em] text-muted">today</div>
            </div>
          </ProgressRing>
        </div>
      </section>

      {/* Garden */}
      <section className="rounded-3xl border border-line bg-surface p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-lg">
              <span aria-hidden="true">🌸</span> Your garden
            </h2>
            <p className="text-xs text-muted">Every day is a flower. Focus, tasks and habits make it open.</p>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-muted">
            <span className="flex items-center gap-1.5">
              <Flower open={0.05} size={13} /> quiet
            </span>
            <span className="flex items-center gap-1.5">
              <Flower open={0.55} size={13} /> growing
            </span>
            <span className="flex items-center gap-1.5">
              <Flower open={1} size={13} /> full bloom
            </span>
          </div>
        </div>
        <GardenHeatmap scores={data.scores} jy={j.jy} />
      </section>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Today's tasks */}
        <section className="rounded-3xl border border-line bg-surface p-5 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg">
              <span aria-hidden="true">✅</span> Today
            </h2>
            <Link to="/tasks" className="flex items-center gap-1 text-xs text-muted transition hover:text-ink">
              All tasks <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {data.tasks.length === 0 ? (
            <EmptyState text="No tasks for today yet." to="/tasks" search={{ new: "1" }} cta="Add your first task" />
          ) : (
            <ul className="divide-y divide-[color:var(--line)]">
              {data.tasks.slice(0, 6).map((task) => (
                <li key={task.id} className="flex items-center gap-3 py-2.5">
                  <button
                    type="button"
                    aria-label={task.done ? "Mark as not done" : "Mark as done"}
                    onClick={() => onToggleTask?.(task)}
                    className={cn(
                      "grid h-6 w-6 shrink-0 place-items-center rounded-full border transition",
                      task.done ? "border-transparent" : "border-line hover:border-[color:var(--brand)]",
                    )}
                    style={task.done ? { background: "var(--brand)", color: "var(--brand-ink)" } : {}}
                  >
                    {task.done && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                  </button>
                  <span className="min-w-0 flex-1">
                    <span className={cn("block truncate text-sm", task.done && "text-muted line-through")}>{task.title}</span>
                    {task.course_name && <span className="block truncate text-[11px] text-muted">{task.course_name}</span>}
                  </span>
                  {task.priority && (
                    <span
                      className="hidden rounded-full px-2 py-0.5 text-[10px] font-medium text-white sm:block"
                      style={{ background: PRIORITY_TONE[task.priority]?.bg || "var(--muted)" }}
                    >
                      {PRIORITY_TONE[task.priority]?.label}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Habits */}
        <section className="rounded-3xl border border-line bg-surface p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg">
              <span aria-hidden="true">🌱</span> Habits
            </h2>
            <Link to="/habits" className="text-xs text-muted transition hover:text-ink">
              All
            </Link>
          </div>
          {data.habits.length === 0 ? (
            <EmptyState text="No habits yet." to="/habits" search={{ new: "1" }} cta="Plant a habit" />
          ) : (
            <ul className="space-y-2">
              {data.habits.slice(0, 5).map((habit) => (
                <li key={habit.id}>
                  <button
                    type="button"
                    onClick={() => onToggleHabit?.(habit)}
                    className="flex w-full items-center gap-3 rounded-xl border border-line px-3 py-2.5 text-left transition hover:bg-soft"
                  >
                    <Flower open={habit.doneToday ? 1 : 0.18} size={22} />
                    <span className={cn("min-w-0 flex-1 truncate text-sm", habit.doneToday && "text-muted")}>{habit.name}</span>
                    {habit.doneToday && <Check className="h-4 w-4" style={{ color: "var(--brand)" }} />}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Timer */}
        <section className="rounded-3xl border border-line bg-surface p-5">
          <h2 className="mb-3 text-lg">
            <span aria-hidden="true">🎯</span> Focus
          </h2>
          <div className="flex items-center gap-4">
            <ProgressRing
              value={data.focusTarget ? Math.min(100, (data.focusToday / data.focusTarget) * 100) : 0}
              size={76}
              stroke={7}
              tone="var(--gold)"
            >
              <span className="text-[13px] font-semibold">{minutesToLabel(data.focusToday)}</span>
            </ProgressRing>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted">
                {data.focusTarget ? `${minutesToLabel(data.focusTarget)} daily goal` : "Set a daily focus goal"}
              </p>
              <Link
                to="/focus"
                className="mt-2 inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium"
                style={{ background: "var(--brand)", color: "var(--brand-ink)" }}
              >
                <TimerIcon className="h-3.5 w-3.5" />
                Start focus
              </Link>
            </div>
          </div>
        </section>

        {/* Deadlines */}
        <section className="rounded-3xl border border-line bg-surface p-5">
          <h2 className="mb-3 text-lg">
            <span aria-hidden="true">⏰</span> Deadlines
          </h2>
          {data.deadlines.length === 0 ? (
            <p className="text-sm text-muted">Nothing due soon. Enjoy the calm.</p>
          ) : (
            <ul className="space-y-2.5">
              {data.deadlines.slice(0, 4).map((d) => (
                <li key={d.id} className="flex items-start gap-2.5">
                  <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px]">{d.title}</span>
                    <span className="block truncate text-[11px] text-muted">
                      {d.course_name} · {relativeDue(d.due_date)}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Weekly bars */}
        <section className="rounded-3xl border border-line bg-surface p-5">
          <h2 className="mb-1 text-lg">
            <span aria-hidden="true">📊</span> This week
          </h2>
          <p className="mb-4 text-xs text-muted">Focus minutes</p>
          <div className="flex h-24 items-end gap-1.5">
            {data.week.map((w) => (
              <div key={w.iso} className="flex flex-1 flex-col items-center gap-1.5">
                <motion.div
                  className="w-full rounded-md"
                  style={{ background: w.today ? "var(--brand)" : "var(--soft)" }}
                  initial={{ height: 0 }}
                  animate={{ height: `${Math.max(4, (w.minutes / maxMin) * 100)}%` }}
                  transition={{ duration: 0.6, ease: "easeOut" }}
                />
                <span className={cn("text-[10px]", w.today ? "font-semibold text-ink" : "text-muted")}>{w.label}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

function EmptyState({ text, to, search, cta }) {
  return (
    <div className="rounded-2xl border border-dashed border-line px-4 py-6 text-center">
      <p className="text-sm text-muted">{text}</p>
      <Link
        to={to}
        search={search}
        className="mt-3 inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium"
        style={{ background: "var(--brand)", color: "var(--brand-ink)" }}
      >
        <Plus className="h-3.5 w-3.5" />
        {cta}
      </Link>
    </div>
  );
}
