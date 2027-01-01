import { useEffect, useState } from "react";
import Modal from "@/components/Modal";
import Btn from "@/components/Btn";
import { WEEKDAYS } from "@/lib/jalali";
import { cn } from "@/lib/utils";

export default function HabitDialog({ open, onClose, onSaved, habit }) {
  const [name, setName] = useState("");
  const [days, setDays] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(habit?.name || "");
    setDays(habit?.days || []);
  }, [open, habit]);

  const toggleDay = (i) => setDays((d) => (d.includes(i) ? d.filter((x) => x !== i) : [...d, i].sort()));

  const save = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await onSaved({ name: name.trim(), days }, habit?.id);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={habit ? "Edit habit" : "New habit"}
      subtitle="Pick the days it belongs to."
      footer={
        <div className="flex justify-end gap-2">
          <Btn variant="outline" type="button" onClick={onClose}>
            Cancel
          </Btn>
          <Btn type="submit" form="habit-form" disabled={saving || !name.trim()}>
            {saving ? "Saving…" : habit ? "Save habit" : "Plant habit"}
          </Btn>
        </div>
      }
    >
      <form id="habit-form" onSubmit={save} className="space-y-4">
        <div>
          <label className="label" htmlFor="habit-name">
            Habit
          </label>
          <input
            id="habit-name"
            autoFocus
            className="field"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Read 20 pages"
          />
        </div>
        <div>
          <span className="label">Days</span>
          <div className="grid grid-cols-7 gap-1.5">
            {WEEKDAYS.map((w, i) => (
              <button
                key={w}
                type="button"
                onClick={() => toggleDay(i)}
                aria-pressed={days.includes(i)}
                className={cn("h-11 rounded-xl border text-[12px] transition", days.includes(i) ? "font-semibold" : "")}
                style={
                  days.includes(i)
                    ? { borderColor: "var(--brand)", background: "var(--soft)", color: "var(--brand)" }
                    : { borderColor: "var(--line)", color: "var(--muted)" }
                }
              >
                {w.charAt(0)}
                <span className="sr-only">{w}</span>
              </button>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-muted">No days selected means every day.</p>
        </div>
      </form>
    </Modal>
  );
}
