import Flower from "@/components/Flower";
import { jalaliYearDays, jalaliWeekdayIndex, MONTHS } from "@/lib/jalali";

const CELL = 15;
const GAP = 3;

export default function GardenHeatmap({ scores = {}, jy, showMonths = true }) {
  const days = jalaliYearDays(jy);
  const lead = jalaliWeekdayIndex(days[0].date);
  const cells = [...Array(lead).fill(null), ...days];
  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));

  const labels = {};
  let lastMonth = 0;
  weeks.forEach((w, i) => {
    const first = w.find(Boolean);
    if (first && first.jm !== lastMonth) {
      lastMonth = first.jm;
      labels[i] = MONTHS[first.jm - 1].slice(0, 3);
    }
  });

  return (
    <div className="w-full overflow-x-auto no-scrollbar pb-1">
      <div className="inline-block min-w-full">
        {showMonths && (
          <div className="flex" style={{ gap: GAP }}>
            {weeks.map((_, i) => (
              <div key={i} style={{ width: CELL }} className="text-[9px] uppercase tracking-wide text-muted">
                {labels[i] || ""}
              </div>
            ))}
          </div>
        )}
        <div className="mt-1.5 flex" style={{ gap: GAP }}>
          {weeks.map((w, wi) => (
            <div key={wi} className="flex flex-col" style={{ gap: GAP }}>
              {w.map((d, di) => (
                <div
                  key={di}
                  style={{ width: CELL, height: CELL }}
                  title={d ? `${d.jd} ${MONTHS[d.jm - 1]} — ${Math.round((scores[d.iso] ?? 0) * 100)}%` : ""}
                >
                  {d ? <Flower open={scores[d.iso] ?? 0} size={CELL} /> : null}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
