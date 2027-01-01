import { createFileRoute } from "@tanstack/react-router";
import CourseSources from "@/components/course/CourseSources";
import { useCourse } from "@/components/course/CourseContext";

export const Route = createFileRoute("/_authed/courses/$courseId/sources")({
  component: CourseSourcesPage,
});

function CourseSourcesPage() {
  const { course, sources, reload } = useCourse();
  return course ? <CourseSources courseId={course.id} sources={sources} reload={reload} /> : null;
}
