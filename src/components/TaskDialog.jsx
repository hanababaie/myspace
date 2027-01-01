import { useEffect, useState } from "react";
import Modal from "@/components/Modal";
import Btn from "@/components/Btn";
import DatePickerFa from "@/components/DatePickerFa";

const EMPTY = { title: "", notes: "", priority: "medium", due_date: "", course_id: "", course_name: "" };

export default function TaskDialog({ open, onClose, onSaved, task, courses = [], defaultDue = "" }) {
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(
      task
        ? {
            title: task.title || "",
            notes: task.notes || "",
            priority: task.priority || "medium",
            due_date: task.due_date || "",
            course_id: task.course_id || "",
            course_name: task.course_name || "",
          }
        : { ...EMPTY, due_date: defaultDue },
    );
  }, [open, task, defaultDue]);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const save = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        notes: form.notes,
        priority: form.priority,
        due_date: form.due_date || null,
        course_id: form.course_id || "",
        course_name: form.course_name || "",
      };
      await onSaved(payload, task?.id);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={task ? "Edit task" : "New task"}
      subtitle={task ? "Change anything and save." : "Small steps, planted daily."}
      footer={
        <div className="flex justify-end gap-2">
          <Btn variant="outline" onClick={onClose} type="button">
            Cancel
          </Btn>
          <Btn type="submit" form="task-form" disabled={saving || !form.title.trim()}>
            {saving ? "Saving…" : task ? "Save task" : "Add task"}
          </Btn>
        </div>
      }
    >
      <form id="task-form" onSubmit={save} className="space-y-4">
        <div>
          <label className="label" htmlFor="task-title">
            Task
          </label>
          <input
            id="task-title"
            autoFocus
            className="field"
            value={form.title}
            onChange={(e) => set({ title: e.target.value })}
            placeholder="Read chapter 6"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <span className="label">Priority</span>
            <div className="flex gap-1.5">
              {[
                { id: "low", label: "Low" },
                { id: "medium", label: "Med" },
                { id: "high", label: "High" },
              ].map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => set({ priority: p.id })}
                  className="h-11 flex-1 rounded-xl border text-[13px] transition"
                  style={
                    form.priority === p.id
                      ? { borderColor: "var(--brand)", background: "var(--soft)", color: "var(--brand)", fontWeight: 600 }
                      : { borderColor: "var(--line)", color: "var(--muted)" }
                  }
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <span className="label">Due date</span>
            <DatePickerFa value={form.due_date} onChange={(v) => set({ due_date: v })} />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="task-course">
            Course
          </label>
          <select
            id="task-course"
            className="field"
            value={form.course_id}
            onChange={(e) => {
              const c = courses.find((x) => x.id === e.target.value);
              set({ course_id: e.target.value, course_name: c?.name || "" });
            }}
          >
            <option value="">No course</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="task-notes">
            Notes
          </label>
          <textarea
            id="task-notes"
            className="field h-24 py-2"
            value={form.notes}
            onChange={(e) => set({ notes: e.target.value })}
            placeholder="Anything worth remembering"
          />
        </div>
      </form>
    </Modal>
  );
}
