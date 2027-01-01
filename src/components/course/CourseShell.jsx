import { useState } from "react";
import { Link, Outlet, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Clock, FileText, GraduationCap, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { localBackend } from "@/api/localClient";
import Btn from "@/components/Btn";
import CourseDialog from "@/components/course/CourseDialog";
import CourseTabs from "@/components/course/CourseTabs";
import { useCourse } from "@/components/course/CourseContext";
import { minutesToLabel, todayISO } from "@/lib/jalali";

export default function CourseShell({ courseId }) {
  const { course, items, cards, sessions, loading, reload } = useCourse();
  const navigate = useNavigate();
  const [editOpen, setEditOpen] = useState(false);

  if (loading) {
    return <div className="h-[60vh] animate-pulse rounded-3xl border border-line bg-surface" />;
  }

  if (!course) {
    return (
      <div className="rounded-3xl border border-line bg-surface p-8 text-center">
        <p className="font-heading text-lg">This course no longer exists.</p>
        <Btn className="mt-4" onClick={() => navigate({ to: "/courses" })}>
          Back to courses
        </Btn>
      </div>
    );
  }

  const totalMinutes = sessions.reduce((a, b) => a + (b.minutes || 0), 0);
  const openItems = items.filter((i) => !i.done).length;
  const dueCards = cards.filter((c) => !c.due_date || c.due_date <= todayISO()).length;

  const saveCourse = async (payload, id) => {
    await localBackend.entities.Course.update(id || courseId, payload);
    await reload();
  };

  const removeCourse = async () => {
    if (!window.confirm("Delete this course and its notes? Assignments and cards stay in your account but lose their course.")) return;
    await localBackend.entities.Course.delete(courseId);
    toast("Course deleted");
    navigate({ to: "/courses" });
  };

  const stats = [
    { label: "Studied", value: minutesToLabel(totalMinutes), icon: Clock },
    { label: "Open work", value: openItems, icon: GraduationCap },
    { label: "Cards due", value: dueCards, icon: FileText },
  ];

  return (
    <div>
      <Link to="/courses" className="mb-4 inline-flex items-center gap-1.5 text-[13px] text-muted transition hover:text-ink">
        <ArrowLeft className="h-4 w-4" />
        All courses
      </Link>

      <section
        className="rounded-3xl border border-line p-5 sm:p-6"
        style={{ background: "linear-gradient(120deg, color-mix(in srgb, var(--brand) 12%, var(--surface)), var(--surface) 58%)" }}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-3">
            <span className="mt-1 h-11 w-11 shrink-0 rounded-2xl" style={{ background: course.color || "var(--brand)" }} />
            <div className="min-w-0">
              <h1 className="truncate text-[22px] leading-tight sm:text-2xl">{course.name}</h1>
              <p className="truncate text-xs text-muted">
                {[course.code, course.instructor, course.credits ? `${course.credits} credits` : ""].filter(Boolean).join(" · ") || "No details yet"}
              </p>
            </div>
          </div>
          <div className="flex gap-1">
            <Btn variant="outline" size="sm" onClick={() => setEditOpen(true)}>
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </Btn>
            <Btn variant="ghost" size="icon" onClick={removeCourse} aria-label="Delete course">
              <Trash2 className="h-4 w-4" />
            </Btn>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-3">
          {stats.map((stat) => (
            <div key={stat.label} className="rounded-xl border border-line px-3 py-2.5" style={{ background: "var(--surface)" }}>
              <p className="flex items-center gap-1.5 text-[11px] text-muted">
                <stat.icon className="h-3.5 w-3.5" />
                {stat.label}
              </p>
              <p className="mt-0.5 font-heading text-lg">{stat.value}</p>
            </div>
          ))}
        </div>
      </section>

      <CourseTabs courseId={courseId} />

      <div className="mt-3">
        <Outlet />
      </div>

      <CourseDialog open={editOpen} course={course} onClose={() => setEditOpen(false)} onSaved={saveCourse} />
    </div>
  );
}
