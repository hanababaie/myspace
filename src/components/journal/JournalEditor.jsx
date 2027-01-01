import { Loader2, Save, Trash2 } from "lucide-react";
import Btn from "@/components/Btn";
import DatePickerFa from "@/components/DatePickerFa";
import { formatJalali } from "@/lib/jalali";
import { cn } from "@/lib/utils";

const MOODS = [
  { id: "great", label: "Great" },
  { id: "good", label: "Good" },
  { id: "okay", label: "Okay" },
  { id: "low", label: "Low" },
  { id: "rough", label: "Rough" },
];

export default function JournalEditor({ draft, onChange, onSave, onDelete, saving, isNew }) {
  const words = draft.body.trim() ? draft.body.trim().split(/\s+/).length : 0;
  const mood = draft.mood || "okay";

  return (
    <section className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-2">
        <div className="w-40">
          <DatePickerFa value={draft.date} onChange={(value) => onChange({ date: value })} />
        </div>
        <span className="text-[12px] text-muted">{formatJalali(draft.date)}</span>
        <span className="ml-auto text-[11px] text-muted">{words} words</span>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {MOODS.map((m) => {
          const active = mood === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => onChange({ mood: m.id })}
              className={cn(
                "flex h-8 items-center gap-1.5 rounded-full border px-3 text-[12px] transition",
                active ? "border-transparent font-medium" : "border-line text-muted hover:bg-soft hover:text-ink",
              )}
              style={
                active
                  ? {
                      background: `color-mix(in srgb, var(--mood-${m.id}) 18%, var(--surface))`,
                      borderColor: `var(--mood-${m.id})`,
                      color: `var(--mood-${m.id})`,
                    }
                  : undefined
              }
            >
              <span className="h-2 w-2 rounded-full" style={{ background: `var(--mood-${m.id})` }} />
              {m.label}
            </button>
          );
        })}
      </div>

      <input
        className="mt-3 w-full border-0 bg-transparent font-heading text-xl font-semibold outline-none placeholder:font-normal placeholder:text-muted"
        placeholder="Give today a title…"
        value={draft.title}
        onChange={(e) => onChange({ title: e.target.value })}
        aria-label="Entry title"
      />

      <textarea
        className="mt-2 min-h-[240px] w-full resize-y border-0 bg-transparent text-[14px] leading-relaxed outline-none placeholder:text-muted sm:min-h-[300px]"
        placeholder="What happened today? What are you thinking about, proud of, or working through?"
        value={draft.body}
        onChange={(e) => onChange({ body: e.target.value })}
        aria-label="Entry body"
      />

      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
        <Btn onClick={onSave} disabled={saving || !draft.body.trim()}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {isNew ? "Save entry" : "Save changes"}
        </Btn>
        {!isNew && (
          <Btn variant="ghost" onClick={onDelete}>
            <Trash2 className="h-4 w-4" />
            Delete
          </Btn>
        )}
        <span className="ml-auto text-[11px] text-muted">Only you can see this.</span>
      </div>
    </section>
  );
}
