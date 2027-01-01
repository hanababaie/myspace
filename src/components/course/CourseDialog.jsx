import { useEffect, useState } from "react";
import Modal from "@/components/Modal";
import Btn from "@/components/Btn";

export const COURSE_COLORS = ["#1F6F4A", "#8A2F7A", "#0B6E8A", "#F2B233", "#FF7A59", "#3BB7A6"];

const EMPTY = { name: "", code: "", instructor: "", color: COURSE_COLORS[0], credits: 3 };

export default function CourseDialog({ open, onClose, onSaved, course }) {
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(
      course
        ? {
            name: course.name || "",
            code: course.code || "",
            instructor: course.instructor || "",
            color: course.color || COURSE_COLORS[0],
            credits: course.credits ?? 3,
          }
        : EMPTY,
    );
  }, [open, course]);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const save = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      await onSaved({ ...form, name: form.name.trim(), credits: Number(form.credits) || 0 }, course?.id);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={course ? "Edit course" : "New course"}
      footer={
        <div className="flex justify-end gap-2">
          <Btn variant="outline" type="button" onClick={onClose}>
            Cancel
          </Btn>
          <Btn type="submit" form="course-form" disabled={saving || !form.name.trim()}>
            {saving ? "Saving…" : course ? "Save course" : "Add course"}
          </Btn>
        </div>
      }
    >
      <form id="course-form" onSubmit={save} className="space-y-4">
        <div>
          <label className="label" htmlFor="course-name">
            Course name
          </label>
          <input id="course-name" autoFocus className="field" value={form.name} onChange={(e) => set({ name: e.target.value })} placeholder="Organic Chemistry" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="course-code">
              Code
            </label>
            <input id="course-code" className="field" value={form.code} onChange={(e) => set({ code: e.target.value })} placeholder="CHEM 201" />
          </div>
          <div>
            <label className="label" htmlFor="course-credits">
              Credits
            </label>
            <input id="course-credits" type="number" min="0" className="field" value={form.credits} onChange={(e) => set({ credits: e.target.value })} />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="course-instructor">
            Instructor
          </label>
          <input id="course-instructor" className="field" value={form.instructor} onChange={(e) => set({ instructor: e.target.value })} placeholder="Dr. Ahmadi" />
        </div>
        <div>
          <span className="label">Colour</span>
          <div className="flex gap-2">
            {COURSE_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`Colour ${c}`}
                onClick={() => set({ color: c })}
                className="h-9 w-9 rounded-full border-2 transition"
                style={{ background: c, borderColor: form.color === c ? "var(--ink)" : "transparent" }}
              />
            ))}
          </div>
        </div>
      </form>
    </Modal>
  );
}
