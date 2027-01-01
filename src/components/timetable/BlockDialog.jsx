import { useEffect, useState } from "react";
import Modal from "@/components/Modal";
import Btn from "@/components/Btn";
import { WEEKDAYS } from "@/lib/jalali";

const COLORS = ["#1F6F4A", "#8A2F7A", "#0B6E8A", "#F2B233", "#FF7A59", "#3BB7A6"];
const EMPTY = { title: "", weekday: 0, start: "09:00", end: "10:00", location: "", color: COLORS[0] };

export default function BlockDialog({ open, onClose, onSaved, onDelete, block }) {
  const [form, setForm] = useState(EMPTY);

  useEffect(() => {
    if (!open) return;
    setForm(
      block
        ? {
            title: block.title || "",
            weekday: block.weekday ?? 0,
            start: block.start || "09:00",
            end: block.end || "10:00",
            location: block.location || "",
            color: block.color || COLORS[0],
          }
        : EMPTY,
    );
  }, [open, block]);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const save = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    await onSaved({ ...form, title: form.title.trim(), weekday: Number(form.weekday) }, block?.id);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={block ? "Edit block" : "New block"}
      footer={
        <div className="flex items-center justify-between gap-2">
          {block ? (
            <Btn variant="ghost" type="button" onClick={() => onDelete(block)}>
              Delete
            </Btn>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Btn variant="outline" type="button" onClick={onClose}>
              Cancel
            </Btn>
            <Btn type="submit" form="block-form" disabled={!form.title.trim()}>
              Save
            </Btn>
          </div>
        </div>
      }
    >
      <form id="block-form" onSubmit={save} className="space-y-4">
        <div>
          <label className="label" htmlFor="block-title">
            Title
          </label>
          <input id="block-title" autoFocus className="field" value={form.title} onChange={(e) => set({ title: e.target.value })} placeholder="Gym, library, shift…" />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="label" htmlFor="block-day">
              Day
            </label>
            <select id="block-day" className="field" value={form.weekday} onChange={(e) => set({ weekday: Number(e.target.value) })}>
              {WEEKDAYS.map((w, i) => (
                <option key={w} value={i}>
                  {w}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="block-start">
              Start
            </label>
            <input id="block-start" type="time" className="field" value={form.start} onChange={(e) => set({ start: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="block-end">
              End
            </label>
            <input id="block-end" type="time" className="field" value={form.end} onChange={(e) => set({ end: e.target.value })} />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="block-location">
            Place
          </label>
          <input id="block-location" className="field" value={form.location} onChange={(e) => set({ location: e.target.value })} />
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
                className="h-9 w-9 rounded-full border-2"
                style={{ background: c, borderColor: form.color === c ? "var(--ink)" : "transparent" }}
              />
            ))}
          </div>
        </div>
      </form>
    </Modal>
  );
}
