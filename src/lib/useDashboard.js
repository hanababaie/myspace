import { useCallback, useEffect, useState } from "react";
import { localBackend } from "@/api/localClient";
import { addDays, isoDate, startOfDay, todayISO, weekDates, WEEKDAYS, jalaliWeekdayIndex } from "@/lib/jalali";
import { useApp } from "@/lib/AppContext";
import { addPoints, reversePoints } from "@/lib/points";
import { bestStreak } from "@/lib/habits";

export default function useDashboard() {
  const { settings } = useApp();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const today = todayISO();
    const since = isoDate(addDays(startOfDay(new Date()), -370));

    const [tasksPage, habitsPage, logsPage, sessionsPage, itemsPage, balanceRes, earnedRes] = await Promise.all([
      localBackend.entities.Task.filter({}, { sort: "due_date" }),
      localBackend.entities.Habit.filter({}, { limit: 60 }),
      localBackend.entities.HabitLog.filter({ date: { $gte: since } }),
      localBackend.entities.StudySession.filter({ date: { $gte: since } }),
      localBackend.entities.CourseItem.filter({ done: false }, { sort: "due_date", limit: 20 }),
      localBackend.entities.Ledger.aggregate({ sum: ["delta"] }),
      localBackend.entities.Ledger.aggregate({ query: { delta: { $gt: 0 } }, sum: ["delta"] }),
    ]);

    const tasks = tasksPage.items || [];
    const habits = (habitsPage.items || []).filter((h) => !h.archived);
    const logs = logsPage.items || [];
    const sessions = sessionsPage.items || [];

    const todayLogs = new Set(logs.filter((l) => l.date === today).map((l) => l.habit_id));
    const doneToday = tasks.filter((t) => t.done && t.completed_at && isoDate(new Date(t.completed_at)) === today);
    const dueToday = tasks.filter((t) => !t.done && t.due_date && t.due_date <= today);
    const todayTasks = [...dueToday, ...doneToday].sort((a, b) => Number(a.done) - Number(b.done));
    const undated = tasks.filter((t) => !t.done && !t.due_date).slice(0, 3);
    const shownTasks = todayTasks.length ? todayTasks : undated;

    const focusToday = sessions.filter((s) => s.date === today).reduce((a, b) => a + (b.minutes || 0), 0);
    const goalMinutes = settings.goals.daily_minutes || 120;

    const taskPart = todayTasks.length ? (doneToday.length / todayTasks.length) * 45 : 0;
    const habitPart = habits.length ? (habits.filter((h) => todayLogs.has(h.id)).length / habits.length) * 25 : 0;
    const focusPart = Math.min(1, focusToday / goalMinutes) * 30;

    const scores = {};
    const bump = (iso, value) => {
      if (!iso) return;
      scores[iso] = Math.min(1, (scores[iso] || 0) + value);
    };
    logs.forEach((l) => bump(l.date, 0.2));
    sessions.forEach((s) => bump(s.date, Math.min(0.5, (s.minutes || 0) / 120)));
    tasks.forEach((t) => {
      if (t.done && t.completed_at) bump(isoDate(new Date(t.completed_at)), 0.3);
    });

    const week = weekDates(new Date()).map((d) => {
      const iso = isoDate(d);
      return {
        iso,
        label: WEEKDAYS[jalaliWeekdayIndex(d)].charAt(0),
        minutes: sessions.filter((s) => s.date === iso).reduce((a, b) => a + (b.minutes || 0), 0),
        today: iso === today,
      };
    });

    setData({
      tasks: shownTasks,
      tasksDone: doneToday.length,
      habits: habits.map((h) => ({ id: h.id, name: h.name, doneToday: todayLogs.has(h.id) })),
      deadlines: (itemsPage.items || []).filter((i) => i.due_date),
      week,
      scores,
      progress: Math.round(taskPart + habitPart + focusPart),
      points: Math.max(0, Math.round(balanceRes?.rows?.[0]?.sum_delta || 0)),
      totalPoints: Math.round(earnedRes?.rows?.[0]?.sum_delta || 0),
      streak: bestStreak(habits, logs),
      focusToday,
      focusTarget: goalMinutes,
    });
    setLoading(false);
  }, [settings.goals.daily_minutes]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleTask = async (task) => {
    if (task.done) {
      await localBackend.entities.Task.update(task.id, { done: false, completed_at: null });
      await reversePoints(`task:${task.id}`);
    } else {
      await localBackend.entities.Task.update(task.id, { done: true, completed_at: new Date().toISOString() });
      await addPoints({
        delta: 10 + (task.priority === "high" ? 5 : 0),
        kind: "task",
        reason: task.title,
        ref_id: `task:${task.id}`,
      });
    }
    await load();
  };

  const toggleHabit = async (habit) => {
    const today = todayISO();
    const page = await localBackend.entities.HabitLog.filter({ habit_id: habit.id, date: today });
    const existing = page.items?.[0];
    if (existing) {
      await localBackend.entities.HabitLog.delete(existing.id);
      await reversePoints(`habit:${habit.id}:${today}`);
    } else {
      await localBackend.entities.HabitLog.create({ habit_id: habit.id, date: today });
      await addPoints({ delta: 5, kind: "habit", reason: habit.name, ref_id: `habit:${habit.id}:${today}` });
    }
    await load();
  };

  return { data, loading, reload: load, toggleTask, toggleHabit };
}
