/**
 * Sound-effect cue sheet (v3) — few, soft accents on the picture's key
 * moments. Pitched effects match the music's key (G major, A major after
 * the lift at bar 27). Every effect is synthesized (sfx.js); no voices.
 */
import { EVENTS as E, B } from "../timeline.js";

export const CUES = [
  { t: E.salary + 0.04, sfx: "kaching", gain: 0.75, scene: "A1", what: "gaji masuk" },
  { t: E.drainHits[0] - 0.05, sfx: "whoosh", args: [0.35], gain: 0.35, scene: "A1", what: "pengeluaran lewat" },
  { t: E.drainHits[2] - 0.05, sfx: "whoosh", args: [0.35], gain: 0.35, scene: "A1", what: "pengeluaran lewat" },
  { t: E.drainHits[4] - 0.05, sfx: "whoosh", args: [0.35], gain: 0.35, scene: "A1", what: "pengeluaran lewat" },
  { t: E.drop + 0.02, sfx: "logo", gain: 0.6, scene: "A1", what: "logo SI-MAUNG" },
  { t: E.maungIn + 0.25, sfx: "hop", gain: 0.6, scene: "A1", what: "MAUNG mendarat" },
  { t: E.dive - 0.1, sfx: "whoosh", args: [0.6], gain: 0.5, scene: "A1", what: "kamera menyelam ke koin" },
  { t: E.explode, sfx: "panel", gain: 0.5, scene: "A2", what: "lapisan UI terangkat" },
  { t: E.tapRecord, sfx: "tap", gain: 0.8, scene: "A2", what: "ketuk Catat dengan suara" },
  { t: E.tapMic, sfx: "micOn", gain: 0.75, scene: "A3", what: "mic aktif" },
  { t: E.tokens, sfx: "digits", gain: 0.55, scene: "A3", what: "kata menjadi angka" },
  { t: E.tapSave, sfx: "tap", gain: 0.8, scene: "A3", what: "ketuk Simpan transaksi" },
  { t: E.flip + 0.25, sfx: "saved", gain: 0.8, scene: "A3", what: "Tercatat!" },
  { t: E.roll, sfx: "digits", gain: 0.45, scene: "A3", what: "saldo bergulir" },
  { t: E.whip - 0.05, sfx: "whoosh", args: [0.5], gain: 0.5, scene: "A3", what: "whip ke dasbor" },
  { t: E.donut, sfx: "chart", args: [0.9], gain: 0.4, scene: "A4", what: "donat kategori" },
  { t: E.chart, sfx: "chart", args: [1.1], gain: 0.4, scene: "A4", what: "grafik 12 bulan" },
  { t: E.ring + 0.3, sfx: "progress", gain: 0.55, scene: "A5", what: "cincin progres" },
  { t: E.coinDrop + 0.35, sfx: "coin", gain: 0.8, scene: "A5", what: "MAUNG menyetor koin" },
  { t: E.setor, sfx: "tap", gain: 0.7, scene: "A5", what: "ketuk Setor" },
  { t: E.after + 0.2, sfx: "savedA", gain: 0.6, scene: "A5", what: "progres 40% → 45%" },
  { t: E.recap[1] - 0.06, sfx: "whoosh", args: [0.4], gain: 0.4, scene: "A6", what: "rekap 2" },
  { t: E.recap[2] - 0.06, sfx: "whoosh", args: [0.4], gain: 0.4, scene: "A6", what: "rekap 3" },
  { t: E.cta - 0.05, sfx: "whoosh", args: [0.65], gain: 0.5, scene: "A7", what: "layar akhir" },
  { t: E.qrIn, sfx: "qrA", gain: 0.7, scene: "A7", what: "kode QR muncul" },
];
void B;
