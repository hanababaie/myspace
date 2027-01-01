import { createFileRoute } from "@tanstack/react-router";
import { CourseProvider } from "@/components/course/CourseContext";
import CourseShell from "@/components/course/CourseShell";

export const Route = createFileRoute("/_authed/courses/$courseId")({
  component: CourseDetailLayout,
});

function CourseDetailLayout() {
  const { courseId } = Route.useParams();
  return (
    <CourseProvider courseId={courseId}>
      <CourseShell courseId={courseId} />
    </CourseProvider>
  );
}
