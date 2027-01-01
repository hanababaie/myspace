import { useCallback, useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Gift, Pencil, Plus, Sparkles } from "lucide-react";
import { localBackend } from "@/api/localClient";
import PageHeader from "@/components/PageHeader";
import Btn from "@/components/Btn";
import EmptyState from "@/components/EmptyState";
import Modal from "@/components/Modal";
import RewardDialog from "@/components/rewards/RewardDialog";
import { useApp } from "@/lib/AppContext";
import { addPoints } from "@/lib/points";
import { formatJalali, isoDate } from "@/lib/jalali";

export const Route = createFileRoute("/_authed/rewards")({
  validateSearch: (search) => ({ new: search.new }),
  component: RewardsPage,
});

function RewardsPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const { points, refreshPoints } = useApp();
  const [rewards, setRewards] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState({ open: false, reward: null });
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [r, h] = await Promise.all([
      localBackend.entities.Reward.filter({}, { sort: "cost", limit: 100 }),
      localBackend.entities.Redemption.filter({}, { sort: "-redeemed_at", limit: 50 }),
    ]);
    setRewards(r.items || []);
    setHistory(h.items || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (search.new) {
      setDialog({ open: true, reward: null });
      navigate({ to: "/rewards", search: {}, replace: true });
    }
  }, [search.new, navigate]);

  const save = async (payload, id) => {
    if (id) await localBackend.entities.Reward.update(id, payload);
    else await localBackend.entities.Reward.create(payload);
    await load();
  };

  const remove = async (reward) => {
    await localBackend.entities.Reward.delete(reward.id);
    setDialog({ open: false, reward: null });
    await load();
  };

  const redeem = async () => {
    if (!confirm) return;
    if (confirm.cost > points) {
      toast.error("Not enough points yet.");
      return;
    }
    setBusy(true);
    try {
      const redemption = await localBackend.entities.Redemption.create({
        reward_id: confirm.id,
        title: confirm.title,
        cost: confirm.cost,
        category: confirm.category || "",
        redeemed_at: new Date().toISOString(),
      });
      await addPoints({
        delta: -Math.abs(confirm.cost),
        kind: "redeem",
        reason: `Redeemed: ${confirm.title}`,
        ref_id: `redeem:${redemption.id}`,
      });
      await Promise.all([load(), refreshPoints()]);
      setConfirm(null);
      toast.success("Enjoy it — you earned it.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Reward shop"
        subtitle="Spend what you earned on things that actually feel good."
        action={
          <Btn onClick={() => setDialog({ open: true, reward: null })}>
            <Plus className="h-4 w-4" />
            New reward
          </Btn>
        }
      />

      <div className="mb-5 flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3">
        <span className="grid h-10 w-10 place-items-center rounded-full" style={{ background: "var(--soft)", color: "var(--brand)" }}>
          <Sparkles className="h-5 w-5" />
        </span>
        <div>
          <p className="font-heading text-xl font-semibold">{points} pts</p>
          <p className="text-[11px] text-muted">available to spend</p>
        </div>
      </div>

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl border border-line bg-surface" />
          ))}
        </div>
      ) : rewards.length === 0 ? (
        <EmptyState
          icon={Gift}
          title="No rewards yet"
          text="Add a few things worth working toward — a film night, a long walk, a new notebook."
          action={
            <Btn onClick={() => setDialog({ open: true, reward: null })}>
              <Plus className="h-4 w-4" />
              Add a reward
            </Btn>
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {rewards.map((reward) => {
            const affordable = reward.cost <= points;
            return (
              <div key={reward.id} className="flex flex-col rounded-2xl border border-line bg-surface p-4">
                <div className="flex items-start justify-between">
                  <span className="rounded-full px-2 py-0.5 text-[10px] uppercase tracking-wide" style={{ background: "var(--soft)", color: "var(--muted)" }}>
                    {reward.category || "Treat"}
                  </span>
                  <button type="button" onClick={() => setDialog({ open: true, reward })} aria-label="Edit reward" className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-soft hover:text-ink">
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                </div>
                <h2 className="mt-2 font-heading text-[16px] font-semibold">{reward.title}</h2>
                {reward.note && <p className="mt-0.5 line-clamp-2 text-[12px] text-muted">{reward.note}</p>}
                <div className="mt-auto flex items-center justify-between pt-3">
                  <span className="text-[13px] font-medium">{reward.cost} pts</span>
                  <Btn size="sm" variant={affordable ? "primary" : "outline"} disabled={!affordable} onClick={() => setConfirm(reward)}>
                    {affordable ? "Redeem" : "Not yet"}
                  </Btn>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <section className="mt-6">
        <h2 className="mb-2 text-lg">History</h2>
        {history.length === 0 ? (
          <p className="text-sm text-muted">Nothing redeemed yet.</p>
        ) : (
          <ul className="overflow-hidden rounded-2xl border border-line bg-surface">
            {history.map((h) => (
              <li key={h.id} className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5 text-[13px] last:border-b-0">
                <span className="min-w-0">
                  <span className="block truncate">{h.title}</span>
                  <span className="block text-[11px] text-muted">
                    {h.redeemed_at ? formatJalali(isoDate(new Date(h.redeemed_at))) : ""}
                  </span>
                </span>
                <span className="shrink-0 text-muted">−{h.cost} pts</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <RewardDialog
        open={dialog.open}
        reward={dialog.reward}
        onClose={() => setDialog({ open: false, reward: null })}
        onSaved={save}
        onDelete={remove}
      />

      <Modal
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title="Redeem this reward?"
        subtitle={confirm ? `${confirm.cost} points will leave your balance.` : ""}
        footer={
          <div className="flex justify-end gap-2">
            <Btn variant="outline" onClick={() => setConfirm(null)}>
              Not now
            </Btn>
            <Btn onClick={redeem} disabled={busy}>
              {busy ? "Redeeming…" : "Yes, redeem"}
            </Btn>
          </div>
        }
      >
        <p className="text-sm">
          <span className="font-medium">{confirm?.title}</span> — you have {points} points.
        </p>
      </Modal>
    </div>
  );
}
