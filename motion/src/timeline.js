/**
 * SI-MAUNG Product Reel v3 — master timeline (no voice-over).
 *
 * Musical grid of the original score “Uang Bergerak”: 120 BPM, 4/4,
 * 45 bars = exactly 90.000 s. One bar = 2 s, one beat = 0.5 s.
 * Every cut, camera move, morph and title lands on this grid.
 */
export const BPM = 120;
export const BEAT = 60 / BPM; // 0.5 s
export const BAR = BEAT * 4; // 2 s
export const BARS = 45;
export const DURATION = BARS * BAR; // 90 s
export const FPS = 30;
export const FRAMES = Math.round(DURATION * FPS); // 2700

/** Time of bar `bar` (0-based) + `beat` beats. */
export const B = (bar, beat = 0) => (bar * 4 + beat) * BEAT;

export const ACTS = [
  { id: "A1", name: "Hook: gaji masuk, uang terkuras → SI-MAUNG", from: B(0), to: B(4) },
  { id: "A2", name: "Produk muncul (ponsel 3D, lapisan UI)", from: B(4), to: B(9) },
  { id: "A3", name: "Catat lewat suara → transaksi → saldo → riwayat", from: B(9), to: B(18) },
  { id: "A4", name: "Dasbor & wawasan (grafik 3D dari data nyata)", from: B(18), to: B(26) },
  { id: "A5", name: "Tujuan tabungan (cincin progres)", from: B(26), to: B(34) },
  { id: "A6", name: "Rekap fitur", from: B(34), to: B(39) },
  { id: "A7", name: "Merek & ajakan (QR)", from: B(39), to: B(45) },
];

/** Key moments shared by picture, music, sound effects and QA. */
export const EVENTS = {
  // Act 1 — the problem, then the brand
  salary: B(0), // “Gajian masuk!” — the counter fills
  drain: B(1), // expenses fly in, the counter drains
  drainHits: [B(1, 0), B(1, 0.5), B(1, 1), B(1, 1.5), B(1, 2), B(1, 2.25), B(1, 2.5), B(1, 2.75)],
  question: B(1, 2), // “Uang ke mana, ya?”
  drop: B(2), // logo slam (music drop)
  maungIn: B(2, 2),
  motto: [B(3, 0), B(3, 1), B(3, 2)],
  dive: B(3, 3),
  // Act 2 — the product
  phoneIn: B(4),
  explode: B(5, 2),
  collapse: B(7),
  tapRecord: B(8, 2),
  // Act 3 — voice → transaction
  sheet: B(9),
  tapMic: B(10),
  heardA: B(10, 1),
  heardB: B(11, 1),
  listenEnd: B(11, 3),
  tokens: B(11, 2),
  review: B(12), // music drop A
  markAmount: B(12, 2),
  markCategory: B(13),
  tapSave: B(13, 2),
  flip: B(14),
  balance: B(15),
  roll: B(15, 1),
  history: B(16),
  fan: B(16, 2),
  whip: B(17, 2),
  // Act 4 — dashboard
  arus: B(18), // chorus
  donut: B(20),
  chart: B(22),
  insight: B(24),
  // Act 5 — savings
  ring: B(26), // break
  lift: B(27), // key lift
  coinDrop: B(28),
  deposit: B(29),
  setor: B(30, 2),
  after: B(31),
  goals: B(32),
  // Act 6 — recap
  recap: [B(34), B(35), B(36), B(37)],
  toCta: B(38, 2),
  // Act 7 — call to action
  cta: B(39),
  qrIn: B(39, 2),
  qrStatic: B(40),
  finalHit: B(44),
};

/**
 * Titles: one at a time, inside the title zone (y 250–470).
 * `*…*` marks the accent words (italic amber).
 */
export const HEADLINES = [
  { id: "h2a", t0: B(4, 2), t1: B(5, 2), lines: ["Ini SI-MAUNG,", "*pencatat keuanganmu.*"] },
  { id: "h2b", t0: B(5, 2), t1: B(7), lines: ["Saldo, masuk, keluar —", "*sekali lihat.*"] },
  { id: "h2c", t0: B(7), t1: B(8, 2) + 0.15, lines: ["Catat uang,", "*cukup ngomong.*"] },
  { id: "h3a", t0: B(9, 0.75), t1: B(11, 2), lines: ["Ketuk mic,", "*sebut transaksinya.*"] },
  { id: "h3b", t0: B(12), t1: B(14), lines: ["Langsung jadi", "*transaksi.*"] },
  { id: "h3c", t0: B(15), t1: B(16), lines: ["Saldo langsung", "*diperbarui.*"] },
  { id: "h3d", t0: B(16), t1: B(17, 2), lines: ["Masuk & keluar,", "*tercatat rapi.*"] },
  { id: "h4a", t0: B(18), t1: B(20), lines: ["Uangmu ke mana?", "*Kini kelihatan.*"] },
  { id: "h4b", t0: B(20), t1: B(22), lines: ["Lihat kategori", "*terbesarmu.*"] },
  { id: "h4c", t0: B(22), t1: B(24), lines: ["Tren hingga", "*12 bulan.*"] },
  { id: "h4d", t0: B(24), t1: B(25, 3), lines: ["Plus wawasan", "*dari catatanmu.*"] },
  { id: "h5a", t0: B(27), t1: B(29), lines: ["Punya tujuan?", "*Pantau progresnya.*"] },
  { id: "h5b", t0: B(29), t1: B(32), lines: ["Setor rutin,", "*progres terpantau.*"] },
  { id: "h5c", t0: B(32), t1: B(33, 3), lines: ["Semua tujuan,", "*satu layar.*"] },
];
