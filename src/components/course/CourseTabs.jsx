import { Link, useRouterState } from "@tanstack/react-router";
import { CalendarDays, ClipboardList, Clock, FolderOpen, Layers, LayoutGrid, NotebookPen } from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = [
  { path: "", label: "Overview", icon: LayoutGrid },
  { path: "notes", label: "Notes", icon: NotebookPen },
  { path: "work", label: "Work", icon: ClipboardList },
  { path: "schedule", label: "Classes", icon: CalendarDays },
  { path: "sources", label: "Sources", icon: FolderOpen },
  { path: "flashcards", label: "Flashcards", icon: Layers },
  { path: "study", label: "Study time", icon: Clock },
];

export default function CourseTabs({ courseId }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const base = `/courses/${courseId}`;

  return (
    <nav aria-label="Course sections" className="no-scrollbar mt-4 flex gap-1.5 overflow-x-auto pb-1">
      {TABS.map((tab) => {
        const href = tab.path ? `${base}/${tab.path}` : base;
        const active = tab.path ? pathname === href : pathname === base || pathname === `${base}/`;
        return (
          <Link
            key={tab.label}
            to={href}
            className={cn(
              "flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[12.5px] transition",
              active ? "border-transparent font-medium" : "border-line text-muted hover:bg-soft hover:text-ink",
            )}
            style={active ? { background: "var(--brand)", color: "var(--brand-ink)" } : undefined}
          >
            <tab.icon className="h-3.5 w-3.5" />
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
