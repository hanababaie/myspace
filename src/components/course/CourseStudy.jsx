import { useState } from "react";
import { Clock } from "lucide-react";
import { localBackend } from "@/api/localClient";
import Btn from "@/components/Btn";
import { addPoints } from "@/lib/points";
import { formatJalali, minutesToLabel, todayISO } from "@/lib/jalali";

export default function CourseStudy({ course, sessions, reload }) {
  const [minutes, setMinutes] = useState("30");
  const total = sessions.reduce((a, b) => a + (b.minutes || 0), 0);

  const log = async (e) => {
    e.preventDefault();
    const m = Math.max(1, Math.min(600, Number(minutes) || 0));
    const session = await localBackend.entities.StudySession.create({
      course_id: course.id,
      course_name: course.name,
      date: todayISO(),
      minutes: m,
      kind: "manual",
    });
    await addPoints({ delta: Math.max(1, Math.round(m / 5)), kind: "study", reason: `${m} min ${course.name}`, ref_id: `study:${session.id}` });
    await reload();
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-sm">
        <Clock className="h-4 w-4 text-muted" />
        <span>{minutesToLabel(total)} logged for this course</span>
      </div>

      <form onSubmit={log} className="flex gap-2">
        <input
          type="number"
          min="1"
          max="600"
          className="field w-28"
          value={minutes}
          onChange={(e) => setMinutes(e.target.value)}
          aria-label="Minutes studied"
        />
        <Btn type="submit" variant="outline">
          Log study time
        </Btn>
      </form>

      {sessions.length === 0 ? (
        <p className="text-sm text-muted">Nothing logged yet.</p>
      ) : (
        <ul className="overflow-hidden rounded-xl border border-line bg-surface">
          {sessions.slice(0, 12).map((s) => (
            <li key={s.id} className="flex items-center justify-between border-b border-line px-3 py-2 text-[13px] last:border-b-0">
              <span>{formatJalali(s.date)}</span>
              <span className="text-muted">
                {minutesToLabel(s.minutes)} · {s.kind === "manual" ? "logged" : "focus"}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
