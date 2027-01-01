import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import Btn from "@/components/Btn";
import { WEEKDAYS } from "@/lib/jalali";

const blank = { weekday: 0, start: "09:00", end: "10:30", location: "" };

export default function CourseSchedule({ course, onSave }) {
  const [rows, setRows] = useState(course.schedule || []);
  const [dirty, setDirty] = useState(false);

  const update = (index, patch) => {
    setRows((r) => r.map((row, i) => (i === index ? { ...row, ...patch } : row)));
    setDirty(true);
  };

  const add = () => {
    setRows((r) => [...r, { ...blank }]);
    setDirty(true);
  };

  const remove = (index) => {
    setRows((r) => r.filter((_, i) => i !== index));
    setDirty(true);
  };

  const save = async () => {
    await onSave({ schedule: rows });
    setDirty(false);
  };

  return (
    <div className="space-y-3">
      {rows.length === 0 && <p className="text-sm text-muted">No class times yet.</p>}

      {rows.map((row, i) => (
        <div key={i} className="grid grid-cols-2 gap-2 rounded-xl border border-line bg-surface p-3 sm:grid-cols-[1fr_auto_auto_1.2fr_auto]">
          <select className="field" value={row.weekday} onChange={(e) => update(i, { weekday: Number(e.target.value) })} aria-label="Weekday">
            {WEEKDAYS.map((w, wi) => (
              <option key={w} value={wi}>
                {w}
              </option>
            ))}
          </select>
          <input type="time" className="field" value={row.start} onChange={(e) => update(i, { start: e.target.value })} aria-label="Start time" />
          <input type="time" className="field" value={row.end} onChange={(e) => update(i, { end: e.target.value })} aria-label="End time" />
          <input className="field" placeholder="Room / link" value={row.location} onChange={(e) => update(i, { location: e.target.value })} />
          <button type="button" onClick={() => remove(i)} aria-label="Remove class time" className="grid h-11 w-11 place-items-center rounded-xl border border-line text-muted hover:bg-soft hover:text-ink">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ))}

      <div className="flex items-center gap-2">
        <Btn variant="outline" size="sm" onClick={add}>
          <Plus className="h-3.5 w-3.5" />
          Add class time
        </Btn>
        {dirty && (
          <Btn size="sm" onClick={save}>
            Save schedule
          </Btn>
        )}
      </div>
    </div>
  );
}
