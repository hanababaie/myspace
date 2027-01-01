import { createFileRoute } from "@tanstack/react-router";
import DashboardView from "@/components/dashboard/DashboardView";
import useDashboard from "@/lib/useDashboard";

export const Route = createFileRoute("/_authed/")({
  component: DashboardRoute,
});

function DashboardRoute() {
  const { data, loading, toggleTask, toggleHabit } = useDashboard();

  if (loading || !data) {
    return (
      <div className="space-y-5">
        <div className="h-[220px] animate-pulse rounded-3xl border border-line bg-surface" />
        <div className="h-[180px] animate-pulse rounded-3xl border border-line bg-surface" />
        <div className="grid gap-5 lg:grid-cols-3">
          <div className="h-[240px] animate-pulse rounded-3xl border border-line bg-surface lg:col-span-2" />
          <div className="h-[240px] animate-pulse rounded-3xl border border-line bg-surface" />
        </div>
      </div>
    );
  }

  return <DashboardView data={data} onToggleTask={toggleTask} onToggleHabit={toggleHabit} />;
}
