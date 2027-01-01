import { formatJalali } from "@/lib/jalali";
import { cn } from "@/lib/utils";

export default function JournalList({ entries, selectedId, onSelect }) {
  return (
    <aside className="overflow-hidden rounded-2xl border border-line bg-surface">
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <h2 className="text-[15px]">Entries</h2>
        <span className="rounded-full px-2 py-0.5 text-[11px] text-muted" style={{ background: "var(--soft)" }}>
          {entries.length}
        </span>
      </div>

      <ul className="max-h-[340px] overflow-y-auto lg:max-h-[600px]">
        {entries.length === 0 && <li className="px-4 py-8 text-center text-[13px] text-muted">No entries yet — write your first one.</li>}
        {entries.map((entry) => {
          const active = selectedId === entry.id;
          return (
            <li key={entry.id}>
              <button
                type="button"
                onClick={() => onSelect(entry)}
                className={cn(
                  "flex w-full flex-col gap-0.5 border-b border-line px-4 py-3 text-left transition last:border-b-0 hover:bg-soft",
                  active && "bg-soft shadow-[inset_3px_0_0_0_var(--brand)]",
                )}
              >
                <span className="flex items-center gap-2">
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: `var(--mood-${entry.mood || "okay"})` }} />
                  <span className="truncate text-[13px] font-medium">{entry.title?.trim() || "Untitled entry"}</span>
                </span>
                <span className="truncate pl-4 text-[11px] text-muted">{formatJalali(entry.date)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
