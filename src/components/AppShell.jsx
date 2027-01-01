import { useEffect, useState } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import { LogOut, Menu, Search, X, Sparkles } from "lucide-react";
import { NAV, MOBILE_NAV } from "@/lib/nav";
import { useApp } from "@/lib/AppContext";
import { useAuth } from "@/lib/AuthContext";
import Flower from "@/components/Flower";
import CommandPalette from "@/components/CommandPalette";
import { cn } from "@/lib/utils";

export default function AppShell({ children }) {
  const { pathname } = useLocation();
  const { points, settings } = useApp();
  const { user, logout } = useAuth();
  const [moreOpen, setMoreOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    setMoreOpen(false);
  }, [pathname]);

  const active = (to) => (to === "/" ? pathname === "/" : pathname.startsWith(to));
  const initial = (settings?.name || user?.full_name || user?.email || "M").trim().charAt(0).toUpperCase();

  return (
    <div className="min-h-screen">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-line bg-surface px-4 py-6 lg:flex">
        <Link to="/" className="mb-8 flex items-center gap-3 px-2">
          <span className="grid h-10 w-10 place-items-center rounded-2xl" style={{ background: "var(--soft)" }}>
            <Flower open={0.85} size={26} />
          </span>
          <span>
            <span className="block font-heading text-[17px] font-semibold leading-tight">My Space</span>
            <span className="block text-[11px] uppercase tracking-[0.18em] text-muted">study garden</span>
          </span>
        </Link>

        <nav className="flex-1 space-y-1 overflow-y-auto no-scrollbar">
          {NAV.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition",
                  active(item.to) ? "bg-soft font-medium text-ink" : "text-muted hover:bg-soft hover:text-ink",
                )}
              >
                <Icon className="h-[18px] w-[18px]" strokeWidth={active(item.to) ? 2.2 : 1.8} />
                {item.label}
                {active(item.to) && <span className="ml-auto h-1.5 w-1.5 rounded-full" style={{ background: "var(--brand)" }} />}
              </Link>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={() => setPaletteOpen(true)}
          className="mb-3 flex items-center gap-2 rounded-xl border border-line px-3 py-2 text-xs text-muted transition hover:text-ink"
        >
          <Search className="h-3.5 w-3.5" />
          Search
          <kbd className="ml-auto rounded border border-line px-1.5 py-0.5 text-[10px]">⌘K</kbd>
        </button>

        <div className="flex items-center gap-2 rounded-xl border border-line px-3 py-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-full text-xs font-semibold" style={{ background: "var(--soft)", color: "var(--brand)" }}>
            {settings?.avatar_url ? (
              <img src={settings.avatar_url} alt="" className="h-8 w-8 rounded-full object-cover" />
            ) : (
              initial
            )}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-medium">{settings?.name || user?.full_name || "Student"}</span>
            <span className="block text-[11px] text-muted">{points} pts</span>
          </span>
          <button type="button" onClick={() => logout()} aria-label="Sign out" className="text-muted transition hover:text-ink">
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </aside>

      {/* Tablet rail */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[76px] flex-col items-center gap-1 border-r border-line bg-surface py-6 md:flex lg:hidden">
        <Link to="/" className="mb-6 grid h-10 w-10 place-items-center rounded-2xl" style={{ background: "var(--soft)" }}>
          <Flower open={0.85} size={24} />
        </Link>
        {NAV.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              title={item.label}
              className={cn(
                "grid h-11 w-11 place-items-center rounded-xl transition",
                active(item.to) ? "bg-soft text-ink" : "text-muted hover:bg-soft hover:text-ink",
              )}
            >
              <Icon className="h-[19px] w-[19px]" />
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => logout()}
          aria-label="Sign out"
          className="mt-auto grid h-11 w-11 place-items-center rounded-xl text-muted transition hover:bg-soft hover:text-ink"
        >
          <LogOut className="h-[19px] w-[19px]" />
        </button>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-surface px-4 py-3 md:hidden">
        <Link to="/" className="flex items-center gap-2">
          <Flower open={0.85} size={22} />
          <span className="font-heading text-[15px] font-semibold">My Space</span>
        </Link>
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium" style={{ background: "var(--soft)", color: "var(--brand)" }}>
            <Sparkles className="h-3 w-3" />
            {points}
          </span>
          <button type="button" onClick={() => setPaletteOpen(true)} aria-label="Search" className="grid h-9 w-9 place-items-center rounded-xl text-muted">
            <Search className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => setMoreOpen(true)} aria-label="Menu" className="grid h-9 w-9 place-items-center rounded-xl text-muted">
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Mobile sheet */}
      {moreOpen && (
        <div className="fixed inset-0 z-[70] md:hidden">
          <button type="button" aria-label="Close" className="absolute inset-0 bg-black/40" onClick={() => setMoreOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 rounded-t-3xl border-t border-line bg-surface p-5 pb-8">
            <div className="mb-4 flex items-center justify-between">
              <span className="font-heading text-lg font-semibold">Menu</span>
              <button type="button" onClick={() => setMoreOpen(false)} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-xl text-muted">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {NAV.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMoreOpen(false)}
                    className={cn(
                      "flex min-h-[52px] items-center gap-3 rounded-xl border border-line px-3 text-sm",
                      active(item.to) ? "bg-soft font-medium" : "",
                    )}
                  >
                    <Icon className="h-[18px] w-[18px]" />
                    {item.label}
                  </Link>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => logout()}
              className="mt-3 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-line text-sm text-muted"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </div>
        </div>
      )}

      <main className="md:pl-[76px] lg:pl-64">
        <div className="mx-auto w-full max-w-6xl px-4 pb-28 pt-5 sm:px-6 md:pb-12 md:pt-8">{children}</div>
      </main>

      {/* Mobile bottom nav */}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
        {MOBILE_NAV.map((to) => {
          const item = NAV.find((n) => n.to === to);
          const Icon = item.icon;
          return (
            <Link
              key={to}
              to={to}
              className={cn("flex min-h-[56px] flex-col items-center justify-center gap-1 text-[10px]", active(to) ? "text-ink" : "text-muted")}
            >
              <Icon className="h-[20px] w-[20px]" strokeWidth={active(to) ? 2.2 : 1.8} />
              {item.label}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          className="flex min-h-[56px] flex-col items-center justify-center gap-1 text-[10px] text-muted"
        >
          <Menu className="h-[20px] w-[20px]" strokeWidth={1.8} />
          More
        </button>
      </nav>

      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
    </div>
  );
}
