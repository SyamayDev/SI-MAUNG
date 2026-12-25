/**
 * Monthly spending budget ("anggaran"): an optional overall limit and optional
 * limits per expense category. It is stored in the account's user metadata
 * (auth user_metadata.budget, like full_name), so it follows the user to the
 * web and the Android app without a database migration. Everything here is
 * computed from the user's own expenses in the current calendar month.
 */
import { CATEGORIES, categoryLabel } from "./categories.js";
import { addMonths, endOfMonth, MONTHS_ID, startOfMonth, toLocalISODate } from "./dates.js";
import { formatRupiah } from "./format.js";
import { inRange } from "./summary.js";
import { LIMITS } from "./validate.js";

/** Expense categories a budget can be set for, in the order the form shows them. */
export const BUDGET_CATEGORIES = CATEGORIES.filter((c) => c.kinds.includes("expense")).map((c) => c.value);
/** From this share of a limit on, a budget is "near" (hampir habis). */
export const NEAR = 0.8;

const positiveInt = (v) => {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 && n <= LIMITS.maxAmount ? n : null;
};

/** Whatever is stored (possibly from an older version) → { total: number|null, categories: { food: 1500000, … } } */
export function normalizeBudget(raw) {
  const total = positiveInt(raw?.total);
  const categories = {};
  for (const key of BUDGET_CATEGORIES) {
    const n = positiveInt(raw?.categories?.[key]);
    if (n) categories[key] = n;
  }
  return { total, categories };
}

export const hasBudget = (budget) => Boolean(budget && (budget.total || Object.keys(budget.categories || {}).length));

/**
 * Form values (number | null per field) → what is saved. Empty fields mean "no limit".
 * @returns {{ valid: boolean, errors: Record<string,string>, value: object, warning: string }}
 */
export function validateBudget(input) {
  const errors = {};
  const read = (key, v) => {
    if (v === null || v === undefined || v === "" || v === 0) return null;
    const n = Number(v);
    if (!Number.isInteger(n) || n < 0) errors[key] = "Isi nominal rupiah bulat.";
    else if (n > LIMITS.maxAmount) errors[key] = "Nominal terlalu besar.";
    else return n;
    return null;
  };
  const total = read("total", input?.total);
  const categories = {};
  for (const key of BUDGET_CATEGORIES) {
    const n = read(key, input?.categories?.[key]);
    if (n) categories[key] = n;
  }
  const sum = Object.values(categories).reduce((s, n) => s + n, 0);
  const warning = total && sum > total ? `Jumlah anggaran per kategori (${formatRupiah(sum)}) lebih besar dari anggaran total (${formatRupiah(total)}).` : "";
  return { valid: Object.keys(errors).length === 0, errors, value: { total, categories }, warning };
}

function line(limit, spent, daysLeft) {
  const remaining = limit - spent;
  const ratio = spent / limit;
  return {
    limit,
    spent,
    remaining,
    ratio,
    state: ratio > 1 ? "over" : ratio >= NEAR ? "near" : "ok",
    // what can still be spent per day, today included
    perDay: remaining > 0 ? Math.floor(remaining / daysLeft) : 0,
  };
}

/**
 * Where the budget stands this month (null when no budget is set).
 * `total` is null when only category limits exist; `categories` is sorted by how full they are.
 */
export function budgetStatus(transactions, budget, now = new Date()) {
  const b = normalizeBudget(budget);
  if (!hasBudget(b)) return null;
  const from = toLocalISODate(startOfMonth(now));
  const to = toLocalISODate(endOfMonth(now));
  const expenses = inRange(transactions, from, to).filter((t) => t.type === "expense");
  const byCategory = new Map();
  let spent = 0;
  for (const t of expenses) {
    const amount = Number(t.amount) || 0;
    spent += amount;
    byCategory.set(t.category || "other", (byCategory.get(t.category || "other") || 0) + amount);
  }
  const daysInMonth = endOfMonth(now).getDate();
  const day = now.getDate();
  const daysLeft = daysInMonth - day + 1;
  return {
    label: `${MONTHS_ID[now.getMonth()]} ${now.getFullYear()}`,
    from,
    to,
    day,
    daysInMonth,
    daysLeft,
    spent,
    expenseCount: expenses.length,
    total: b.total ? line(b.total, spent, daysLeft) : null,
    categories: Object.entries(b.categories)
      .map(([category, limit]) => ({ category, label: categoryLabel(category), ...line(limit, byCategory.get(category) || 0, daysLeft) }))
      .sort((x, y) => y.ratio - x.ratio || x.label.localeCompare(y.label, "id")),
    // Straight-line estimate, only after a few days so one big purchase on the 1st is not read as a trend.
    projection: day >= 5 && spent > 0 ? Math.round((spent / day) * daysInMonth) : null,
  };
}

const RANK = { ok: 0, near: 1, over: 2 };

/**
 * Limits that just got worse between two statuses (ok → near, near → over, ok → over):
 * the moments worth a notice after a transaction is saved.
 */
export function budgetCrossings(before, after) {
  if (!before || !after || before.label !== after.label) return [];
  const out = [];
  const check = (key, label, prev, next) => {
    if (prev && next && RANK[next.state] > RANK[prev.state]) out.push({ ...next, key, label });
  };
  check("total", `Anggaran ${after.label}`, before.total, after.total);
  const prevCats = new Map(before.categories.map((c) => [c.category, c]));
  for (const c of after.categories) check(c.category, `Anggaran ${c.label}`, prevCats.get(c.category), c);
  return out.sort((a, b) => RANK[b.state] - RANK[a.state]);
}

/** The sentence shown for a crossing. */
export function crossingMessage(c, daysLeft) {
  if (c.state === "over") return `${c.label} terlampaui ${formatRupiah(-c.remaining)} bulan ini.`;
  return `${c.label} sudah ${Math.floor(c.ratio * 100)}% terpakai. Sisa ${formatRupiah(c.remaining)} untuk ${daysLeft} hari lagi.`;
}

const roundUp = (n) => Math.ceil(n / 10_000) * 10_000;

/**
 * A starting point for the form: the average monthly spending per category over the last
 * three complete months that have expenses, rounded up to Rp10.000. Null without history.
 */
export function suggestBudget(transactions, now = new Date()) {
  const months = [];
  for (let i = 1; i <= 3; i++) {
    const first = startOfMonth(addMonths(now, -i));
    const list = inRange(transactions, toLocalISODate(first), toLocalISODate(endOfMonth(first))).filter((t) => t.type === "expense");
    if (list.length) months.push(list);
  }
  if (!months.length) return null;
  const sums = new Map();
  for (const list of months) for (const t of list) sums.set(t.category || "other", (sums.get(t.category || "other") || 0) + (Number(t.amount) || 0));
  const categories = {};
  for (const key of BUDGET_CATEGORIES) {
    const avg = (sums.get(key) || 0) / months.length;
    if (avg > 0) categories[key] = roundUp(avg);
  }
  const total = roundUp(Object.values(categories).reduce((s, n) => s + n, 0));
  return { total, categories, months: months.length };
}
