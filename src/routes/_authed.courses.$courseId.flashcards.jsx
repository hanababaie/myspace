import { createFileRoute } from "@tanstack/react-router";
import CourseFlashcards from "@/components/course/CourseFlashcards";
import { useCourse } from "@/components/course/CourseContext";

export const Route = createFileRoute("/_authed/courses/$courseId/flashcards")({
  component: CourseFlashcardsPage,
});

function CourseFlashcardsPage() {
  const { course, cards, reload } = useCourse();
  return (
    <section className="rounded-2xl border border-line bg-surface p-4">
      <h2 className="mb-3 text-lg">Flashcards</h2>
      <CourseFlashcards courseId={course.id} cards={cards} reload={reload} />
    </section>
  );
}
