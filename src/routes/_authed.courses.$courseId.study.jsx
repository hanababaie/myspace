import { createFileRoute } from "@tanstack/react-router";
import CourseStudy from "@/components/course/CourseStudy";
import { useCourse } from "@/components/course/CourseContext";

export const Route = createFileRoute("/_authed/courses/$courseId/study")({
  component: CourseStudyPage,
});

function CourseStudyPage() {
  const { course, sessions, reload } = useCourse();
  return (
    <section className="rounded-2xl border border-line bg-surface p-4">
      <h2 className="mb-3 text-lg">Study time</h2>
      <CourseStudy course={course} sessions={sessions} reload={reload} />
    </section>
  );
}
