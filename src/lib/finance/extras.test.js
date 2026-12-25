import { test } from "node:test";
import assert from "node:assert/strict";
import { frequentTemplates } from "./frequent.js";
import { csvCell, csvFileName, transactionsToCsv } from "./csv.js";
import { formatTime, parseTime, planReminders, recordedOn, REMINDER_IDS } from "../reminderPlan.js";

// Synthetic data only. "Today" is Friday 25 December 2026.
const NOW = new Date(2026, 11, 25, 9, 0);
const tx = (id, type, amount, category, description, date, extra = {}) => ({ id, type, amount, category, description, transaction_date: date, ...extra });

test("frequent: repeated transactions become one-tap templates, most repeated first", () => {
  const list = [
    tx(1, "expense", 15_000, "transportation", "Ojek ke kantor", "2026-12-24"),
    tx(2, "expense", 15_000, "transportation", "ojek  ke kantor", "2026-12-23"),
    tx(3, "expense", 15_000, "transportation", "Ojek ke kantor", "2026-12-22"),
    tx(4, "expense", 25_000, "food", "Kopi susu", "2026-12-20"),
    tx(5, "expense", 25_000, "food", "Kopi susu", "2026-12-18"),
    tx(6, "expense", 30_000, "food", "Kopi susu", "2026-12-17"), // other amount: other template
    tx(7, "expense", 50_000, "food", "Makan", "2026-09-01"), // too old
    tx(8, "expense", 50_000, "food", "Makan", "2026-09-02"),
    tx(9, "expense", 2_000_000, "other", "Penyesuaian saldo", "2026-12-21"),
    tx(10, "expense", 2_000_000, "other", "Penyesuaian saldo", "2026-12-22"),
  ];
  const t = frequentTemplates(list, { now: NOW });
  assert.deepEqual(
    t.map((x) => [x.description, x.amount, x.count]),
    [
      ["Ojek ke kantor", 15_000, 3],
      ["Kopi susu", 25_000, 2],
    ]
  );
  assert.equal(t[0].category, "transportation");
  assert.deepEqual(frequentTemplates([], { now: NOW }), []);
});

test("csv: header, BOM, separator, numbers, signed flow, oldest first", () => {
  const csv = transactionsToCsv([
    tx(2, "expense", 25_000, "food", "Kopi; susu", "2026-12-20", { source: "voice", notes: 'kata "enak"' }),
    tx(1, "income", 3_000_000, "salary", "Gaji", "2026-12-01", { source: "manual" }),
  ]);
  assert.ok(csv.startsWith("\uFEFFTanggal;Jenis;Kategori;Keterangan;Nominal;Arus (+/-);Catatan;Dicatat lewat\r\n"));
  const lines = csv.slice(1).trim().split("\r\n");
  assert.equal(lines.length, 3);
  assert.equal(lines[1], "2026-12-01;Pemasukan;Gaji & Honor;Gaji;3000000;3000000;;Manual");
  assert.equal(lines[2], '2026-12-20;Pengeluaran;Makanan & Minuman;"Kopi; susu";25000;-25000;"kata ""enak""";Suara');
});

test("csv: formulas typed by the user are neutralised", () => {
  assert.equal(csvCell("=HYPERLINK(\"x\")"), "\"'=HYPERLINK(\"\"x\"\")\"");
  assert.equal(csvCell("+62 812"), "'+62 812");
  assert.equal(csvCell("@sum"), "'@sum");
  assert.equal(csvCell("Beli pulsa"), "Beli pulsa");
  assert.equal(csvFileName(NOW), "SI-MAUNG-transaksi-2026-12-25.csv");
  assert.equal(csvFileName(NOW, "-riwayat"), "SI-MAUNG-transaksi-riwayat-2026-12-25.csv");
});

test("reminders: seven days ahead, today skipped when recorded or already past", () => {
  const plan = planReminders({ now: NOW, time: "20:00" });
  assert.equal(plan.length, REMINDER_IDS.length);
  assert.deepEqual([plan[0].getDate(), plan[0].getHours(), plan[0].getMinutes()], [25, 20, 0]);
  assert.equal(plan[6].getDate(), 31);
  const recorded = planReminders({ now: NOW, time: "20:00", recordedToday: true });
  assert.equal(recorded[0].getDate(), 26);
  assert.equal(recorded.length, 7);
  const late = planReminders({ now: new Date(2026, 11, 31, 21, 0), time: "20:30" });
  assert.deepEqual([late[0].getFullYear(), late[0].getMonth(), late[0].getDate(), late[0].getMinutes()], [2027, 0, 1, 30]);
  assert.deepEqual(parseTime("7:05"), [7, 5]);
  assert.deepEqual(parseTime("25:00"), [20, 0]);
  assert.equal(formatTime("7:05"), "07.05");
});

test("recordedOn uses when a transaction was saved", () => {
  const savedToday = { transaction_date: "2026-12-20", created_at: new Date(2026, 11, 25, 8, 0).toISOString() };
  const oldRow = { transaction_date: "2026-12-25" };
  assert.equal(recordedOn([savedToday], "2026-12-25"), true);
  assert.equal(recordedOn([oldRow], "2026-12-25"), true);
  assert.equal(recordedOn([{ transaction_date: "2026-12-24", created_at: new Date(2026, 11, 24, 8).toISOString() }], "2026-12-25"), false);
});
