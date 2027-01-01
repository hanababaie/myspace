import {
  LayoutDashboard,
  CheckCircle2,
  Sprout,
  Timer,
  BookOpen,
  NotebookPen,
  CalendarDays,
  Table2,
  Gift,
  BarChart3,
  Settings as SettingsIcon,
} from "lucide-react";

export const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/tasks", label: "Tasks", icon: CheckCircle2 },
  { to: "/habits", label: "Habits", icon: Sprout },
  { to: "/focus", label: "Focus", icon: Timer },
  { to: "/journal", label: "Journal", icon: NotebookPen },
  { to: "/courses", label: "Courses", icon: BookOpen },
  { to: "/calendar", label: "Calendar", icon: CalendarDays },
  { to: "/timetable", label: "Timetable", icon: Table2 },
  { to: "/rewards", label: "Rewards", icon: Gift },
  { to: "/stats", label: "Stats", icon: BarChart3 },
  { to: "/settings", label: "Settings", icon: SettingsIcon },
];

export const MOBILE_NAV = ["/", "/tasks", "/focus", "/habits"];
