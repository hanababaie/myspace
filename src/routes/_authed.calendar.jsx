import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { localBackend } from "@/api/localClient";
import PageHeader from "@/components/PageHeader";
import Btn from "@/components/Btn";
import EventDialog from "@/components/calendar/EventDialog";
import { MONTHS, WEEKDAYS, WEEKDAYS_LONG, addDays, formatJalali, isoDate, jalaliToDate, monthWeeks, startOfWeek, toJalali, todayISO, weekDates } from "@/lib/jalali";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/calendar")({
  component: CalendarPage,
});

function CalendarPage() {
  const [cursor, setCursor] = useState(() => {
    const j = toJalali(new Date());
    return { jy: j.jy, jm: j.jm };
  });
  const [view, setView] = useState("month");
  const [selected, setSelected] = useState(() => todayISO());
  const [events, setEvents] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [items, setItems] = useState([]);
  const [dialog, setDialog] = useState({ open: false, event: null });

  const load = useCallback(async () => {
    const [e, t, i] = await Promise.all([
      localBackend.entities.Event.filter({}, { sort: "date" }),
      localBackend.entities.Task.filter({ done: false }),
      localBackend.entities.CourseItem.filter({ done: false }),
    ]);
    setEvents(e.items || []);
    setTasks(t.items || []);
    setItems(i.items || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const weeks = useMemo(() => monthWeeks(cursor.jy, cursor.jm), [cursor]);

  const byDate = useMemo(() => {
    const map = new Map();
    const push = (iso, entry) => {
      if (!iso) return;
      if (!map.has(iso)) map.set(iso, []);
      map.get(iso).push(entry);
    };
    events.forEach((ev) => push(ev.date, { type: "event", id: ev.id, title: ev.title, color: ev.color, time: ev.start, raw: ev }));
    tasks.forEach((t) => push(t.due_date, { type: "task", id: t.id, title: t.title, color: "var(--brand)" }));
    items.forEach((i) => push(i.due_date, { type: i.type, id: i.id, title: i.title, color: "var(--gold)" }));
    return map;
  }, [events, tasks, items]);

  const selectedEntries = byDate.get(selected) || [];
  const week = useMemo(() => weekDates(new Date(selected)), [selected]);

  const shift = (delta) => {
    setCursor((c) => {
      let jm = c.jm + delta;
      let jy = c.jy;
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

  const saveEvent = async (payload, id) => {
    if (id) await localBackend.entities.Event.update(id, payload);
    else await localBackend.entities.Event.create(payload);
    await load();
  };

  const deleteEvent = async (event) => {
    await localBackend.entities.Event.delete(event.id);
    setDialog({ open: false, event: null });
    await load();
  };

  return (
    <div>
      <PageHeader
        title="Calendar"
        subtitle="Persian dates, Saturday first, Friday weekend."
        action={
          <Btn onClick={() => setDialog({ open: true, event: null })}>
            <Plus className="h-4 w-4" />
            New event
          </Btn>
        }
      />

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => shift(-1)} aria-label="Previous" className="grid h-9 w-9 place-items-center rounded-lg border border-line text-muted hover:bg-soft hover:text-ink">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-[150px] text-center font-heading text-[15px] font-semibold">
            {MONTHS[cursor.jm - 1]} {cursor.jy}
          </span>
          <button type="button" onClick={() => shift(1)} aria-label="Next" className="grid h-9 w-9 place-items-center rounded-lg border border-line text-muted hover:bg-soft hover:text-ink">
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              const j = toJalali(new Date());
              setCursor({ jy: j.jy, jm: j.jm });
              setSelected(todayISO());
            }}
            className="ml-1 h-9 rounded-lg border border-line px-3 text-[12px] text-muted hover:bg-soft hover:text-ink"
          >
            Today
          </button>
        </div>
        <div className="flex gap-1 rounded-full border border-line p-0.5">
          {["month", "week"].map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              className="h-8 rounded-full px-3 text-[12px] capitalize transition"
              style={view === v ? { background: "var(--brand)", color: "var(--brand-ink)", fontWeight: 600 } : { color: "var(--muted)" }}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {view === "month" ? (
        <div className="overflow-hidden rounded-2xl border border-line bg-surface">
          <div className="grid grid-cols-7 border-b border-line text-center text-[10px] uppercase tracking-wide text-muted">
            {WEEKDAYS.map((w) => (
              <span key={w} className="py-2">
                {w}
              </span>
            ))}
          </div>
          {weeks.map((weekRow, wi) => (
            <div key={wi} className="grid grid-cols-7">
              {weekRow.map((cell, ci) => {
                if (!cell) return <div key={ci} className="min-h-[64px] border-b border-r border-line bg-soft opacity-40 last:border-r-0" />;
                const iso = isoDate(cell.date);
                const entries = byDate.get(iso) || [];
                const isToday = iso === todayISO();
                const isSelected = iso === selected;
                return (
                  <button
                    key={ci}
                    type="button"
                    onClick={() => setSelected(iso)}
                    className={cn("min-h-[64px] border-b border-r border-line p-1.5 text-left align-top transition last:border-r-0 hover:bg-soft")}
                    style={isSelected ? { background: "var(--soft)" } : {}}
                  >
                    <span
                      className={cn("inline-grid h-6 w-6 place-items-center rounded-full text-[12px]")}
                      style={isToday ? { background: "var(--brand)", color: "var(--brand-ink)", fontWeight: 600 } : {}}
                    >
                      {cell.jd}
                    </span>
                    <span className="mt-1 flex gap-1">
                      {entries.slice(0, 3).map((e, ei) => (
                        <span key={ei} className="h-1.5 w-1.5 rounded-full" style={{ background: e.color || "var(--brand)" }} />
                      ))}
                    </span>
                    <span className="mt-1 hidden truncate text-[10px] text-muted sm:block">{entries[0]?.title || ""}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-2 sm:grid-cols-7">
          {week.map((d) => {
            const iso = isoDate(d);
            const entries = byDate.get(iso) || [];
            return (
              <div key={iso} className="rounded-xl border border-line bg-surface p-2">
                <button type="button" onClick={() => setSelected(iso)} className="mb-1.5 w-full text-left">
                  <span className="block text-[10px] uppercase tracking-wide text-muted">{WEEKDAYS_LONG[(d.getDay() + 1) % 7]}</span>
                  <span className="text-[13px] font-medium" style={iso === todayISO() ? { color: "var(--brand)" } : {}}>
                    {formatJalali(d, { year: false })}
                  </span>
                </button>
                <ul className="space-y-1">
                  {entries.length === 0 && <li className="text-[11px] text-muted">—</li>}
                  {entries.map((e, i) => (
                    <li key={i} className="truncate rounded px-1.5 py-1 text-[11px]" style={{ background: "var(--soft)" }}>
                      {e.time ? `${e.time} ` : ""}
                      {e.title}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}

      <section className="mt-4 rounded-2xl border border-line bg-surface p-4">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-heading text-[15px] font-semibold">{formatJalali(selected)}</h2>
          <button type="button" onClick={() => setDialog({ open: true, event: null })} className="text-[12px] font-medium" style={{ color: "var(--brand)" }}>
            + Add event
          </button>
        </div>
        {selectedEntries.length === 0 ? (
          <p className="text-sm text-muted">Nothing on this day.</p>
        ) : (
          <ul className="space-y-1.5">
            {selectedEntries.map((e, i) => (
              <li key={`${e.type}-${e.id}-${i}`}>
                <button
                  type="button"
                  onClick={() => e.type === "event" && setDialog({ open: true, event: e.raw })}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-[13px] transition hover:bg-soft"
                >
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: e.color || "var(--brand)" }} />
                  <span className="min-w-0 flex-1 truncate">{e.title}</span>
                  <span className="shrink-0 text-[10px] uppercase tracking-wide text-muted">{e.type}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <EventDialog
        open={dialog.open}
        event={dialog.event}
        defaultDate={selected}
        onClose={() => setDialog({ open: false, event: null })}
        onSaved={saveEvent}
        onDelete={deleteEvent}
      />
    </div>
  );
}
