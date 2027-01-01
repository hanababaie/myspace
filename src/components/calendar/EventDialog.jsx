import { useEffect, useState } from "react";
import Modal from "@/components/Modal";
import Btn from "@/components/Btn";
import DatePickerFa from "@/components/DatePickerFa";

const COLORS = ["#1F6F4A", "#8A2F7A", "#0B6E8A", "#F2B233", "#FF7A59", "#3BB7A6"];

const EMPTY = { title: "", date: "", start: "", end: "", notes: "", color: COLORS[0] };

export default function EventDialog({ open, onClose, onSaved, onDelete, event, defaultDate }) {
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(
      event
        ? {
            title: event.title || "",
            date: event.date || "",
            start: event.start || "",
            end: event.end || "",
            notes: event.notes || "",
            color: event.color || COLORS[0],
          }
        : { ...EMPTY, date: defaultDate || "" },
    );
  }, [open, event, defaultDate]);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const save = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.date) return;
    setSaving(true);
    try {
      await onSaved({ ...form, title: form.title.trim() }, event?.id);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={event ? "Edit event" : "New event"}
      footer={
        <div className="flex items-center justify-between gap-2">
          {event ? (
            <Btn variant="ghost" type="button" onClick={() => onDelete(event)}>
              Delete
            </Btn>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Btn variant="outline" type="button" onClick={onClose}>
              Cancel
            </Btn>
            <Btn type="submit" form="event-form" disabled={saving || !form.title.trim() || !form.date}>
              {saving ? "Saving…" : "Save"}
            </Btn>
          </div>
        </div>
      }
    >
      <form id="event-form" onSubmit={save} className="space-y-4">
        <div>
          <label className="label" htmlFor="event-title">
            Title
          </label>
          <input id="event-title" autoFocus className="field" value={form.title} onChange={(e) => set({ title: e.target.value })} placeholder="Study group" />
        </div>
        <div>
          <span className="label">Date</span>
          <DatePickerFa value={form.date} onChange={(v) => set({ date: v })} allowClear={false} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="event-start">
              Start
            </label>
            <input id="event-start" type="time" className="field" value={form.start} onChange={(e) => set({ start: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="event-end">
              End
            </label>
            <input id="event-end" type="time" className="field" value={form.end} onChange={(e) => set({ end: e.target.value })} />
          </div>
        </div>
        <div>
          <span className="label">Colour</span>
          <div className="flex gap-2">
            {COLORS.map((c) => (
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
        <div>
          <label className="label" htmlFor="event-notes">
            Notes
          </label>
          <textarea id="event-notes" className="field h-20 py-2" value={form.notes} onChange={(e) => set({ notes: e.target.value })} />
        </div>
      </form>
    </Modal>
  );
}
