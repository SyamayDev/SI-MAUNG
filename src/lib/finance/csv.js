/**
 * Transactions as a CSV file for Excel / Google Sheets: UTF-8 with BOM and ";"
 * as separator (what Excel expects in Indonesian locale; Sheets detects it),
 * plain numbers without thousand separators, ISO dates, oldest first.
 * Text typed by the user is guarded against spreadsheet formula injection.
 */
import { categoryLabel } from "./categories.js";
import { toLocalISODate } from "./dates.js";

const SEP = ";";
const HEADER = ["Tanggal", "Jenis", "Kategori", "Keterangan", "Nominal", "Arus (+/-)", "Catatan", "Dicatat lewat"];
const SOURCE = { manual: "Manual", voice: "Suara", text: "Ketik", ai: "AI" };

/** One text cell: formulas neutralised, quoted when it contains the separator, quotes or line breaks. */
export function csvCell(value) {
  let s = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[";\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function transactionsToCsv(transactions) {
  const rows = [...transactions]
    .sort((a, b) => String(a.transaction_date).localeCompare(String(b.transaction_date)) || String(a.created_at || "").localeCompare(String(b.created_at || "")))
    .map((t) => {
      const amount = Math.round(Number(t.amount) || 0);
      return [
        csvCell(t.transaction_date),
        t.type === "income" ? "Pemasukan" : "Pengeluaran",
        csvCell(categoryLabel(t.category)),
        csvCell(t.description),
        String(amount),
        String(t.type === "income" ? amount : -amount),
        csvCell(t.notes || ""),
        SOURCE[t.source] || "",
      ].join(SEP);
    });
  return `\uFEFF${[HEADER.join(SEP), ...rows].join("\r\n")}\r\n`;
}

/** "SI-MAUNG-transaksi-2026-12-25.csv" (suffix e.g. "-riwayat"). */
export const csvFileName = (now = new Date(), suffix = "") => `SI-MAUNG-transaksi${suffix}-${toLocalISODate(now)}.csv`;
