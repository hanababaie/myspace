import { useMemo, useState } from "react";
import { Plus, RotateCcw, Trash2 } from "lucide-react";
import { localBackend } from "@/api/localClient";
import Btn from "@/components/Btn";
import { addPoints } from "@/lib/points";
import { addDays, isoDate, todayISO } from "@/lib/jalali";

export default function CourseFlashcards({ courseId, cards, reload }) {
  const [form, setForm] = useState({ front: "", back: "" });
  const [adding, setAdding] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);

  const due = useMemo(() => cards.filter((c) => !c.due_date || c.due_date <= todayISO()), [cards]);

  const add = async (e) => {
    e.preventDefault();
    if (!form.front.trim() || !form.back.trim()) return;
    await localBackend.entities.Flashcard.create({
      course_id: courseId,
      front: form.front.trim(),
      back: form.back.trim(),
      due_date: todayISO(),
      interval: 0,
      ease: 2.5,
      reviews: 0,
    });
    setForm({ front: "", back: "" });
    setAdding(false);
    await reload();
  };

  const remove = async (card) => {
    await localBackend.entities.Flashcard.delete(card.id);
    await reload();
  };

  const rate = async (grade) => {
    const card = due[index];
    if (!card) return;
    const interval = card.interval || 0;
    const ease = card.ease || 2.5;
    let nextInterval;
    let nextEase = ease;
    if (grade === "again") {
      nextInterval = 0;
      nextEase = Math.max(1.3, ease - 0.2);
    } else if (grade === "hard") {
      nextInterval = Math.max(1, Math.round((interval || 1) * 1.2));
      nextEase = Math.max(1.3, ease - 0.15);
    } else if (grade === "good") {
      nextInterval = Math.max(1, Math.round((interval || 1) * ease));
    } else {
      nextInterval = Math.max(2, Math.round((interval || 1) * ease * 1.3));
      nextEase = ease + 0.15;
    }

    await localBackend.entities.Flashcard.update(card.id, {
      interval: nextInterval,
      ease: nextEase,
      reviews: (card.reviews || 0) + 1,
      due_date: isoDate(addDays(new Date(), nextInterval)),
    });
    await addPoints({ delta: 2, kind: "flashcard", reason: "Flashcard review", ref_id: `card:${card.id}:${Date.now()}` });

    if (index + 1 >= due.length) {
      setReviewing(false);
      setIndex(0);
    } else {
      setIndex((i) => i + 1);
    }
    setRevealed(false);
    await reload();
  };

  if (reviewing && due[index]) {
    const card = due[index];
    return (
      <div className="rounded-2xl border border-line bg-surface p-5">
        <div className="mb-3 flex items-center justify-between text-[11px] text-muted">
          <span>
            Card {index + 1} of {due.length}
          </span>
          <button type="button" onClick={() => setReviewing(false)} className="hover:text-ink">
            Close
          </button>
        </div>
        <p className="min-h-[70px] font-heading text-lg">{card.front}</p>
        {revealed ? (
          <>
            <p className="mt-2 whitespace-pre-wrap text-sm text-muted">{card.back}</p>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                { id: "again", label: "Again" },
                { id: "hard", label: "Hard" },
                { id: "good", label: "Good" },
                { id: "easy", label: "Easy" },
              ].map((g) => (
                <Btn key={g.id} variant={g.id === "good" ? "primary" : "outline"} size="sm" onClick={() => rate(g.id)}>
                  {g.label}
                </Btn>
              ))}
            </div>
          </>
        ) : (
          <Btn className="mt-4" size="sm" onClick={() => setRevealed(true)}>
            Show answer
          </Btn>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Btn size="sm" onClick={() => { setReviewing(true); setIndex(0); setRevealed(false); }} disabled={!due.length}>
          <RotateCcw className="h-3.5 w-3.5" />
          Review {due.length ? `(${due.length})` : ""}
        </Btn>
        <span className="text-[11px] text-muted">{cards.length} cards in this deck</span>
      </div>

      {cards.length === 0 && <p className="text-sm text-muted">No flashcards yet.</p>}

      <ul className="space-y-2">
        {cards.map((card) => (
          <li key={card.id} className="flex items-start gap-3 rounded-xl border border-line bg-surface px-3 py-2.5">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-medium">{card.front}</p>
              <p className="truncate text-[12px] text-muted">{card.back}</p>
              <p className="mt-1 text-[10px] uppercase tracking-wide text-muted">
                {card.due_date && card.due_date <= todayISO() ? "due now" : `due ${card.due_date || "—"}`} · {card.reviews || 0} reviews
              </p>
            </div>
            <button type="button" onClick={() => remove(card)} aria-label="Delete card" className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-soft hover:text-ink">
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </li>
        ))}
      </ul>

      {adding ? (
        <form onSubmit={add} className="space-y-2 rounded-xl border border-line bg-surface p-3">
          <input autoFocus className="field" placeholder="Front" value={form.front} onChange={(e) => setForm((f) => ({ ...f, front: e.target.value }))} />
          <textarea className="field h-20 py-2" placeholder="Back" value={form.back} onChange={(e) => setForm((f) => ({ ...f, back: e.target.value }))} />
          <div className="flex justify-end gap-2">
            <Btn variant="outline" size="sm" type="button" onClick={() => setAdding(false)}>
              Cancel
            </Btn>
            <Btn size="sm" type="submit" disabled={!form.front.trim() || !form.back.trim()}>
              Add card
            </Btn>
          </div>
        </form>
      ) : (
        <Btn variant="outline" size="sm" onClick={() => setAdding(true)}>
          <Plus className="h-3.5 w-3.5" />
          New card
        </Btn>
      )}
    </div>
  );
}
