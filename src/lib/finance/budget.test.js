import { test } from "node:test";
import assert from "node:assert/strict";
import { budgetCrossings, budgetStatus, crossingMessage, hasBudget, normalizeBudget, suggestBudget, validateBudget } from "./budget.js";

// Synthetic data only. "Today" is Thursday 10 December 2026 (31-day month → 22 days left incl. today).
const NOW = new Date(2026, 11, 10, 9, 0);
const tx = (id, type, amount, category, date) => ({ id, type, amount, category, description: `t${id}`, transaction_date: date });
const TX = [
  tx(1, "income", 5_000_000, "salary", "2026-12-01"),
  tx(2, "expense", 900_000, "food", "2026-12-03"),
  tx(3, "expense", 300_000, "transportation", "2026-12-05"),
  tx(4, "expense", 200_000, "bills", "2026-12-09"),
  tx(5, "expense", 999_000, "food", "2026-11-28"), // last month: not counted
];

test("normalizing drops junk and unknown categories", () => {
  assert.deepEqual(normalizeBudget({ total: "3000000", categories: { food: 1_000_000, salary: 5, nope: 1, transportation: -4, bills: 1.5 } }), { total: 3_000_000, categories: { food: 1_000_000 } });
  assert.deepEqual(normalizeBudget(undefined), { total: null, categories: {} });
  assert.equal(hasBudget(normalizeBudget(null)), false);
  assert.equal(hasBudget({ total: null, categories: { food: 1 } }), true);
});

test("validation: empty means no limit, bad numbers are errors, over-allocation is a warning", () => {
  const ok = validateBudget({ total: 2_000_000, categories: { food: 1_500_000, transportation: null, bills: 0 } });
  assert.equal(ok.valid, true);
  assert.deepEqual(ok.value, { total: 2_000_000, categories: { food: 1_500_000 } });
  assert.equal(ok.warning, "");
  assert.match(validateBudget({ total: 1_000_000, categories: { food: 800_000, bills: 400_000 } }).warning, /lebih besar dari anggaran total/);
  const bad = validateBudget({ total: 10.5, categories: { food: 2_000_000_000_000 } });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.total && bad.errors.food);
});

test("status of this month: spent, remaining, per day, state per limit", () => {
  const s = budgetStatus(TX, { total: 2_000_000, categories: { food: 1_000_000, transportation: 300_000, bills: 1_000_000 } }, NOW);
  assert.equal(s.label, "Desember 2026");
  assert.equal(s.spent, 1_400_000);
  assert.equal(s.daysLeft, 22);
  assert.equal(s.total.remaining, 600_000);
  assert.equal(s.total.perDay, Math.floor(600_000 / 22));
  assert.equal(s.total.state, "ok");
  // sorted by how full they are
  assert.deepEqual(s.categories.map((c) => [c.category, c.state]), [["transportation", "near"], ["food", "near"], ["bills", "ok"]]);
  assert.equal(s.categories[0].perDay, 0); // nothing left
  assert.equal(s.projection, Math.round((1_400_000 / 10) * 31));
  assert.equal(budgetStatus(TX, {}, NOW), null);
});

test("no projection in the first days of a month", () => {
  const third = new Date(2026, 11, 3);
  const early = budgetStatus(TX.filter((t) => t.transaction_date <= "2026-12-03"), { total: 2_000_000 }, third);
  assert.equal(early.projection, null);
  assert.equal(early.spent, 900_000);
  assert.equal(early.daysLeft, 29);
});

test("crossings fire once per escalation", () => {
  // before: total 1,4 jt / 2 jt (ok), food 0,9 jt / 1 jt (near)
  const budget = { total: 2_000_000, categories: { food: 1_000_000 } };
  const before = budgetStatus(TX, budget, NOW);
  const after = budgetStatus([...TX, tx(6, "expense", 200_000, "food", "2026-12-10")], budget, NOW);
  const crossed = budgetCrossings(before, after);
  assert.deepEqual(crossed.map((c) => [c.key, c.state]), [["food", "over"], ["total", "near"]]);
  assert.match(crossingMessage(crossed[0], after.daysLeft), /^Anggaran Makanan & Minuman terlampaui Rp\s?100\.000 bulan ini\.$/);
  assert.match(crossingMessage(crossed[1], after.daysLeft), /^Anggaran Desember 2026 sudah 80% terpakai\. Sisa Rp\s?400\.000 untuk 22 hari lagi\.$/);
  // nothing new → nothing to say
  assert.deepEqual(budgetCrossings(after, after), []);
  assert.deepEqual(budgetCrossings(null, after), []);
});

test("suggestion: average of the last complete months with expenses, rounded up", () => {
  const history = [
    tx(10, "expense", 1_234_000, "food", "2026-11-05"),
    tx(11, "expense", 100_000, "transportation", "2026-11-06"),
    tx(12, "expense", 1_000_000, "food", "2026-10-07"),
    tx(13, "expense", 50_000, "food", "2026-12-02"), // current month is ignored
  ];
  const s = suggestBudget(history, NOW);
  assert.equal(s.months, 2);
  assert.deepEqual(s.categories, { food: 1_120_000, transportation: 50_000 });
  assert.equal(s.total, 1_170_000);
  assert.equal(suggestBudget([], NOW), null);
});
