import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AlertTriangle, Plus } from "lucide-react";
import { localBackend } from "@/api/localClient";
import PageHeader from "@/components/PageHeader";
import Btn from "@/components/Btn";
import BlockDialog from "@/components/timetable/BlockDialog";
import { WEEKDAYS, WEEKDAYS_LONG, jalaliWeekdayIndex } from "@/lib/jalali";

export const Route = createFileRoute("/_authed/timetable")({
  component: TimetablePage,
});

const START_HOUR = 0;
const END_HOUR = 24;
const FIRST_VISIBLE_HOUR = 7; // where the 24-hour grid is scrolled to on opening
const ROW = 54;
const toMinutes = (t) => {
  const [h, m] = String(t || "0:0").split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
};
// One entry as the piece(s) to draw. A block ending earlier than it starts runs past midnight.
const toSegments = (entry) => {
  const day = Number(entry.weekday);
  const from = toMinutes(entry.start);
  const to = toMinutes(entry.end);
  if (to >= from) return [{ entry, day, from, to }];
  const parts = [{ entry, day, from, to: 24 * 60 }];
  if (to > 0) parts.push({ entry, day: (day + 1) % 7, from: 0, to });
  return parts;
};

function TimetablePage() {
  const [courses, setCourses] = useState([]);
  const [blocks, setBlocks] = useState([]);
  const [now, setNow] = useState(() => new Date());
  const [dialog, setDialog] = useState({ open: false, block: null });

  const load = useCallback(async () => {
    const [c, b] = await Promise.all([
      localBackend.entities.Course.filter({}, { sort: "name", limit: 50 }),
      localBackend.entities.Block.filter({}, { limit: 100 }),
    ]);
    setCourses(c.items || []);
    setBlocks(b.items || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(t);
  }, []);

  const entries = useMemo(() => {
    const fromCourses = [];
    courses.forEach((course) => {
      (course.schedule || []).forEach((slot) => {
        fromCourses.push({
          id: `c-${course.id}-${slot.weekday}-${slot.start}`,
          title: course.name,
          weekday: slot.weekday,
          start: slot.start,
          end: slot.end,
          location: slot.location,
          color: course.color,
          editable: false,
        });
      });
    });
    const custom = blocks.map((b) => ({ ...b, editable: true, color: b.color || "#8A2F7A" }));
    return [...fromCourses, ...custom];
  }, [courses, blocks]);

  const segments = useMemo(() => entries.filter((e) => e.start && e.end).flatMap(toSegments), [entries]);

  const scroller = useRef(null);
  useEffect(() => {
    scroller.current.scrollTop = FIRST_VISIBLE_HOUR * ROW - 8;
  }, []);

  const overlaps = useMemo(() => {
    const list = [];
    for (let day = 0; day < 7; day += 1) {
      const dayItems = segments.filter((s) => s.day === day).sort((a, b) => a.from - b.from);
      let latest = dayItems[0]; // the piece that ends last so far
      for (let i = 1; i < dayItems.length; i += 1) {
        if (latest.to > dayItems[i].from) list.push({ day, a: latest.entry, b: dayItems[i].entry });
        if (dayItems[i].to > latest.to) latest = dayItems[i];
      }
    }
    return list;
  }, [segments]);

  const saveBlock = async (payload, id) => {
    if (id) await localBackend.entities.Block.update(id, payload);
    else await localBackend.entities.Block.create(payload);
    await load();
  };

  const deleteBlock = async (block) => {
    await localBackend.entities.Block.delete(block.id);
    setDialog({ open: false, block: null });
    await load();
  };

  const todayIdx = jalaliWeekdayIndex(now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const nowTop = ((nowMinutes - START_HOUR * 60) / 60) * ROW;
  const showNow = nowMinutes >= START_HOUR * 60 && nowMinutes <= END_HOUR * 60;

  return (
    <div>
      <PageHeader
        title="Timetable"
        subtitle="Your week at a glance — classes and everything else."
        action={
          <Btn onClick={() => setDialog({ open: true, block: null })}>
            <Plus className="h-4 w-4" />
            New block
          </Btn>
        }
      />

      {overlaps.length > 0 && (
        <div className="mb-4 flex items-start gap-2 rounded-xl border px-3 py-2.5 text-[12px]" style={{ borderColor: "var(--gold)", background: "var(--soft)" }}>
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" style={{ color: "var(--gold)" }} />
          <div>
            <p className="font-medium">Overlapping blocks</p>
            <ul className="mt-0.5 text-muted">
              {overlaps.slice(0, 4).map((o, i) => (
                <li key={i}>
                  {WEEKDAYS_LONG[o.day]}: {o.a.title} and {o.b.title}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <div ref={scroller} className="max-h-[70vh] overflow-auto rounded-2xl border border-line bg-surface">
        <div className="min-w-[680px]">
          <div className="sticky top-0 z-20 grid grid-cols-[48px_repeat(7,1fr)] border-b border-line bg-surface">
            <span />
            {WEEKDAYS.map((w, i) => (
              <span
                key={w}
                className="border-l border-line py-2 text-center text-[11px] uppercase tracking-wide"
                style={i === todayIdx ? { color: "var(--brand)", fontWeight: 600 } : { color: "var(--muted)" }}
              >
                {w}
              </span>
            ))}
          </div>

          <div className="relative grid grid-cols-[48px_repeat(7,1fr)]" style={{ height: (END_HOUR - START_HOUR) * ROW }}>
            <div>
              {Array.from({ length: END_HOUR - START_HOUR }, (_, i) => (
                <div key={i} className="border-b border-line pr-1.5 text-right text-[10px] text-muted" style={{ height: ROW }}>
                  <span className={i ? "relative -top-1.5" : ""}>{String(START_HOUR + i).padStart(2, "0")}</span>
                </div>
              ))}
            </div>

            {WEEKDAYS.map((_, day) => (
              <div key={day} className="relative border-l border-line">
                {Array.from({ length: END_HOUR - START_HOUR }, (_, i) => (
                  <div key={i} className="border-b border-line" style={{ height: ROW }} />
                ))}

                {segments
                  .filter((s) => s.day === day)
                  .map(({ entry: e, from, to }) => {
                    const top = ((from - START_HOUR * 60) / 60) * ROW;
                    const height = Math.max(26, ((to - from) / 60) * ROW - 2);
                    return (
                      <button
                        key={`${e.id}-${from}`}
                        type="button"
                        onClick={() => e.editable && setDialog({ open: true, block: e })}
                        className="absolute inset-x-1 overflow-hidden rounded-lg px-1.5 py-1 text-left text-[10px] leading-tight text-white shadow-sm transition hover:brightness-110"
                        style={{ top: top + 1, height, background: e.color || "var(--brand)" }}
                        title={`${e.title} ${e.start}–${e.end}`}
                      >
                        <span className="block truncate font-semibold">{e.title}</span>
                        <span className="block truncate opacity-90">{e.start}</span>
                        {e.location && <span className="block truncate opacity-80">{e.location}</span>}
                      </button>
                    );
                  })}

                {showNow && day === todayIdx && (
                  <div className="pointer-events-none absolute inset-x-0 z-10" style={{ top: nowTop }}>
                    <div className="h-[2px]" style={{ background: "var(--danger)" }} />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      <p className="mt-3 text-[11px] text-muted">Class times come from each course. Tap a custom block to edit it.</p>

      <BlockDialog
        open={dialog.open}
        block={dialog.block}
        onClose={() => setDialog({ open: false, block: null })}
        onSaved={saveBlock}
        onDelete={deleteBlock}
      />
    </div>
  );
}
