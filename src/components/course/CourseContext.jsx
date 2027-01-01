import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { localBackend } from "@/api/localClient";

const CourseContext = createContext(null);

const EMPTY = { course: null, items: [], sources: [], cards: [], sessions: [], loading: true };

export function CourseProvider({ courseId, children }) {
  const [state, setState] = useState(EMPTY);

  const load = useCallback(async () => {
    const [course, items, sources, cards, sessions] = await Promise.all([
      localBackend.entities.Course.get(courseId).catch(() => null),
      localBackend.entities.CourseItem.filter({ course_id: courseId }, { sort: "due_date", limit: 100 }),
      localBackend.entities.Source.filter({ course_id: courseId }, { limit: 100 }),
      localBackend.entities.Flashcard.filter({ course_id: courseId }, { limit: 300 }),
      localBackend.entities.StudySession.filter({ course_id: courseId }, { sort: "-date", limit: 60 }),
    ]);
    setState({
      course,
      items: items.items || [],
      sources: sources.items || [],
      cards: cards.items || [],
      sessions: sessions.items || [],
      loading: false,
    });
  }, [courseId]);

  useEffect(() => {
    load();
  }, [load]);

  return <CourseContext.Provider value={{ ...state, reload: load }}>{children}</CourseContext.Provider>;
}

export function useCourse() {
  const value = useContext(CourseContext);
  if (!value) throw new Error("useCourse must be used inside CourseProvider");
  return value;
}
