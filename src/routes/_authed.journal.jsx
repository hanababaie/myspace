import { useCallback, useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { NotebookPen, Plus } from "lucide-react";
import { toast } from "sonner";
import { localBackend } from "@/api/localClient";
import PageHeader from "@/components/PageHeader";
import Btn from "@/components/Btn";
import JournalList from "@/components/journal/JournalList";
import JournalEditor from "@/components/journal/JournalEditor";
import { todayISO } from "@/lib/jalali";

export const Route = createFileRoute("/_authed/journal")({
  component: JournalPage,
});

const blank = () => ({ date: todayISO(), title: "", body: "", mood: "okay" });
const pick = (entry) => ({ date: entry.date, title: entry.title || "", body: entry.body || "", mood: entry.mood || "okay" });

function JournalPage() {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(null);
  const [draft, setDraft] = useState(blank);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const page = await localBackend.entities.JournalEntry.filter({}, { sort: "-date", limit: 100 });
    const rows = page.items || [];
    setEntries(rows);
    setLoading(false);
    return rows;
  }, []);

  useEffect(() => {
    (async () => {
      const rows = await load();
      const today = rows.find((r) => r.date === todayISO());
      if (today) {
        setSelectedId(today.id);
        setDraft(pick(today));
      }
    })();
  }, [load]);

  const select = (entry) => {
    setSelectedId(entry.id);
    setDraft(pick(entry));
  };

  const startNew = () => {
    setSelectedId(null);
    setDraft(blank());
  };

  const save = async () => {
    if (!draft.body.trim()) return;
    setSaving(true);
    try {
      const payload = { ...draft, title: draft.title.trim(), body: draft.body.trim() };
      if (selectedId) await localBackend.entities.JournalEntry.update(selectedId, payload);
      else {
        const created = await localBackend.entities.JournalEntry.create(payload);
        setSelectedId(created.id);
      }
      await load();
      toast.success("Entry saved");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!selectedId) return;
    if (!window.confirm("Delete this journal entry? This cannot be undone.")) return;
    await localBackend.entities.JournalEntry.delete(selectedId);
    setSelectedId(null);
    setDraft(blank());
    await load();
    toast("Entry deleted");
  };

  return (
    <div>
      <PageHeader
        title="Daily Journal"
        subtitle="A quiet page for your thoughts, wins and what you'd do differently."
        action={
          <Btn onClick={startNew}>
            <Plus className="h-4 w-4" />
            New entry
          </Btn>
        }
      />

      {loading ? (
        <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
          <div className="h-72 animate-pulse rounded-2xl border border-line bg-surface" />
          <div className="h-72 animate-pulse rounded-2xl border border-line bg-surface" />
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
          <JournalList entries={entries} selectedId={selectedId} onSelect={select} />
          <JournalEditor
            draft={draft}
            onChange={(patch) => setDraft((d) => ({ ...d, ...patch }))}
            onSave={save}
            onDelete={remove}
            saving={saving}
            isNew={!selectedId}
          />
        </div>
      )}

      {!loading && entries.length === 0 && (
        <p className="mt-4 flex items-center justify-center gap-2 text-[12px] text-muted">
          <NotebookPen className="h-3.5 w-3.5" />
          Your entries stay private to your account.
        </p>
      )}
    </div>
  );
}
