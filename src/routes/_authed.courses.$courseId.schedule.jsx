import { createFileRoute } from "@tanstack/react-router";
import { localBackend } from "@/api/localClient";
import CourseSchedule from "@/components/course/CourseSchedule";
import { useCourse } from "@/components/course/CourseContext";

export const Route = createFileRoute("/_authed/courses/$courseId/schedule")({
  component: CourseSchedulePage,
});

function CourseSchedulePage() {
  const { course, reload } = useCourse();

  const save = async (payload) => {
    await localBackend.entities.Course.update(course.id, payload);
    await reload();
  };

  return (
    <section className="rounded-2xl border border-line bg-surface p-4">
      <h2 className="mb-3 text-lg">Class schedule</h2>
      <CourseSchedule course={course} onSave={save} />
    </section>
  );
}
