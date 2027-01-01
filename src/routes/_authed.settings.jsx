import { useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Check, Copy, Download, LogOut, Palette, Trash2, Upload, User } from "lucide-react";
import { localBackend } from "@/api/localClient";
import PageHeader from "@/components/PageHeader";
import Btn from "@/components/Btn";
import { useApp } from "@/lib/AppContext";
import { useAuth } from "@/lib/AuthContext";
import { PALETTES } from "@/lib/palettes";
import { isoDate } from "@/lib/jalali";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/settings")({
  component: SettingsPage,
});

const ENTITY_KEYS = [
  // Parents come before the records that point to them (used by import).
  "Course",
  "Task",
  "Habit",
  "HabitLog",
  "CourseItem",
  "CourseNote",
  "Source",
  "Flashcard",
  "StudySession",
  "JournalEntry",
  "Event",
  "Block",
  "Reward",
  "Redemption",
  "Ledger",
];

const SYSTEM_FIELDS = ["id", "created_date", "updated_date", "created_by_id", "created_by"];

const stripSystem = (record) => {
  const clean = { ...record };
  SYSTEM_FIELDS.forEach((k) => delete clean[k]);
  return clean;
};

const LEGACY_SNIPPET = `// Paste this in your old app's browser console to download a JSON export
const keys = ["tasks", "habits", "coursesList", "reward_list", "rewards", "pictures"];
const data = {};
keys.forEach((k) => {
  const raw = localStorage.getItem(k);
  if (raw !== null) {
    try { data[k] = JSON.parse(raw); } catch (e) { data[k] = raw; }
  }
});
const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
const a = document.createElement("a");
a.href = URL.createObjectURL(blob);
a.download = "my-old-data.json";
a.click();`;

function SettingsPage() {
  const { settings, saveSettings, refreshPoints } = useApp();
  const { user, logout } = useAuth();
  const [name, setName] = useState(settings.name || "");
  const [busy, setBusy] = useState("");
  const [copied, setCopied] = useState(false);
  const avatarRef = useRef(null);
  const importRef = useRef(null);
  const legacyRef = useRef(null);

  const saveName = async () => {
    await saveSettings({ name: name.trim() });
    toast.success("Name saved");
  };

  const uploadAvatar = async (file) => {
    if (!file) return;
    setBusy("avatar");
    try {
      const { file_url } = await localBackend.integrations.Core.UploadPublicFile({ file });
      await saveSettings({ avatar_url: file_url });
      toast.success("Photo updated");
    } catch {
      toast.error("Could not upload that image.");
    } finally {
      setBusy("");
    }
  };

  const exportData = async () => {
    setBusy("export");
    try {
      const out = { app: "My Space", exported_at: new Date().toISOString() };
      for (const key of ENTITY_KEYS) {
        const page = await localBackend.entities[key].filter({});
        out[key] = page.items || []; // ids are kept so import can reconnect links
      }
      const blob = new Blob([JSON.stringify(out, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `my-space-${isoDate(new Date())}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Export downloaded");
    } finally {
      setBusy("");
    }
  };

  const importJson = async (file) => {
    if (!file) return;
    setBusy("import");
    try {
      const json = JSON.parse(await file.text());
      let count = 0;
      const newIds = new Map(); // old id -> new id
      const relink = (v) => (typeof v === "string" ? v.replace(/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/gi, (id) => newIds.get(id) || id) : v);
      for (const key of ENTITY_KEYS) {
        const rows = json[key];
        if (!Array.isArray(rows) || rows.length === 0) continue;
        const cleaned = rows.map((row) => Object.fromEntries(Object.entries(stripSystem(row)).map(([k, v]) => [k, relink(v)])));
        const { items } = await localBackend.entities[key].bulkCreate(cleaned);
        rows.forEach((row, i) => row.id && newIds.set(row.id, items[i].id));
        count += cleaned.length;
      }
      await refreshPoints();
      toast.success(`Imported ${count} records`);
    } catch {
      toast.error("That file could not be read.");
    } finally {
      setBusy("");
      if (importRef.current) importRef.current.value = "";
    }
  };

  const importLegacy = async (file) => {
    if (!file) return;
    setBusy("legacy");
    try {
      const json = JSON.parse(await file.text());
      let count = 0;

      const legacyTasks = json.tasks || [];
      if (Array.isArray(legacyTasks) && legacyTasks.length) {
        const rows = legacyTasks.map((t) => ({
          title: t.title || t.text || t.name || "Imported task",
          done: !!(t.done || t.completed),
          priority: ["low", "medium", "high"].includes(t.priority) ? t.priority : "medium",
          due_date: t.due_date || t.due || t.date || null,
          course_name: t.course || t.course_name || "",
          notes: t.notes || "",
          completed_at: t.done || t.completed ? new Date().toISOString() : null,
        }));
        await localBackend.entities.Task.bulkCreate(rows);
        count += rows.length;
      }

      const legacyCourses = json.coursesList || json.courses || [];
      const courseIdByName = new Map();
      if (Array.isArray(legacyCourses) && legacyCourses.length) {
        const rows = legacyCourses.map((c) => ({
          name: c.name || c.title || "Imported course",
          code: c.code || "",
          instructor: c.instructor || c.teacher || "",
          color: c.color || "#1F6F4A",
          credits: Number(c.credits) || 0,
        }));
        const { items: created } = await localBackend.entities.Course.bulkCreate(rows);
        (created || []).forEach((c) => courseIdByName.set(c.name, c.id));
        count += rows.length;
      }

      const legacyHabits = json.habits || [];
      if (Array.isArray(legacyHabits) && legacyHabits.length) {
        const rows = legacyHabits.map((h) => ({
          name: h.name || h.title || "Imported habit",
          days: Array.isArray(h.days) ? h.days : Array.isArray(h.weekdays) ? h.weekdays : [],
        }));
        const { items: created } = await localBackend.entities.Habit.bulkCreate(rows);
        count += rows.length;

        const logs = [];
        (legacyHabits || []).forEach((h, i) => {
          const history = h.history || h.logs || [];
          const habitId = created?.[i]?.id;
          if (!habitId || !Array.isArray(history)) return;
          history.forEach((d) => {
            const iso = String(d).slice(0, 10);
            if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) logs.push({ habit_id: habitId, date: iso });
          });
        });
        if (logs.length) {
          await localBackend.entities.HabitLog.bulkCreate(logs);
          count += logs.length;
        }
      }

      const legacyRewards = json.reward_list || json.rewards || [];
      if (Array.isArray(legacyRewards) && legacyRewards.length) {
        const rows = legacyRewards.map((r) => ({
          title: r.title || r.name || "Imported reward",
          category: r.category || "Imported",
          cost: Math.max(1, Number(r.cost || r.price || r.points) || 50),
        }));
        await localBackend.entities.Reward.bulkCreate(rows);
        count += rows.length;
      }

      const picture = json.pictures;
      if (typeof picture === "string" && picture.startsWith("http")) {
        await saveSettings({ avatar_url: picture });
      }

      await refreshPoints();
      toast.success(`Imported ${count} records`);
    } catch {
      toast.error("That file could not be read.");
    } finally {
      setBusy("");
      if (legacyRef.current) legacyRef.current.value = "";
    }
  };

  const eraseAll = async () => {
    if (!window.confirm("Delete every task, habit, course, session and point in your account? This cannot be undone.")) return;
    setBusy("erase");
    try {
      for (const key of ENTITY_KEYS) {
        await localBackend.entities[key].deleteMany({});
      }
      await refreshPoints();
      toast.success("Your data has been cleared");
    } finally {
      setBusy("");
    }
  };

  const copySnippet = async () => {
    try {
      await navigator.clipboard.writeText(LEGACY_SNIPPET);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Copy failed — select the text instead.");
    }
  };

  return (
    <div>
      <PageHeader title="Profile & settings" subtitle="How My Space looks, feels and keeps your data." />

      <div className="space-y-4">
        <section className="rounded-2xl border border-line bg-surface p-5">
          <h2 className="mb-4 flex items-center gap-2 text-lg">
            <User className="h-4 w-4 text-muted" />
            Profile
          </h2>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => avatarRef.current?.click()}
              className="relative grid h-16 w-16 place-items-center overflow-hidden rounded-full text-lg font-semibold"
              style={{ background: "var(--soft)", color: "var(--brand)" }}
              aria-label="Change photo"
            >
              {settings.avatar_url ? (
                <img src={settings.avatar_url} alt="" className="h-16 w-16 object-cover" />
              ) : (
                (settings.name || user?.full_name || "M").trim().charAt(0).toUpperCase()
              )}
              {busy === "avatar" && <span className="absolute inset-0 grid place-items-center bg-black/40 text-[10px] text-white">…</span>}
            </button>
            <input ref={avatarRef} type="file" accept="image/*" className="hidden" onChange={(e) => uploadAvatar(e.target.files?.[0])} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] text-muted">{user?.email}</p>
              <p className="text-[11px] text-muted">Photos are stored publicly — anyone with the link can open them.</p>
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label className="label" htmlFor="profile-name">
                Display name
              </label>
              <input id="profile-name" className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
            </div>
            <Btn onClick={saveName} disabled={name.trim() === (settings.name || "")}>
              Save name
            </Btn>
          </div>
        </section>

        <section className="rounded-2xl border border-line bg-surface p-5">
          <h2 className="mb-1 flex items-center gap-2 text-lg">
            <Palette className="h-4 w-4 text-muted" />
            Palette
          </h2>
          <p className="mb-3 text-[12px] text-muted">Every palette is checked for readable contrast.</p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {PALETTES.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => saveSettings({ palette: p.id })}
                className={cn("rounded-xl border p-3 text-left transition", settings.palette === p.id ? "" : "hover:bg-soft")}
                style={{ borderColor: settings.palette === p.id ? "var(--brand)" : "var(--line)" }}
              >
                <span className="flex gap-1.5">
                  <span className="h-6 w-6 rounded-full border border-black/10" style={{ background: p.bg }} />
                  <span className="h-6 w-6 rounded-full" style={{ background: p.primary }} />
                  <span className="h-6 w-6 rounded-full" style={{ background: p.accent }} />
                </span>
                <span className="mt-2 block text-[13px] font-medium">{p.name}</span>
                <span className="block text-[11px] text-muted">{p.note}</span>
              </button>
            ))}
          </div>

          <div className="mt-4 flex items-center justify-between rounded-xl border border-line px-3 py-2.5">
            <div>
              <p className="text-[13px] font-medium">Reduce motion</p>
              <p className="text-[11px] text-muted">Turn off animations and transitions.</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={!!settings.reduce_motion}
              onClick={() => saveSettings({ reduce_motion: !settings.reduce_motion })}
              className="relative h-6 w-11 rounded-full transition"
              style={{ background: settings.reduce_motion ? "var(--brand)" : "var(--line)" }}
            >
              <span
                className="absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all"
                style={{ left: settings.reduce_motion ? 22 : 2 }}
              />
            </button>
          </div>
        </section>

        <section className="rounded-2xl border border-line bg-surface p-5">
          <h2 className="mb-3 text-lg">Timer defaults</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { key: "focus", label: "Focus (min)" },
              { key: "short", label: "Short break" },
              { key: "long", label: "Long break" },
              { key: "longEvery", label: "Long every" },
            ].map((f) => (
              <div key={f.key}>
                <label className="label" htmlFor={`timer-${f.key}`}>
                  {f.label}
                </label>
                <input
                  id={`timer-${f.key}`}
                  type="number"
                  min="1"
                  max="180"
                  className="field"
                  value={settings.timer[f.key]}
                  onChange={(e) => saveSettings({ timer: { ...settings.timer, [f.key]: Math.max(1, Number(e.target.value) || 1) } })}
                />
              </div>
            ))}
          </div>

          <h2 className="mb-3 mt-5 text-lg">Goals</h2>
          <div className="grid grid-cols-3 gap-3">
            {[
              { key: "daily_minutes", label: "Daily minutes" },
              { key: "weekly_minutes", label: "Weekly minutes" },
              { key: "daily_tasks", label: "Tasks per day" },
            ].map((f) => (
              <div key={f.key}>
                <label className="label" htmlFor={`goal-${f.key}`}>
                  {f.label}
                </label>
                <input
                  id={`goal-${f.key}`}
                  type="number"
                  min="0"
                  className="field"
                  value={settings.goals[f.key]}
                  onChange={(e) => saveSettings({ goals: { ...settings.goals, [f.key]: Math.max(0, Number(e.target.value) || 0) } })}
                />
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-line bg-surface p-5">
          <h2 className="mb-3 text-lg">Your data</h2>
          <div className="flex flex-wrap gap-2">
            <Btn variant="outline" onClick={exportData} disabled={busy === "export"}>
              <Download className="h-4 w-4" />
              {busy === "export" ? "Preparing…" : "Export JSON"}
            </Btn>
            <Btn variant="outline" onClick={() => importRef.current?.click()} disabled={busy === "import"}>
              <Upload className="h-4 w-4" />
              Import JSON
            </Btn>
            <input ref={importRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => importJson(e.target.files?.[0])} />
            <Btn variant="outline" onClick={() => legacyRef.current?.click()} disabled={busy === "legacy"}>
              <Upload className="h-4 w-4" />
              Import old app data
            </Btn>
            <input ref={legacyRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => importLegacy(e.target.files?.[0])} />
          </div>

          <div className="mt-4 rounded-xl border border-line p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-[12px] font-medium">Need a JSON export from your old app?</p>
              <button type="button" onClick={copySnippet} className="flex shrink-0 items-center gap-1 text-[11px] font-medium" style={{ color: "var(--brand)" }}>
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Copied" : "Copy snippet"}
              </button>
            </div>
            <pre className="max-h-40 overflow-auto rounded-lg p-2 text-[10.5px] leading-relaxed" style={{ background: "var(--soft)" }}>
              {LEGACY_SNIPPET}
            </pre>
            <p className="mt-1.5 text-[11px] text-muted">
              Paste it into the console of your old app, save the downloaded file, then use “Import old app data”. Keys read: tasks, habits, coursesList,
              reward_list, rewards, pictures.
            </p>
          </div>
        </section>

        <section className="rounded-2xl border p-5" style={{ borderColor: "var(--line)", background: "var(--surface)" }}>
          <h2 className="mb-1 flex items-center gap-2 text-lg">
            <Trash2 className="h-4 w-4" style={{ color: "var(--danger)" }} />
            Danger zone
          </h2>
          <p className="mb-3 text-[12px] text-muted">
            Erase every task, habit, course, session and point in your account. Your login itself stays with your account.
          </p>
          <div className="flex flex-wrap gap-2">
            <Btn variant="danger" onClick={eraseAll} disabled={busy === "erase"}>
              {busy === "erase" ? "Clearing…" : "Erase all my data"}
            </Btn>
            <Btn variant="outline" onClick={() => logout()}>
              <LogOut className="h-4 w-4" />
              Sign out
            </Btn>
          </div>
        </section>
      </div>
    </div>
  );
}
