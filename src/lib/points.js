import { localBackend } from "@/api/localClient";

export const POINTS = {
  task: 10,
  taskHigh: 5,
  habit: 5,
  focusPerFiveMin: 1,
  flashcard: 2,
  courseItem: 15,
};

export async function addPoints({ delta, kind, reason, ref_id }) {
  if (!delta) return null;
  return localBackend.entities.Ledger.create({
    delta: Math.round(delta),
    kind: kind || "other",
    reason: reason || "",
    ref_id: ref_id || "",
  });
}

// Reverses everything ever booked under one ref, so an undo leaves the balance where it was.
export async function reversePoints(refId) {
  if (!refId) return;
  const page = await localBackend.entities.Ledger.filter({ ref_id: refId }, { limit: 50 });
  const sum = (page.items || []).reduce((acc, row) => acc + (row.delta || 0), 0);
  if (sum !== 0) {
    await localBackend.entities.Ledger.create({
      delta: -sum,
      kind: "undo",
      reason: "Undone",
      ref_id: refId,
    });
  }
}

export async function getBalance() {
  const res = await localBackend.entities.Ledger.aggregate({ sum: ["delta"] });
  const total = res?.rows?.[0]?.sum_delta || 0;
  return Math.max(0, Math.round(total));
}

export async function getEarned() {
  const res = await localBackend.entities.Ledger.aggregate({ query: { delta: { $gt: 0 } }, sum: ["delta"] });
  return Math.round(res?.rows?.[0]?.sum_delta || 0);
}

export const levelFor = (earned) => Math.floor(Math.sqrt(Math.max(0, earned) / 100)) + 1;
export const levelProgress = (earned) => {
  const level = levelFor(earned);
  const floor = (level - 1) ** 2 * 100;
  const next = level ** 2 * 100;
  return Math.min(100, Math.max(0, ((earned - floor) / (next - floor)) * 100));
};
