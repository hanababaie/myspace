import { useEffect, useState } from "react";
import Modal from "@/components/Modal";
import Btn from "@/components/Btn";

const EMPTY = { title: "", category: "Treat", cost: 50, note: "" };

export default function RewardDialog({ open, onClose, onSaved, onDelete, reward }) {
  const [form, setForm] = useState(EMPTY);

  useEffect(() => {
    if (!open) return;
    setForm(
      reward
        ? { title: reward.title || "", category: reward.category || "Treat", cost: reward.cost ?? 50, note: reward.note || "" }
        : EMPTY,
    );
  }, [open, reward]);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const save = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    await onSaved({ ...form, title: form.title.trim(), cost: Math.max(1, Number(form.cost) || 1) }, reward?.id);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={reward ? "Edit reward" : "New reward"}
      subtitle="Something you actually want."
      footer={
        <div className="flex items-center justify-between gap-2">
          {reward ? (
            <Btn variant="ghost" type="button" onClick={() => onDelete(reward)}>
              Delete
            </Btn>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Btn variant="outline" type="button" onClick={onClose}>
              Cancel
            </Btn>
            <Btn type="submit" form="reward-form" disabled={!form.title.trim()}>
              Save
            </Btn>
          </div>
        </div>
      }
    >
      <form id="reward-form" onSubmit={save} className="space-y-4">
        <div>
          <label className="label" htmlFor="reward-title">
            Reward
          </label>
          <input id="reward-title" autoFocus className="field" value={form.title} onChange={(e) => set({ title: e.target.value })} placeholder="An evening off" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="reward-category">
              Category
            </label>
            <input id="reward-category" className="field" value={form.category} onChange={(e) => set({ category: e.target.value })} placeholder="Treat" />
          </div>
          <div>
            <label className="label" htmlFor="reward-cost">
              Cost (points)
            </label>
            <input id="reward-cost" type="number" min="1" className="field" value={form.cost} onChange={(e) => set({ cost: e.target.value })} />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="reward-note">
            Note
          </label>
          <input id="reward-note" className="field" value={form.note} onChange={(e) => set({ note: e.target.value })} />
        </div>
      </form>
    </Modal>
  );
}
