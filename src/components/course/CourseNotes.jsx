import { useEffect, useRef, useState } from "react";
import { Bold, Italic, List, ListOrdered, Plus, Trash2, Underline } from "lucide-react";
import { toast } from "sonner";
import { localBackend } from "@/api/localClient";
import { cn } from "@/lib/utils";

function NoteEditor({ note, onSave }) {
  const ref = useRef(null);
  const timer = useRef(null);
  const pending = useRef(null);
  const [status, setStatus] = useState("saved");

  const flush = async () => {
    clearTimeout(timer.current);
    const html = pending.current;
    if (html === null) return;
    pending.current = null;
    setStatus("saving");
    try {
      await onSave({ html });
      setStatus(pending.current === null ? "saved" : "typing");
    } catch {
      pending.current ??= html;
      setStatus("error");
    }
  };
  const flushRef = useRef(flush);
  flushRef.current = flush;

  useEffect(() => {
    ref.current.innerHTML = note.html || "";
    // Save anything still waiting when switching notes or leaving the page.
    return () => flushRef.current();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleInput = () => {
    setStatus("typing");
    pending.current = ref.current.innerHTML;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => flushRef.current(), 900);
  };

  const cmd = (name, value) => {
    ref.current?.focus();
    document.execCommand(name, false, value);
    handleInput();
  };

  const tools = [
    { icon: Bold, label: "Bold", run: () => cmd("bold") },
    { icon: Italic, label: "Italic", run: () => cmd("italic") },
    { icon: Underline, label: "Underline", run: () => cmd("underline") },
    { icon: List, label: "Bullet list", run: () => cmd("insertUnorderedList") },
    { icon: ListOrdered, label: "Numbered list", run: () => cmd("insertOrderedList") },
  ];

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface">
      <div className="flex items-center gap-1 border-b border-line px-2 py-1.5">
        {tools.map((t) => (
          <button
            key={t.label}
            type="button"
            onClick={t.run}
            aria-label={t.label}
            className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-soft hover:text-ink"
          >
            <t.icon className="h-4 w-4" />
          </button>
        ))}
        <span className={cn("ml-auto pr-2 text-[11px]", status === "saved" ? "text-muted" : "text-[color:var(--brand)]")}>
          {status === "saved" ? "Saved" : status === "saving" ? "Saving…" : status === "error" ? "Not saved" : "Editing…"}
        </span>
      </div>
      <div
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        onInput={handleInput}
        role="textbox"
        aria-multiline="true"
        aria-label="Course notes"
        className="min-h-[220px] px-4 py-3 text-sm leading-relaxed outline-none [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5"
        data-placeholder="Start typing your notes…"
      />
    </div>
  );
}

// Courses used to hold a single note; move it into the list once.
const loading = new Map();
const loadNotes = (course) => {
  if (!loading.has(course.id)) {
    const request = (async () => {
      const { items } = await localBackend.entities.CourseNote.filter({ course_id: course.id });
      const current = await localBackend.entities.Course.get(course.id);
      if (current?.notes_html) {
        if (!items.some((n) => n.html === current.notes_html)) {
          items.push(await localBackend.entities.CourseNote.create({ course_id: course.id, title: "My notes", html: current.notes_html }));
        }
        await localBackend.entities.Course.update(course.id, { notes_html: "" });
      }
      return items;
    })().finally(() => loading.delete(course.id));
    loading.set(course.id, request);
  }
  return loading.get(course.id);
};

export default function CourseNotes({ course }) {
  const [notes, setNotes] = useState(null);
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    loadNotes(course).then(
      (items) => {
        if (cancelled) return;
        setNotes(items);
        setSelected(items[0]?.id ?? null);
      },
      (err) => !cancelled && setError(err.message || "Could not load notes."),
    );
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [course.id]);

  const patch = (id, values) => setNotes((list) => list.map((n) => (n.id === id ? { ...n, ...values } : n)));
  const save = async (id, values) => {
    patch(id, values);
    await localBackend.entities.CourseNote.update(id, values);
  };

  const add = async () => {
    try {
      const note = await localBackend.entities.CourseNote.create({ course_id: course.id, title: `Note ${notes.length + 1}`, html: "" });
      setNotes((list) => [...list, note]);
      setSelected(note.id);
    } catch {
      toast.error("Could not create the note.");
    }
  };

  const remove = async (note) => {
    if (!window.confirm(`Delete "${note.title || "Untitled"}"?`)) return;
    try {
      await localBackend.entities.CourseNote.delete(note.id);
      const rest = notes.filter((n) => n.id !== note.id);
      setNotes(rest);
      setSelected(rest[0]?.id ?? null);
    } catch {
      toast.error("Could not delete the note.");
    }
  };

  if (error) return <p className="text-sm text-muted">{error}</p>;
  if (!notes) return <p className="text-sm text-muted">Loading notes…</p>;
  const note = notes.find((n) => n.id === selected);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {notes.map((n) => (
          <button
            key={n.id}
            type="button"
            onClick={() => setSelected(n.id)}
            aria-pressed={n.id === selected}
            className={cn("max-w-[200px] truncate rounded-xl border border-line px-3 py-1.5 text-sm", n.id === selected ? "bg-soft font-medium text-ink" : "text-muted")}
          >
            {n.title || "Untitled"}
          </button>
        ))}
        <button type="button" onClick={add} className="flex items-center gap-1 rounded-xl border border-dashed border-line px-3 py-1.5 text-sm text-muted hover:text-ink">
          <Plus className="h-4 w-4" />
          New note
        </button>
      </div>
      {note && (
        <>
          <div className="flex items-center gap-2">
            <input
              key={note.id}
              defaultValue={note.title}
              onBlur={(e) => e.target.value !== note.title && save(note.id, { title: e.target.value }).catch(() => toast.error("Could not rename the note."))}
              aria-label="Note title"
              className="min-w-0 flex-1 rounded-xl border border-line bg-surface px-3 py-2 text-sm font-medium outline-none"
            />
            <button type="button" onClick={() => remove(note)} aria-label="Delete note" className="grid h-9 w-9 place-items-center rounded-xl text-muted hover:text-ink">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
          <NoteEditor key={note.id} note={note} onSave={(values) => save(note.id, values)} />
        </>
      )}
    </div>
  );
}
