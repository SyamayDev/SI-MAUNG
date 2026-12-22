/**
 * Sound-effect cue sheet — few, soft, and on the picture's key moments.
 * Pitched effects are in the music's key (G major, A major after the lift).
 * No voices, no speech, no samples: every effect is synthesized (sfx.js).
 */
import { EVENTS as E } from "../timeline.js";

export const CUES = [
  { t: E.leak[0], sfx: "blip", args: ["E6"], gain: 0.7, scene: "A1", what: "uang keluar dari koin (1)" },
  { t: E.leak[1], sfx: "blip", args: ["D6"], gain: 0.7, scene: "A1", what: "uang keluar dari koin (2)" },
  { t: E.leak[2], sfx: "blip", args: ["B5"], gain: 0.7, scene: "A1", what: "uang keluar dari koin (3)" },
  { t: E.coinOpen - 0.08, sfx: "whoosh", args: [0.62], gain: 0.55, scene: "A1", what: "koin membuka dunia SI-MAUNG" },
  { t: E.phoneBuild - 0.05, sfx: "card", gain: 0.6, scene: "A2", what: "koin menjadi tombol mic, aplikasi tumbuh" },
  { t: E.tapRecord, sfx: "tap", gain: 0.8, scene: "A3", what: "ketuk Catat dengan suara" },
  { t: E.tapMic, sfx: "micOn", gain: 0.75, scene: "A3", what: "mic aktif" },
  { t: E.listenEnd, sfx: "tap", gain: 0.55, scene: "A3", what: "selesai bicara" },
  { t: E.markAmount, sfx: "digits", gain: 0.55, scene: "A3", what: "nominal Rp3.500.000" },
  { t: E.tapSave, sfx: "tap", gain: 0.8, scene: "A3", what: "ketuk Simpan transaksi" },
  { t: E.saved, sfx: "saved", gain: 0.8, scene: "A3", what: "Tercatat!" },
  { t: E.tapHistory, sfx: "tap", gain: 0.65, scene: "A3", what: "buka Riwayat" },
  { t: E.chart - 0.05, sfx: "whoosh", args: [0.6], gain: 0.4, scene: "A4", what: "geser ke grafik 12 bulan" },
  { t: E.ring + 0.2, sfx: "progressA", gain: 0.6, scene: "A5", what: "cincin progres tabungan" },
  { t: E.tapDeposit, sfx: "tap", gain: 0.7, scene: "A5", what: "ketuk Setor / tarik" },
  { t: E.tapSetor, sfx: "tap", gain: 0.7, scene: "A5", what: "ketuk Setor" },
  { t: E.tapSetor + 0.95, sfx: "savedA", gain: 0.6, scene: "A5", what: "progres 40% → 45%" },
  { t: E.recapOut - 0.4, sfx: "whoosh", args: [0.55], gain: 0.45, scene: "A5", what: "ponsel keluar ke rekap" },
  { t: E.cta - 0.05, sfx: "whoosh", args: [0.65], gain: 0.5, scene: "A7", what: "lingkaran membuka layar akhir" },
  { t: E.qrIn, sfx: "qrA", gain: 0.7, scene: "A7", what: "kode QR muncul" },
];
