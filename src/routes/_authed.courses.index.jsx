import { useCallback, useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { BookOpen, Clock, Plus } from "lucide-react";
import { localBackend } from "@/api/localClient";
import PageHeader from "@/components/PageHeader";
import Btn from "@/components/Btn";
import EmptyState from "@/components/EmptyState";
import CourseDialog from "@/components/course/CourseDialog";
import { minutesToLabel } from "@/lib/jalali";

export const Route = createFileRoute("/_authed/courses/")({
  validateSearch: (search) => ({ new: search.new }),
  component: CoursesPage,
});

function CoursesPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const [courses, setCourses] = useState([]);
  const [minutesByCourse, setMinutesByCourse] = useState({});
  const [openByCourse, setOpenByCourse] = useState({});
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState({ open: false, course: null });

  const load = useCallback(async () => {
    const [list, sessions, items] = await Promise.all([
      localBackend.entities.Course.filter({}, { sort: "name", limit: 50 }),
      localBackend.entities.StudySession.filter({}),
      localBackend.entities.CourseItem.filter({ done: false }),
    ]);
    const mins = {};
    (sessions.items || []).forEach((s) => {
      if (!s.course_id) return;
      mins[s.course_id] = (mins[s.course_id] || 0) + (s.minutes || 0);
    });
    const open = {};
    (items.items || []).forEach((i) => {
      if (!i.course_id) return;
      open[i.course_id] = (open[i.course_id] || 0) + 1;
    });
    setCourses(list.items || []);
    setMinutesByCourse(mins);
    setOpenByCourse(open);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (search.new) {
      setDialog({ open: true, course: null });
      navigate({ to: "/courses", search: {}, replace: true });
    }
  }, [search.new, navigate]);

  const save = async (payload, id) => {
    if (id) await localBackend.entities.Course.update(id, payload);
    else await localBackend.entities.Course.create(payload);
    await load();
  };

  return (
    <div>
      <PageHeader
        title="Courses"
        subtitle="Notes, sources, assignments and the time you actually put in."
        action={
          <Btn onClick={() => setDialog({ open: true, course: null })}>
            <Plus className="h-4 w-4" />
            New course
          </Btn>
        }
      />

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-36 animate-pulse rounded-2xl border border-line bg-surface" />
          ))}
        </div>
      ) : courses.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No courses yet"
          text="Add the courses you're taking this term. Each one gets notes, sources, flashcards and study time."
          action={
            <Btn onClick={() => setDialog({ open: true, course: null })}>
              <Plus className="h-4 w-4" />
              Add a course
            </Btn>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => (
            <Link
              key={course.id}
              to="/courses/$courseId"
              params={{ courseId: course.id }}
              className="group rounded-2xl border border-line bg-surface p-5 transition hover:shadow-md"
            >
              <div className="flex items-start justify-between">
                <span className="h-9 w-9 rounded-xl" style={{ background: course.color || "var(--brand)" }} />
                {openByCourse[course.id] ? (
                  <span className="rounded-full px-2 py-0.5 text-[10px] font-medium" style={{ background: "var(--soft)", color: "var(--brand)" }}>
                    {openByCourse[course.id]} open
                  </span>
                ) : null}
              </div>
              <h2 className="mt-3 truncate font-heading text-[17px] font-semibold">{course.name}</h2>
              <p className="truncate text-xs text-muted">
                {[course.code, course.instructor].filter(Boolean).join(" · ") || "No details yet"}
              </p>
              <p className="mt-3 flex items-center gap-1.5 text-[11px] text-muted">
                <Clock className="h-3.5 w-3.5" />
                {minutesToLabel(minutesByCourse[course.id] || 0)} studied
              </p>
            </Link>
          ))}
        </div>
      )}

      <CourseDialog open={dialog.open} course={dialog.course} onClose={() => setDialog({ open: false, course: null })} onSaved={save} />
    </div>
  );
}
