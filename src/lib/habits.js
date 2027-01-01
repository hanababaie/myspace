import { addDays, isoDate, jalaliWeekdayIndex, startOfDay, todayISO } from "@/lib/jalali";

export function isScheduled(habit, date) {
  const days = habit?.days || [];
  if (!days.length) return true;
  return days.includes(jalaliWeekdayIndex(date));
}

export function habitStreak(habit, logSet) {
  let streak = 0;
  let d = startOfDay(new Date());
  if (isScheduled(habit, d) && !logSet.has(isoDate(d))) d = addDays(d, -1);
  for (let i = 0; i < 730; i += 1) {
    if (isScheduled(habit, d)) {
      if (logSet.has(isoDate(d))) streak += 1;
      else break;
    }
    d = addDays(d, -1);
  }
  return streak;
}

export function habitRate(habit, logSet, days = 30) {
  let due = 0;
  let done = 0;
  let d = startOfDay(new Date());
  for (let i = 0; i < days; i += 1) {
    if (isScheduled(habit, d)) {
      due += 1;
      if (logSet.has(isoDate(d))) done += 1;
    }
    d = addDays(d, -1);
  }
  return due ? done / due : 0;
}

export function bestStreak(habits, logs) {
  const byHabit = new Map();
  logs.forEach((log) => {
    if (!byHabit.has(log.habit_id)) byHabit.set(log.habit_id, new Set());
    byHabit.get(log.habit_id).add(log.date);
  });
  return habits.reduce((best, habit) => Math.max(best, habitStreak(habit, byHabit.get(habit.id) || new Set())), 0);
}

export const todayKey = () => todayISO();
