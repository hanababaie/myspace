import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Check, Pencil, Plus, Search, Trash2, CalendarDays } from "lucide-react";
import { localBackend } from "@/api/localClient";
import PageHeader from "@/components/PageHeader";
import Btn from "@/components/Btn";
import EmptyState from "@/components/EmptyState";
import TaskDialog from "@/components/TaskDialog";
import { useApp } from "@/lib/AppContext";
import { addPoints, POINTS, reversePoints } from "@/lib/points";
import { formatJalali, relativeDue, todayISO } from "@/lib/jalali";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/tasks")({
  validateSearch: (search) => ({ new: search.new, edit: search.edit }),
  component: TasksPage,
});

const VIEWS = [
  { id: "today", label: "Today" },
  { id: "upcoming", label: "Upcoming" },
  { id: "undated", label: "No date" },
  { id: "done", label: "Done" },
  { id: "all", label: "All open" },
];

const PRIORITY = {
  high: { label: "High", color: "var(--danger)" },
  medium: { label: "Medium", color: "var(--gold)" },
  low: { label: "Low", color: "var(--muted)" },
};

function TasksPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const { refreshPoints } = useApp();
  const [view, setView] = useState("today");
  const [priority, setPriority] = useState("");
  const [term, setTerm] = useState("");
  const [query, setQuery] = useState("");
  const [tasks, setTasks] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState({ open: false, task: null });

  useEffect(() => {
    const t = setTimeout(() => setQuery(term), 300);
    return () => clearTimeout(t);
  }, [term]);

  const load = useCallback(async () => {
    const q = {};
    if (view === "done") q.done = true;
    else q.done = false;
    if (view === "today") q.due_date = { $lte: todayISO() };
    if (view === "upcoming") q.due_date = { $gt: todayISO() };
    if (view === "undated") q.due_date = { $exists: false };
    if (priority) q.priority = priority;
    if (query.trim()) q.title = { $regex: query.trim() };
    const page = await localBackend.entities.Task.filter(q, { sort: "due_date" });
    setTasks(page.items || []);
    setLoading(false);
  }, [view, priority, query]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    localBackend.entities.Course.filter({}, { sort: "name", limit: 50 }).then((page) => setCourses(page.items || []));
  }, []);

  useEffect(() => {
    if (search.new) {
      setDialog({ open: true, task: null });
      navigate({ to: "/tasks", search: {}, replace: true });
    }
  }, [search.new, navigate]);

  const save = async (payload, id) => {
    if (id) await localBackend.entities.Task.update(id, payload);
    else await localBackend.entities.Task.create(payload);
    await load();
  };

  const toggle = async (task) => {
    if (task.done) {
      await localBackend.entities.Task.update(task.id, { done: false, completed_at: null });
      await reversePoints(`task:${task.id}`);
    } else {
      await localBackend.entities.Task.update(task.id, { done: true, completed_at: new Date().toISOString() });
      await addPoints({
        delta: POINTS.task + (task.priority === "high" ? POINTS.taskHigh : 0),
        kind: "task",
        reason: task.title,
        ref_id: `task:${task.id}`,
      });
      toast.success(`+${POINTS.task + (task.priority === "high" ? POINTS.taskHigh : 0)} points`);
    }
    await Promise.all([load(), refreshPoints()]);
  };

  const remove = async (task) => {
    const snapshot = {
      title: task.title,
      notes: task.notes || "",
      priority: task.priority || "medium",
      due_date: task.due_date || null,
      course_id: task.course_id || "",
      course_name: task.course_name || "",
      done: !!task.done,
    };
    await localBackend.entities.Task.delete(task.id);
    await reversePoints(`task:${task.id}`);
    setTasks((list) => list.filter((t) => t.id !== task.id));
    await refreshPoints();
    toast("Task deleted", {
      action: {
        label: "Undo",
        onClick: async () => {
          const created = await localBackend.entities.Task.create(snapshot);
          if (snapshot.done) {
            await addPoints({
              delta: POINTS.task + (snapshot.priority === "high" ? POINTS.taskHigh : 0),
              kind: "task",
              reason: snapshot.title,
              ref_id: `task:${created.id}`,
            });
          }
          await Promise.all([load(), refreshPoints()]);
        },
      },
    });
  };

  const grouped = useMemo(() => {
    if (view !== "all") return [{ label: "", items: tasks }];
    const buckets = { overdue: [], today: [], later: [], undated: [] };
    const today = todayISO();
    tasks.forEach((t) => {
      if (!t.due_date) buckets.undated.push(t);
      else if (t.due_date < today) buckets.overdue.push(t);
      else if (t.due_date === today) buckets.today.push(t);
      else buckets.later.push(t);
    });
    return [
      { label: "Overdue", items: buckets.overdue },
      { label: "Today", items: buckets.today },
      { label: "Later", items: buckets.later },
      { label: "No date", items: buckets.undated },
    ].filter((g) => g.items.length);
  }, [tasks, view]);

  return (
    <div>
      <PageHeader
        title="Tasks"
        subtitle="Everything you're carrying, in one calm list."
        action={
          <Btn onClick={() => setDialog({ open: true, task: null })}>
            <Plus className="h-4 w-4" />
            New task
          </Btn>
        }
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
          {VIEWS.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => setView(v.id)}
              className="h-9 shrink-0 rounded-full border px-3.5 text-[13px] transition"
              style={
                view === v.id
                  ? { background: "var(--brand)", borderColor: "var(--brand)", color: "var(--brand-ink)", fontWeight: 600 }
                  : { borderColor: "var(--line)", color: "var(--muted)" }
              }
            >
              {v.label}
            </button>
          ))}
        </div>
        <div className="flex flex-1 gap-2 sm:justify-end">
          <div className="relative flex-1 sm:max-w-[220px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Search tasks"
              className="field pl-9"
              aria-label="Search tasks"
            />
          </div>
          <select value={priority} onChange={(e) => setPriority(e.target.value)} className="field w-[130px]" aria-label="Filter by priority">
            <option value="">Priority</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="space-y-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-2xl border border-line bg-surface" />
          ))}
        </div>
      ) : tasks.length === 0 ? (
        <EmptyState
          icon={Check}
          title={view === "done" ? "Nothing finished yet" : "No tasks here"}
          text={view === "done" ? "Completed tasks will collect here as you tick them off." : "Add a task and it will show up in this view."}
          action={
            <Btn onClick={() => setDialog({ open: true, task: null })}>
              <Plus className="h-4 w-4" />
              Add a task
            </Btn>
          }
        />
      ) : (
        <div className="space-y-5">
          {grouped.map((group) => (
            <section key={group.label || "all"}>
              {group.label && <h2 className="mb-2 px-1 text-[11px] uppercase tracking-[0.16em] text-muted">{group.label}</h2>}
              <ul className="overflow-hidden rounded-2xl border border-line bg-surface">
                {group.items.map((task) => (
                  <li key={task.id} className="flex items-start gap-3 border-b border-line px-4 py-3 last:border-b-0">
                    <button
                      type="button"
                      onClick={() => toggle(task)}
                      aria-label={task.done ? "Mark as not done" : "Mark as done"}
                      className={cn("mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border transition", !task.done && "border-line hover:border-[color:var(--brand)]")}
                      style={task.done ? { background: "var(--brand)", borderColor: "var(--brand)", color: "var(--brand-ink)" } : {}}
                    >
                      {task.done && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                    </button>

                    <div className="min-w-0 flex-1">
                      <p className={cn("text-sm", task.done && "text-muted line-through")}>{task.title}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-muted">
                        {task.course_name && <span>{task.course_name}</span>}
                        {task.due_date && (
                          <span className="flex items-center gap-1">
                            <CalendarDays className="h-3 w-3" />
                            {formatJalali(task.due_date)} · {relativeDue(task.due_date)}
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          <span className="h-1.5 w-1.5 rounded-full" style={{ background: PRIORITY[task.priority]?.color || "var(--muted)" }} />
                          {PRIORITY[task.priority]?.label || "Medium"}
                        </span>
                      </div>
                      {task.notes && <p className="mt-1.5 line-clamp-2 text-[12px] text-muted">{task.notes}</p>}
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setDialog({ open: true, task })}
                        aria-label="Edit task"
                        className="grid h-9 w-9 place-items-center rounded-lg text-muted transition hover:bg-soft hover:text-ink"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(task)}
                        aria-label="Delete task"
                        className="grid h-9 w-9 place-items-center rounded-lg text-muted transition hover:bg-soft hover:text-ink"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      <TaskDialog
        open={dialog.open}
        task={dialog.task}
        courses={courses}
        defaultDue={view === "today" ? todayISO() : ""}
        onClose={() => setDialog({ open: false, task: null })}
        onSaved={save}
      />
    </div>
  );
}
