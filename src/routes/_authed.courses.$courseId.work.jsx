import { createFileRoute } from "@tanstack/react-router";
import CourseWork from "@/components/course/CourseWork";
import { useCourse } from "@/components/course/CourseContext";

export const Route = createFileRoute("/_authed/courses/$courseId/work")({
  component: CourseWorkPage,
});

function CourseWorkPage() {
  const { course, items, reload } = useCourse();
  return (
    <section className="rounded-2xl border border-line bg-surface p-4">
      <h2 className="mb-3 text-lg">Assignments & exams</h2>
      <CourseWork courseId={course.id} items={items} reload={reload} />
    </section>
  );
}
