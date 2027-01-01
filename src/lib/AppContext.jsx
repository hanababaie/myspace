import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { localBackend } from "@/api/localClient";
import { useAuth } from "@/lib/AuthContext";
import { applyPalette } from "@/lib/palettes";
import { getBalance } from "@/lib/points";

export const DEFAULT_SETTINGS = {
  palette: "meadow",
  reduce_motion: false,
  name: "",
  avatar_url: "",
  timer: { focus: 25, short: 5, long: 15, longEvery: 4 },
  goals: { daily_minutes: 120, weekly_minutes: 600, daily_tasks: 3 },
};

const Ctx = createContext(null);

// Remembered in the browser so the chosen theme shows at once, before the account settings load.
const PALETTE_KEY = "myspace-palette";
const cachedPalette = () => {
  try {
    return localStorage.getItem(PALETTE_KEY);
  } catch {
    return null;
  }
};

// One lookup per user at a time, so a first visit cannot create two settings records.
const settingsLoads = new Map();
const loadSettingsRecord = (user) => {
  if (!settingsLoads.has(user.id)) {
    const request = (async () => {
      const page = await localBackend.entities.UserSettings.filter({}, { limit: 1 });
      return page.items?.[0] || localBackend.entities.UserSettings.create({ ...DEFAULT_SETTINGS, name: user.full_name || "" });
    })().finally(() => settingsLoads.delete(user.id));
    settingsLoads.set(user.id, request);
  }
  return settingsLoads.get(user.id);
};

export function AppProvider({ children }) {
  const { user } = useAuth();
  const [record, setRecord] = useState(null);
  const [settings, setSettings] = useState(() => ({ ...DEFAULT_SETTINGS, palette: cachedPalette() || DEFAULT_SETTINGS.palette }));
  const [points, setPoints] = useState(0);
  const [ready, setReady] = useState(false);

  const refreshPoints = useCallback(async () => {
    const balance = await getBalance();
    setPoints(balance);
    return balance;
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!user?.id) return;
      try {
        const rec = await loadSettingsRecord(user);
        if (cancelled) return;
        setRecord(rec);
        setSettings({
          ...DEFAULT_SETTINGS,
          palette: rec.palette || DEFAULT_SETTINGS.palette,
          reduce_motion: !!rec.reduce_motion,
          name: rec.name || user.full_name || "",
          avatar_url: rec.avatar_url || "",
          timer: { ...DEFAULT_SETTINGS.timer, ...(rec.timer || {}) },
          goals: { ...DEFAULT_SETTINGS.goals, ...(rec.goals || {}) },
        });
        await refreshPoints();
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user?.id, refreshPoints]);

  useEffect(() => {
    applyPalette(settings.palette);
    if (ready) {
      try {
        localStorage.setItem(PALETTE_KEY, settings.palette);
      } catch {
        /* storage is blocked: the account copy is still saved */
      }
    }
    document.documentElement.classList.toggle("reduce-motion", !!settings.reduce_motion);
  }, [ready, settings.palette, settings.reduce_motion]);

  const saveSettings = useCallback(
    async (patch) => {
      setSettings((s) => ({
        ...s,
        ...patch,
        timer: { ...s.timer, ...(patch.timer || {}) },
        goals: { ...s.goals, ...(patch.goals || {}) },
      }));
      try {
        let target = record;
        if (!target) {
          const page = await localBackend.entities.UserSettings.filter({}, { limit: 1 });
          target = page.items?.[0] || (await localBackend.entities.UserSettings.create(DEFAULT_SETTINGS));
          setRecord(target);
        }
        await localBackend.entities.UserSettings.update(target.id, patch);
      } catch (err) {
        toast.error("Your setting could not be saved. " + (err.message || ""));
        throw err;
      }
    },
    [record],
  );

  const value = useMemo(
    () => ({ settings, points, setPoints, saveSettings, refreshPoints, ready, record }),
    [settings, points, saveSettings, refreshPoints, ready, record],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp() {
  return (
    useContext(Ctx) || {
      settings: DEFAULT_SETTINGS,
      points: 0,
      setPoints: () => {},
      saveSettings: async () => {},
      refreshPoints: async () => 0,
      ready: false,
      record: null,
    }
  );
}
