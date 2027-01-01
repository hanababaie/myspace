import { useEffect, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, X } from "lucide-react";
import { formatJalali, isoDate, jalaliToDate, monthWeeks, MONTHS, parseISO, toJalali, WEEKDAYS } from "@/lib/jalali";
import { cn } from "@/lib/utils";

export default function DatePickerFa({ value, onChange, placeholder = "Pick a date", allowClear = true, className }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const selected = value ? parseISO(value) : null;
  const today = new Date();

  const [view, setView] = useState(() => {
    const j = toJalali(selected || today);
    return { jy: j.jy, jm: j.jm };
  });

  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  useEffect(() => {
    if (open) {
      const j = toJalali(selected || new Date());
      setView({ jy: j.jy, jm: j.jm });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const weeks = monthWeeks(view.jy, view.jm);
  const todayIso = isoDate(today);
  const selectedIso = selected ? isoDate(selected) : "";

  const shift = (delta) => {
    setView((v) => {
      let jm = v.jm + delta;
      let jy = v.jy;
      if (jm < 1) {
        jm = 12;
        jy -= 1;
      }
      if (jm > 12) {
        jm = 1;
        jy += 1;
      }
      return { jy, jm };
    });
  };

  const pick = (date) => {
    onChange(isoDate(date));
    setOpen(false);
  };

  return (
    <div ref={wrapRef} className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex h-11 w-full items-center gap-2 rounded-xl border border-line bg-surface px-3 text-left text-sm"
      >
        <CalendarDays className="h-4 w-4 shrink-0 text-muted" />
        <span className={cn("flex-1 truncate", !value && "text-muted")}>{value ? formatJalali(value) : placeholder}</span>
        {value && allowClear && (
          <span
            role="button"
            tabIndex={0}
            aria-label="Clear date"
            onClick={(e) => {
              e.stopPropagation();
              onChange("");
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.stopPropagation();
                onChange("");
              }
            }}
            className="grid h-5 w-5 place-items-center rounded text-muted hover:text-ink"
          >
            <X className="h-3.5 w-3.5" />
          </span>
        )}
      </button>

      {open && (
        <div className="absolute left-0 top-full z-50 mt-1.5 w-[268px] rounded-2xl border border-line bg-surface p-3 shadow-xl">
          <div className="mb-2 flex items-center justify-between">
            <button type="button" onClick={() => shift(-1)} aria-label="Previous month" className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-soft hover:text-ink">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-[13px] font-medium">
              {MONTHS[view.jm - 1]} {view.jy}
            </span>
            <button type="button" onClick={() => shift(1)} aria-label="Next month" className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-soft hover:text-ink">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <div className="mb-1 grid grid-cols-7 text-center text-[10px] uppercase tracking-wide text-muted">
            {WEEKDAYS.map((w) => (
              <span key={w}>{w.charAt(0)}</span>
            ))}
          </div>
          <div className="space-y-1">
            {weeks.map((week, wi) => (
              <div key={wi} className="grid grid-cols-7 gap-1">
                {week.map((cell, ci) => {
                  if (!cell) return <span key={ci} />;
                  const iso = isoDate(cell.date);
                  const isToday = iso === todayIso;
                  const isSelected = iso === selectedIso;
                  return (
                    <button
                      key={ci}
                      type="button"
                      onClick={() => pick(cell.date)}
                      className={cn(
                        "grid h-8 w-8 place-items-center rounded-lg text-[12px] transition",
                        isSelected ? "font-semibold" : "hover:bg-soft",
                        isToday && !isSelected && "font-semibold",
                      )}
                      style={
                        isSelected
                          ? { background: "var(--brand)", color: "var(--brand-ink)" }
                          : isToday
                            ? { color: "var(--brand)" }
                            : {}
                      }
                    >
                      {cell.jd}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
          <div className="mt-2 flex items-center justify-between border-t border-line pt-2">
            <button
              type="button"
              onClick={() => {
                onChange(isoDate(new Date()));
                setOpen(false);
              }}
              className="text-xs font-medium"
              style={{ color: "var(--brand)" }}
            >
              Today
            </button>
            {allowClear && (
              <button
                type="button"
                onClick={() => {
                  onChange("");
                  setOpen(false);
                }}
                className="text-xs text-muted hover:text-ink"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
