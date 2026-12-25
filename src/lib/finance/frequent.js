/**
 * "Sering dicatat": the transactions a user repeats (same type, category,
 * description and amount) in recent weeks — offered as one-tap drafts in the
 * capture sheet. Nothing is saved from here: a template only fills the form.
 */
import { addDays, toLocalISODate } from "./dates.js";
import { ADJUSTMENT_DESCRIPTION } from "./adjust.js";

const norm = (s) => String(s || "").toLowerCase().replace(/\s+/g, " ").trim();

/** @returns {{ type, amount, category, description, count }[]} most repeated first */
export function frequentTemplates(transactions, { now = new Date(), days = 60, limit = 3, minCount = 2 } = {}) {
  const from = toLocalISODate(addDays(now, -(days - 1)));
  const groups = new Map();
  for (const t of transactions) {
    const date = String(t.transaction_date || "");
    if (date < from || t.description === ADJUSTMENT_DESCRIPTION) continue;
    const amount = Number(t.amount) || 0;
    if (amount <= 0 || !norm(t.description)) continue;
    const key = [t.type, t.category, norm(t.description), amount].join("|");
    const g = groups.get(key) || { count: 0, last: "", tx: t };
    g.count += 1;
    if (date >= g.last) {
      g.last = date;
      g.tx = t;
    }
    groups.set(key, g);
  }
  return [...groups.values()]
    .filter((g) => g.count >= minCount)
    .sort((a, b) => b.count - a.count || b.last.localeCompare(a.last))
    .slice(0, limit)
    .map(({ tx, count }) => ({ type: tx.type, amount: Number(tx.amount), category: tx.category, description: tx.description, count }));
}
