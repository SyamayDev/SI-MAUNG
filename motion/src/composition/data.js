/**
 * Every number drawn by the film's own charts comes from the same synthetic
 * dataset as the captured screens, computed with the APP'S OWN summary
 * functions (../../src/lib/finance) — so charts and UI always agree.
 */
import { demoTransactions, DEMO_GOALS } from "../data/demoData.js";
import { categoryBreakdown, inRange, monthSummary, monthlySeries, totals } from "@app/lib/finance/summary.js";
import { categoryColor } from "@app/lib/finance/categories.js";
import { formatRupiah, formatSigned } from "@app/lib/finance/format.js";

const NOW = new Date(2026, 9, 28, 10, 0);
const all = demoTransactions({ includeVoiceDemo: true });
const before = demoTransactions({ includeVoiceDemo: false });

const october = monthSummary(all, NOW);
const octoberTx = inRange(all, october.from, october.to);
const categories = categoryBreakdown(octoberTx, "expense").map((c) => ({ ...c, color: categoryColor(c.category) }));
const series12 = monthlySeries(all, new Date(2025, 10, 1), NOW);
const weekFood = inRange(all, "2026-10-26", "2026-10-28").filter((t) => t.type === "expense" && t.category === "food");
const laptop = DEMO_GOALS[0];

export const DATA = {
  balanceBefore: totals(before).net,
  balanceAfter: totals(all).net,
  october,
  categories,
  series12,
  weekFood: weekFood.reduce((s, t) => s + t.amount, 0),
  laptop,
  deposit: 400_000,
  chips: ["Rp25.000", "+Rp3.500.000", "−Rp50.000", "+Rp1.250.000", "Rp45.000", "−Rp18.000", "Rp150.000", "−Rp28.000"],
};

export const fmt = { rupiah: formatRupiah, signed: formatSigned };

/** Rupiah without the space Intl inserts (for big display numbers): "Rp3.500.000". */
export const rp = (n) => `Rp${Math.round(n).toLocaleString("id-ID")}`;

// Consistency checks against what the captured screens show (fail loudly).
const expect = (label, got, want) => {
  if (got !== want) throw new Error(`Data demo tidak cocok dengan UI (${label}): ${got} ≠ ${want}`);
};
expect("saldo sebelum", DATA.balanceBefore, 21_681_000);
expect("saldo sesudah", DATA.balanceAfter, 25_181_000);
expect("pemasukan Oktober", october.income, 4_750_000);
expect("pengeluaran Oktober", october.expense, 1_898_000);
expect("makan minggu ini", DATA.weekFood, 40_000);
