import { test } from "node:test";
import assert from "node:assert/strict";
import { answerGuide } from "./guide.js";
import { answerQuestion } from "./questions.js";

const kind = (q, opts) => answerGuide(q, opts)?.kind ?? null;

test("the reported question: emptying the balance is a how-to, not a balance lookup", () => {
  const r = answerGuide("bagaimana cara mengosongkan saldo saya?");
  assert.equal(r.kind, "guide-reset");
  assert.equal(r.link.to, "/settings#saldo");
  assert.equal(r.items.length, 2);
  for (const q of ["reset saldo", "kosongkan saldoku", "saya mau saldo jadi 0", "hapus semua transaksi", "mulai dari nol lagi dong", "gimana caranya biar saldo jadi nol"]) {
    assert.equal(kind(q), "guide-reset", q);
  }
});

test("balance corrections and negative balance", () => {
  assert.equal(kind("saldo saya tidak sesuai dengan uang asli"), "guide-adjust");
  assert.equal(kind("cara atur saldo awal"), "guide-adjust");
  assert.equal(kind("kenapa saldoku minus"), "guide-negative");
});

test("how-to questions about app features", () => {
  assert.equal(kind("gimana cara hapus transaksi"), "guide-delete");
  assert.equal(kind("cara edit transaksi yang salah"), "guide-edit");
  assert.equal(kind("bagaimana cara mencatat pengeluaran"), "guide-record");
  assert.equal(kind("mic tidak bisa"), "guide-voice");
  assert.equal(kind("cara bikin tabungan"), "guide-savings");
  assert.equal(kind("cara ganti tema gelap"), "guide-theme");
  assert.equal(kind("lupa kata sandi"), "guide-password");
  assert.match(answerGuide("lupa password").answer, /Lupa kata sandi/);
  assert.equal(kind("cara logout"), "guide-logout");
  assert.equal(kind("bisa ekspor ke excel?"), "guide-export");
  assert.equal(kind("cara install di android"), "guide-android");
  assert.match(answerGuide("izin mikrofon ditolak", { native: true }).answer, /Izinkan mikrofon/);
});

test("new features: budget, export, reminder, hiding the balance, repeated transactions", () => {
  assert.equal(kind("cara atur anggaran bulanan"), "guide-budget");
  assert.equal(kind("gimana bikin budget makan"), "guide-budget");
  assert.equal(answerGuide("cara atur anggaran").link.to, "/analytics#anggaran");
  assert.match(answerGuide("bisa download ke excel?").answer, /Unduh CSV/);
  assert.match(answerGuide("cara ekspor csv", { native: true }).answer, /Download\/SI-MAUNG/);
  assert.equal(kind("cara pasang pengingat"), "guide-reminder");
  assert.match(answerGuide("ingatkan aku tiap malam").answer, /aplikasi Android/);
  assert.match(answerGuide("ingatkan aku tiap malam", { native: true }).answer, /Pengingat harian/);
  assert.equal(kind("cara sembunyikan saldo"), "guide-privacy");
  assert.equal(kind("transaksi rutin tiap hari gimana"), "guide-repeat");
  // the numbers stay with the question engine
  assert.equal(answerGuide("sisa anggaran bulan ini berapa?"), null);
  assert.equal(answerGuide("anggaran makan masih berapa"), null);
});

test("finance questions are left to the question engine", () => {
  for (const q of [
    "berapa saldo saya",
    "saldoku tinggal berapa",
    "berapa pengeluaran bulan ini",
    "bagaimana progres tabungan saya",
    "kategori pengeluaran terbesar bulan ini",
    "transaksi terakhir apa",
    "bulan ini lebih boros dari bulan lalu?",
    "uang keluar minggu ini berapa",
  ]) {
    assert.equal(answerGuide(q), null, q);
  }
  assert.equal(answerQuestion("berapa saldo saya", { transactions: [] }).handled, true);
});
