import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Bell, Pause, Play, RotateCcw, SkipForward, Timer as TimerIcon } from "lucide-react";
import { localBackend } from "@/api/localClient";
import PageHeader from "@/components/PageHeader";
import Btn from "@/components/Btn";
import ProgressRing from "@/components/ProgressRing";
import { useApp } from "@/lib/AppContext";
import useFocusTimer from "@/lib/useFocusTimer";
import { formatJalali, minutesToLabel, todayISO } from "@/lib/jalali";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/focus")({
  component: FocusPage,
});

const MODES = [
  { id: "focus", label: "Focus" },
  { id: "short", label: "Short break" },
  { id: "long", label: "Long break" },
];

const clock = (sec) => `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;

function FocusPage() {
  const { settings, saveSettings, refreshPoints } = useApp();
  const [tasks, setTasks] = useState([]);
  const [courses, setCourses] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [notify, setNotify] = useState(() => typeof Notification !== "undefined" && Notification.permission === "granted");

  const loadSessions = useCallback(async () => {
    const page = await localBackend.entities.StudySession.filter({ date: todayISO() }, { sort: "-created_date", limit: 30 });
    setSessions(page.items || []);
  }, []);

  const onFinished = useCallback(
    async (result) => {
      await refreshPoints();
      await loadSessions();
      if (result) toast.success(`Session logged · ${minutesToLabel(result.minutes)}`);
    },
    [refreshPoints, loadSessions],
  );

  const timer = useFocusTimer({ durations: settings.timer, onFinished });

  useEffect(() => {
    localBackend.entities.Task.filter({ done: false }, { sort: "due_date", limit: 100 }).then((p) => setTasks(p.items || []));
    localBackend.entities.Course.filter({}, { sort: "name", limit: 50 }).then((page) => setCourses(page.items || []));
    loadSessions();
  }, [loadSessions]);

  const pct = timer.total ? ((timer.total - timer.state.remaining) / timer.total) * 100 : 0;
  const todayMinutes = useMemo(() => sessions.reduce((a, b) => a + (b.minutes || 0), 0), [sessions]);

  const setDuration = async (key, value) => {
    const n = Math.max(1, Math.min(180, Number(value) || 1));
    await saveSettings({ timer: { ...settings.timer, [key]: n } });
  };

  const askPermission = async () => {
    if (typeof Notification === "undefined") {
      toast.error("This browser has no notifications.");
      return;
    }
    const result = await Notification.requestPermission();
    setNotify(result === "granted");
    if (result === "granted") toast.success("Notifications on");
  };

  return (
    <div>
      <PageHeader title="Focus" subtitle="One session at a time. Your timer keeps counting even if you close the tab." />

      <div className="grid gap-5 lg:grid-cols-3">
        <section className="rounded-3xl border border-line bg-surface p-6 lg:col-span-2">
          <div className="mb-5 flex justify-center gap-1.5">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => timer.setMode(m.id)}
                className="h-9 rounded-full border px-3.5 text-[13px] transition"
                style={
                  timer.state.mode === m.id
                    ? { background: "var(--brand)", borderColor: "var(--brand)", color: "var(--brand-ink)", fontWeight: 600 }
                    : { borderColor: "var(--line)", color: "var(--muted)" }
                }
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col items-center">
            <ProgressRing value={pct} size={228} stroke={12} tone={timer.state.mode === "focus" ? "var(--brand)" : "var(--gold)"}>
              <div className="text-center">
                <div className="font-heading text-[46px] font-semibold leading-none tabular-nums">{clock(timer.state.remaining)}</div>
                <div className="mt-1 text-[10px] uppercase tracking-[0.2em] text-muted">
                  {timer.state.running ? "running" : "paused"} · {timer.state.focusCount} today
                </div>
              </div>
            </ProgressRing>

            <div className="mt-6 flex items-center gap-2">
              <Btn variant="outline" size="icon" onClick={timer.reset} aria-label="Reset timer">
                <RotateCcw className="h-4 w-4" />
              </Btn>
              <Btn size="lg" className="min-w-[132px]" onClick={timer.state.running ? timer.pause : timer.start}>
                {timer.state.running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {timer.state.running ? "Pause" : "Start"}
              </Btn>
              <Btn variant="outline" size="icon" onClick={timer.skip} aria-label="Skip to next">
                <SkipForward className="h-4 w-4" />
              </Btn>
            </div>

            <div className="mt-6 grid w-full gap-3 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="focus-task">
                  Working on
                </label>
                <select id="focus-task" className="field" value={timer.state.taskId} onChange={(e) => timer.setTask(e.target.value)}>
                  <option value="">No specific task</option>
                  {tasks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="focus-course">
                  Course
                </label>
                <select id="focus-course" className="field" value={timer.state.courseId} onChange={(e) => timer.setCourse(e.target.value)}>
                  <option value="">No course</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </section>

        <div className="space-y-5">
          <section className="rounded-3xl border border-line bg-surface p-5">
            <h2 className="text-lg">Today</h2>
            <p className="mt-1 text-sm text-muted">{minutesToLabel(todayMinutes)} focused</p>
            {sessions.length === 0 ? (
              <p className="mt-3 text-[13px] text-muted">No sessions yet. The first one is the hardest.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {sessions.slice(0, 6).map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-2 text-[13px]">
                    <span className="flex min-w-0 items-center gap-2">
                      <TimerIcon className="h-3.5 w-3.5 shrink-0 text-muted" />
                      <span className="truncate">{s.course_name || "Focus"}</span>
                    </span>
                    <span className="shrink-0 text-muted">{minutesToLabel(s.minutes)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-3xl border border-line bg-surface p-5">
            <h2 className="text-lg">Timer settings</h2>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {[
                { key: "focus", label: "Focus" },
                { key: "short", label: "Short break" },
                { key: "long", label: "Long break" },
                { key: "longEvery", label: "Long every" },
              ].map((f) => (
                <div key={f.key}>
                  <label className="label" htmlFor={`dur-${f.key}`}>
                    {f.label}
                  </label>
                  <input
                    id={`dur-${f.key}`}
                    type="number"
                    min="1"
                    max="180"
                    className="field"
                    value={settings.timer[f.key]}
                    onChange={(e) => setDuration(f.key, e.target.value)}
                  />
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={askPermission}
              className={cn("mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-line py-2.5 text-[13px] transition hover:bg-soft", notify && "font-medium")}
            >
              <Bell className="h-4 w-4" />
              {notify ? "Notifications are on" : "Enable notifications"}
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
