/**
 * SI-MAUNG Product Reel — master timeline (no voice-over).
 *
 * Everything is placed on the musical grid of the original score:
 * 128 BPM, 4/4, 48 bars = exactly 90.000 s. A bar is 1.875 s, a beat
 * 0.46875 s. Scene cuts, morphs and highlights land on downbeats or on
 * beats inside a bar, so picture and music move together.
 */
export const BPM = 128;
export const BEAT = 60 / BPM; // 0.46875 s
export const BAR = BEAT * 4; // 1.875 s
export const BARS = 48;
export const DURATION = BARS * BAR; // 90 s
export const FPS = 30;
export const FRAMES = Math.round(DURATION * FPS); // 2700

/** Time of bar `bar` (0-based) + `beat` beats. */
export const B = (bar, beat = 0) => (bar * 4 + beat) * BEAT;

/** Motion tokens (seconds). One vocabulary for the whole film. */
export const TOKENS = {
  quick: 0.28, // small UI responses: highlight jumps, taps
  move: 0.55, // standard object move / card lift
  morph: 0.7, // container and shape morphs
  wipe: 0.6, // background circle wipes
  textIn: 0.6, // headline word rise
  textStagger: 0.05,
  textOut: 0.32,
};

/** Seven acts (brief §7), bar-aligned. */
export const ACTS = [
  { id: "A1", name: "Hook & identitas", from: B(0), to: B(4) },
  { id: "A2", name: "Produk muncul", from: B(4), to: B(9) },
  { id: "A3", name: "Catat transaksi lewat suara", from: B(9), to: B(19) },
  { id: "A4", name: "Dasbor & wawasan", from: B(19), to: B(28) },
  { id: "A5", name: "Tujuan tabungan", from: B(28), to: B(36) },
  { id: "A6", name: "Rekap fitur", from: B(36), to: B(42) },
  { id: "A7", name: "Merek & ajakan (QR)", from: B(42), to: B(48) },
];

/**
 * Headlines: one at a time, always in the reserved title zone
 * (y 250–460) except the opening hook, which is the hero itself.
 * `*…*` marks the accent words (italic, amber).
 */
export const HEADLINES = [
  { id: "h2a", t0: B(4, 1), t1: B(6), lines: ["Pencatat keuangan", "*pribadimu.*"] },
  { id: "h2b", t0: B(6), t1: B(8), lines: ["Saldo & arus,", "*sekali lihat.*"] },
  { id: "h3a", t0: B(8), t1: B(12), lines: ["Catat uang,", "*cukup ngomong.*"] },
  { id: "h3b", t0: B(12), t1: B(15), lines: ["Langsung jadi", "*transaksi.*"] },
  { id: "h3c", t0: B(15), t1: B(16, 2), lines: ["Saldo ikut", "*diperbarui.*"] },
  { id: "h3d", t0: B(16, 2), t1: B(18, 2), lines: ["Masuk & keluar,", "*tercatat rapi.*"] },
  { id: "h4a", t0: B(19), t1: B(21), lines: ["Uangmu ke mana?", "*Kini kelihatan.*"] },
  { id: "h4b", t0: B(21), t1: B(23), lines: ["Lihat kategori", "*terbesarmu.*"] },
  { id: "h4c", t0: B(23), t1: B(25), lines: ["Tren hingga", "*12 bulan.*"] },
  { id: "h4d", t0: B(25), t1: B(27), lines: ["Plus wawasan", "*dari catatanmu.*"] },
  { id: "h5a", t0: B(28), t1: B(30, 2), lines: ["Punya tujuan?", "*Pantau progresnya.*"] },
  { id: "h5b", t0: B(30, 2), t1: B(33), lines: ["Setor rutin,", "*progres terpantau.*"] },
  { id: "h5c", t0: B(33), t1: B(35, 2), lines: ["Semua tujuan,", "*satu layar.*"] },
  { id: "h6a", t0: B(36), t1: B(38), lines: ["Catat", "*transaksi.*"] },
  { id: "h6b", t0: B(38), t1: B(40), lines: ["Pantau", "*pengeluaran.*"] },
  { id: "h6c", t0: B(40), t1: B(41, 2), lines: ["Atur tujuan", "*tabungan.*"] },
];

/** Key moments shared by picture, sound effects and QA. */
export const EVENTS = {
  open: 0,
  leak: [B(1, 0), B(1, 1), B(1, 2)],
  coinOpen: B(2),
  meet: B(2, 1),
  motto: [B(3, 0), B(3, 1), B(3, 2)],
  coinReturn: B(3, 2),
  phoneBuild: B(4),
  liftSummary: B(6),
  summaryMarks: [B(6, 2), B(7, 0), B(7, 2)],
  summaryReturn: B(8),
  tapRecord: B(8, 3),
  sheetIn: B(9),
  liftMic: B(9, 2),
  tapMic: B(10),
  heardA: B(10, 0.25), // listening state appears right after the tap
  heardB: B(11, 1), // the full sentence once “setengah” has been said
  syllables: [18.95, 19.16, 19.37, 19.62, 19.83, 20.06, 20.27, 20.78, 20.99, 21.22], // ga-ji-an ti-ga ju-ta se-te-ngah (visual only — no audio)
  listenEnd: B(11, 3),
  review: B(12),
  markType: B(12, 2),
  markAmount: B(13),
  markCategory: B(13, 2),
  markSave: B(14),
  tapSave: B(14, 2),
  saved: B(14, 3),
  balance: B(15),
  balanceRoll: B(15, 2),
  tapHistory: B(16, 2),
  rowIncome: B(17),
  rowExpense: B(17, 2),
  toArus: B(18, 2),
  arus: B(19),
  kategori: B(21),
  chart: B(23),
  insight: B(25),
  collapse: B(27),
  ring: B(28),
  ringToCard: B(29),
  tapDeposit: B(30, 2),
  markDepositAmount: B(31),
  tapSetor: B(31, 3),
  after: B(32),
  allGoals: B(33),
  goalMarks: [B(33, 2), B(34, 0), B(34, 2)],
  recapOut: B(35, 2),
  recap: [B(36), B(38), B(40)],
  toCta: B(41, 2),
  cta: B(42),
  qrIn: B(42, 2),
  qrStatic: B(43),
  finalHit: B(47),
};
