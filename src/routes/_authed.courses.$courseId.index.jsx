import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CalendarDays, ClipboardList, Clock, FolderOpen, Layers, NotebookPen } from "lucide-react";
import { useCourse } from "@/components/course/CourseContext";
import { formatJalali, minutesToLabel, relativeDue, WEEKDAYS } from "@/lib/jalali";

export const Route = createFileRoute("/_authed/courses/$courseId/")({
  component: CourseOverview,
});

const SECTIONS = [
  { to: "/courses/$courseId/notes", label: "Notes", text: "Write and edit", icon: NotebookPen },
  { to: "/courses/$courseId/work", label: "Work", text: "Assignments & exams", icon: ClipboardList },
  { to: "/courses/$courseId/schedule", label: "Classes", text: "Weekly class times", icon: CalendarDays },
  { to: "/courses/$courseId/sources", label: "Sources", text: "Files and links", icon: FolderOpen },
  { to: "/courses/$courseId/flashcards", label: "Flashcards", text: "Review your deck", icon: Layers },
  { to: "/courses/$courseId/study", label: "Study time", text: "Log minutes", icon: Clock },
];

function CourseOverview() {
  const { course, items, sessions } = useCourse();
  const params = { courseId: course.id };

  const open = items
    .filter((item) => !item.done)
    .sort((a, b) => String(a.due_date || "9999").localeCompare(String(b.due_date || "9999")))
    .slice(0, 5);
  const classes = course.schedule || [];
  const recent = sessions.slice(0, 5);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {SECTIONS.map((section) => (
          <Link
            key={section.label}
            to={section.to}
            params={params}
            className="rounded-2xl border border-line bg-surface p-3 transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <span className="grid h-8 w-8 place-items-center rounded-xl" style={{ background: "var(--soft)", color: "var(--brand)" }}>
              <section.icon className="h-4 w-4" />
            </span>
            <p className="mt-2 text-[13px] font-medium">{section.label}</p>
            <p className="text-[11px] text-muted">{section.text}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-line bg-surface p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[15px]">Upcoming work</h2>
            <Link
              to="/courses/$courseId/work"
              params={params}
              className="flex items-center gap-1 text-[11px] font-medium"
              style={{ color: "var(--brand)" }}
            >
              Open
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          {open.length === 0 ? (
            <p className="text-[13px] text-muted">Nothing open — enjoy the quiet.</p>
          ) : (
            <ul className="space-y-2">
              {open.map((item) => (
                <li key={item.id} className="flex items-start justify-between gap-3 rounded-xl border border-line px-3 py-2">
                  <div className="min-w-0">
                    <p className="truncate text-[13px]">{item.title}</p>
                    <p className="text-[10px] uppercase tracking-wide text-muted">{item.type}</p>
                  </div>
                  <span className="shrink-0 text-[11px] text-muted">
                    {item.due_date ? `${formatJalali(item.due_date)} · ${relativeDue(item.due_date)}` : "No date"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-line bg-surface p-4">
          <h2 className="mb-3 text-[15px]">Class times</h2>
          {classes.length === 0 ? (
            <p className="text-[13px] text-muted">No class times yet.</p>
          ) : (
            <ul className="space-y-2">
              {classes.map((row, index) => (
                <li key={index} className="flex items-center gap-3 rounded-xl border border-line px-3 py-2 text-[13px]">
                  <span className="font-medium">{WEEKDAYS[row.weekday] || "—"}</span>
                  <span className="text-muted">
                    {row.start}–{row.end}
                  </span>
                  <span className="ml-auto truncate text-[11px] text-muted">{row.location || ""}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="rounded-2xl border border-line bg-surface p-4">
        <h2 className="mb-3 text-[15px]">Recent study</h2>
        {recent.length === 0 ? (
          <p className="text-[13px] text-muted">No sessions logged yet.</p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {recent.map((session) => (
              <li key={session.id} className="flex items-center justify-between rounded-xl border border-line px-3 py-2 text-[13px]">
                <span>{formatJalali(session.date)}</span>
                <span className="text-muted">{minutesToLabel(session.minutes)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
