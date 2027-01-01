import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Search, CornerDownLeft } from "lucide-react";
import { NAV } from "@/lib/nav";
import { cn } from "@/lib/utils";

const ACTIONS = [
  { label: "New task", to: "/tasks", search: { new: "1" }, hint: "Task" },
  { label: "Start a focus session", to: "/focus", hint: "Timer" },
  { label: "New course", to: "/courses", search: { new: "1" }, hint: "Course" },
  { label: "Add a reward", to: "/rewards", search: { new: "1" }, hint: "Reward" },
  { label: "Log study time", to: "/stats", hint: "Stats" },
  { label: "Write in your journal", to: "/journal", hint: "Journal" },
];

export default function CommandPalette({ open, onOpenChange }) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  const items = useMemo(() => {
    const pages = NAV.map((n) => ({ label: n.label, to: n.to, hint: "Page" }));
    const all = [...pages, ...ACTIONS];
    const q = query.trim().toLowerCase();
    if (!q) return all;
    return all.filter((i) => i.label.toLowerCase().includes(q) || i.hint.toLowerCase().includes(q));
  }, [query]);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActive(0);
      const t = setTimeout(() => inputRef.current?.focus(), 40);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") onOpenChange(false);
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActive((a) => Math.min(items.length - 1, a + 1));
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setActive((a) => Math.max(0, a - 1));
      }
      if (e.key === "Enter" && items[active]) {
        e.preventDefault();
        navigate({ to: items[active].to, search: items[active].search });
        onOpenChange(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, items, active, navigate, onOpenChange]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-start justify-center px-4 pt-[12vh]">
      <button
        type="button"
        aria-label="Close"
        className="absolute inset-0 bg-black/40 backdrop-blur-[2px]"
        onClick={() => onOpenChange(false)}
      />
      <div className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl">
        <div className="flex items-center gap-2 border-b border-line px-4">
          <Search className="h-4 w-4 text-muted" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            placeholder="Go anywhere, or add something…"
            className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-muted"
          />
          <kbd className="hidden rounded border border-line px-1.5 py-0.5 text-[10px] text-muted sm:block">esc</kbd>
        </div>
        <div className="max-h-[52vh] overflow-y-auto p-2">
          {items.length === 0 && <p className="px-3 py-6 text-center text-sm text-muted">Nothing matches “{query}”.</p>}
          {items.map((item, i) => (
            <button
              key={`${item.label}-${i}`}
              type="button"
              onMouseEnter={() => setActive(i)}
              onClick={() => {
                navigate({ to: item.to, search: item.search });
                onOpenChange(false);
              }}
              className={cn(
                "flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition",
                i === active ? "bg-soft text-ink" : "text-ink hover:bg-soft",
              )}
            >
              <span>{item.label}</span>
              <span className="flex items-center gap-2 text-[11px] uppercase tracking-wide text-muted">
                {item.hint}
                {i === active && <CornerDownLeft className="h-3 w-3" />}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
