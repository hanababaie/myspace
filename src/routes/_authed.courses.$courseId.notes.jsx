import { createFileRoute } from "@tanstack/react-router";
import CourseNotes from "@/components/course/CourseNotes";
import { useCourse } from "@/components/course/CourseContext";

export const Route = createFileRoute("/_authed/courses/$courseId/notes")({
  component: CourseNotesPage,
});

function CourseNotesPage() {
  const { course } = useCourse();
  return course ? <CourseNotes course={course} /> : null;
}
