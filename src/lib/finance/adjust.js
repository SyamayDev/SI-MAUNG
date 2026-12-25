/**
 * "Sesuaikan saldo": the one transaction that moves the recorded balance
 * (income − expense of all records) to the amount the user really has.
 * History is kept; the difference is recorded as "Penyesuaian saldo".
 */
import { toLocalISODate } from "./dates.js";

export const ADJUSTMENT_DESCRIPTION = "Penyesuaian saldo";

/** @returns {null | object} null when the balance already matches */
export function balanceAdjustment(currentBalance, targetBalance, { today = new Date() } = {}) {
  const diff = Math.round(Number(targetBalance) - Number(currentBalance));
  if (!Number.isFinite(diff) || diff === 0) return null;
  return {
    type: diff > 0 ? "income" : "expense",
    amount: Math.abs(diff),
    description: ADJUSTMENT_DESCRIPTION,
    category: "other",
    transaction_date: toLocalISODate(today),
    notes: null,
  };
}
