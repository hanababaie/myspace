import { useCallback, useEffect, useRef, useState } from "react";
import { localBackend } from "@/api/localClient";
import { addPoints } from "@/lib/points";
import { todayISO } from "@/lib/jalali";

const KEY = "myspace.timer";

const EMPTY = {
  mode: "focus",
  running: false,
  endsAt: 0,
  remaining: 0,
  focusCount: 0,
  taskId: "",
  courseId: "",
};

function readStored() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function writeStored(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
}

function chime() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = 680;
    osc.connect(gain);
    gain.connect(ctx.destination);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.9);
    osc.start();
    osc.stop(ctx.currentTime + 1);
    setTimeout(() => ctx.close?.(), 1400);
  } catch {
    /* ignore */
  }
}

export default function useFocusTimer({ durations, onFinished }) {
  const [state, setState] = useState(EMPTY);
  const [ready, setReady] = useState(false);
  const ref = useRef(EMPTY);
  const finishing = useRef(false);
  const onFinishedRef = useRef(onFinished);
  onFinishedRef.current = onFinished;

  const dur = useCallback(
    (mode) => {
      const minutes = durations?.[mode] || (mode === "focus" ? 25 : mode === "short" ? 5 : 15);
      return minutes * 60;
    },
    [durations],
  );

  // Hydrate once: restore a running timer, or correct it after a reload / sleep.
  useEffect(() => {
    const saved = readStored();
    const next = saved ? { ...EMPTY, ...saved } : { ...EMPTY };
    if (next.running) {
      const left = Math.round((next.endsAt - Date.now()) / 1000);
      next.remaining = Math.max(0, left);
    }
    setState(next);
    ref.current = next;
    setReady(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const update = useCallback((patch) => {
    setState((s) => {
      const next = { ...s, ...patch };
      ref.current = next;
      writeStored(next);
      return next;
    });
  }, []);

  const finish = useCallback(async () => {
    if (finishing.current) return;
    finishing.current = true;
    const s = ref.current;
    const wasFocus = s.mode === "focus";
    const minutes = Math.round(dur("focus") / 60);

    if (wasFocus) {
      const course = s.courseId
        ? await localBackend.entities.Course.get(s.courseId).catch(() => null)
        : null;
      const session = await localBackend.entities.StudySession.create({
        date: todayISO(),
        minutes,
        kind: "focus",
        course_id: s.courseId || "",
        course_name: course?.name || "",
        task_id: s.taskId || "",
      });
      await addPoints({
        delta: Math.max(1, Math.round(minutes / 5)),
        kind: "focus",
        reason: `${minutes} min focus`,
        ref_id: `focus:${session.id}`,
      });
    }

    const nextCount = wasFocus ? s.focusCount + 1 : s.focusCount;
    const every = durations?.longEvery || 4;
    const nextMode = wasFocus ? (nextCount % every === 0 ? "long" : "short") : "focus";
    const next = {
      ...s,
      running: false,
      endsAt: 0,
      mode: nextMode,
      focusCount: nextCount,
      remaining: dur(nextMode),
    };
    setState(next);
    ref.current = next;
    writeStored(next);
    finishing.current = false;

    chime();
    try {
      if (typeof Notification !== "undefined" && Notification.permission === "granted") {
        new Notification(wasFocus ? "Focus session complete" : "Break over", {
          body: wasFocus ? `${minutes} minutes logged. Take a break.` : "Ready for the next round?",
        });
      }
    } catch {
      /* ignore */
    }
    onFinishedRef.current?.(wasFocus ? { minutes } : null);
  }, [dur, durations]);

  // Tick.
  useEffect(() => {
    if (!ready || !state.running) return undefined;
    const id = setInterval(() => {
      const left = Math.max(0, Math.round((ref.current.endsAt - Date.now()) / 1000));
      if (left <= 0) finish();
      else if (left !== ref.current.remaining) update({ remaining: left });
    }, 500);
    return () => clearInterval(id);
  }, [ready, state.running, finish, update]);

  // Idle timer follows the configured durations.
  useEffect(() => {
    if (!ready) return;
    if (!state.running && state.remaining === 0) update({ remaining: dur(state.mode) });
  }, [ready, state.running, state.remaining, state.mode, dur, update]);

  const start = () => {
    if (state.running) return;
    const remaining = state.remaining > 0 ? state.remaining : dur(state.mode);
    update({ running: true, endsAt: Date.now() + remaining * 1000, remaining });
  };

  const pause = () => {
    const remaining = Math.max(0, Math.round((ref.current.endsAt - Date.now()) / 1000));
    update({ running: false, endsAt: 0, remaining });
  };

  const reset = () => update({ running: false, endsAt: 0, remaining: dur(state.mode) });

  const skip = () => {
    const every = durations?.longEvery || 4;
    const nextMode = state.mode === "focus" ? ((state.focusCount + 1) % every === 0 ? "long" : "short") : "focus";
    update({ running: false, endsAt: 0, mode: nextMode, remaining: dur(nextMode) });
  };

  const setMode = (mode) => update({ running: false, endsAt: 0, mode, remaining: dur(mode) });

  return {
    state,
    ready,
    start,
    pause,
    reset,
    skip,
    setMode,
    setTask: (taskId) => update({ taskId }),
    setCourse: (courseId) => update({ courseId }),
    total: dur(state.mode),
  };
}
