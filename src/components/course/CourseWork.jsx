import { useState } from "react";
import { Check, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import Btn from "@/components/Btn";
import DatePickerFa from "@/components/DatePickerFa";
import { localBackend } from "@/api/localClient";
import { addPoints, reversePoints } from "@/lib/points";
import { formatJalali, relativeDue, todayISO } from "@/lib/jalali";
import { cn } from "@/lib/utils";

export default function CourseWork({ courseId, items, reload }) {
  const [form, setForm] = useState({ title: "", type: "assignment", due_date: "" });
  const [adding, setAdding] = useState(false);

  const add = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    await localBackend.entities.CourseItem.create({
      course_id: courseId,
      title: form.title.trim(),
      type: form.type,
      due_date: form.due_date || null,
      done: false,
    });
    setForm({ title: "", type: form.type, due_date: "" });
    setAdding(false);
    await reload();
  };

  const toggle = async (item) => {
    if (item.done) {
      await localBackend.entities.CourseItem.update(item.id, { done: false });
      await reversePoints(`item:${item.id}`);
    } else {
      await localBackend.entities.CourseItem.update(item.id, { done: true });
      await addPoints({ delta: 15, kind: "course_item", reason: item.title, ref_id: `item:${item.id}` });
      toast.success("+15 points");
    }
    await reload();
  };

  const remove = async (item) => {
    await localBackend.entities.CourseItem.delete(item.id);
    await reversePoints(`item:${item.id}`);
    await reload();
  };

  const sorted = [...items].sort((a, b) => Number(a.done) - Number(b.done) || String(a.due_date || "9999").localeCompare(String(b.due_date || "9999")));

  return (
    <div className="space-y-3">
      {sorted.length === 0 && !adding && <p className="text-sm text-muted">No assignments or exams yet.</p>}

      {sorted.map((item) => (
        <div key={item.id} className="flex items-start gap-3 rounded-xl border border-line bg-surface px-3 py-2.5">
          <button
            type="button"
            onClick={() => toggle(item)}
            aria-label={item.done ? "Mark as not done" : "Mark as done"}
            className={cn("mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border", !item.done && "border-line")}
            style={item.done ? { background: "var(--brand)", borderColor: "var(--brand)", color: "var(--brand-ink)" } : {}}
          >
            {item.done && <Check className="h-3 w-3" strokeWidth={3} />}
          </button>
          <div className="min-w-0 flex-1">
            <p className={cn("text-sm", item.done && "text-muted line-through")}>{item.title}</p>
            <p className="text-[11px] text-muted">
              <span className="uppercase tracking-wide">{item.type}</span>
              {item.due_date ? ` · ${formatJalali(item.due_date)} · ${relativeDue(item.due_date)}` : ""}
            </p>
          </div>
          <button type="button" onClick={() => remove(item)} aria-label="Delete" className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-soft hover:text-ink">
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}

      {adding ? (
        <form onSubmit={add} className="space-y-2 rounded-xl border border-line bg-surface p-3">
          <input autoFocus className="field" placeholder="Title" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
          <div className="grid grid-cols-2 gap-2">
            <select className="field" value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}>
              <option value="assignment">Assignment</option>
              <option value="exam">Exam</option>
            </select>
            <DatePickerFa value={form.due_date} onChange={(v) => setForm((f) => ({ ...f, due_date: v }))} />
          </div>
          <div className="flex justify-end gap-2">
            <Btn variant="outline" size="sm" type="button" onClick={() => setAdding(false)}>
              Cancel
            </Btn>
            <Btn size="sm" type="submit" disabled={!form.title.trim()}>
              Add
            </Btn>
          </div>
        </form>
      ) : (
        <Btn variant="outline" size="sm" onClick={() => setAdding(true)}>
          <Plus className="h-3.5 w-3.5" />
          Add assignment or exam
        </Btn>
      )}
    </div>
  );
}
