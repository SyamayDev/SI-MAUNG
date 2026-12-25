import { test } from "node:test";
import assert from "node:assert/strict";
import { balanceAdjustment } from "./adjust.js";
import { validateTransaction } from "./validate.js";

const today = new Date(2026, 11, 25, 9, 0);

test("emptying a positive balance records one expense of the whole balance", () => {
  const tx = balanceAdjustment(2_505_000, 0, { today });
  assert.deepEqual(tx, { type: "expense", amount: 2_505_000, description: "Penyesuaian saldo", category: "other", transaction_date: "2026-12-25", notes: null });
  assert.equal(validateTransaction(tx, { today }).valid, true);
});

test("a negative balance moved to zero, or up to a target, is income", () => {
  assert.equal(balanceAdjustment(-150_000, 0, { today }).type, "income");
  assert.equal(balanceAdjustment(-150_000, 0, { today }).amount, 150_000);
  assert.equal(balanceAdjustment(100_000, 600_000, { today }).amount, 500_000);
});

test("nothing to do when the balance already matches", () => {
  assert.equal(balanceAdjustment(0, 0, { today }), null);
  assert.equal(balanceAdjustment(42_000, 42_000, { today }), null);
});
