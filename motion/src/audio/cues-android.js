/**
 * Sound-effect cue sheet of the 30-s Android film — a few soft accents on key
 * moments, pitched to the score (G major, A major from bar 9). All synthesized
 * (sfx.js); no voices.
 */
import { EVENTS as E } from "../timeline-android.js";

export const CUES = [
  { t: E.maungHop + 0.25, sfx: "hop", gain: 0.55, scene: "H", what: "MAUNG mendarat" },
  { t: E.phoneIn - 0.05, sfx: "whoosh", args: [0.6], gain: 0.45, scene: "H", what: "ponsel naik" },
  { t: E.liftPopup, sfx: "panel", gain: 0.45, scene: "I", what: "popup terangkat" },
  { t: E.tapApk, sfx: "tap", gain: 0.8, scene: "I", what: "ketuk Unduh APK" },
  { t: E.installed + 0.2, sfx: "saved", gain: 0.6, scene: "I", what: "aplikasi terbuka" },
  { t: E.tapMic, sfx: "micOn", gain: 0.7, scene: "V", what: "mikrofon aktif" },
  { t: E.heard, sfx: "digits", gain: 0.45, scene: "V", what: "kalimat terbaca" },
  { t: E.tapSave, sfx: "tap", gain: 0.75, scene: "V", what: "ketuk Simpan" },
  { t: E.saved + 0.05, sfx: "saved", gain: 0.75, scene: "A", what: "Tercatat!" },
  { t: E.alert, sfx: "progress", gain: 0.5, scene: "A", what: "peringatan anggaran" },
  { t: E.budget + 0.6, sfx: "panel", gain: 0.4, scene: "A", what: "anggaran terangkat" },
  { t: E.notif, sfx: "qrA", gain: 0.55, scene: "R", what: "notifikasi pengingat" },
  { t: E.tapNotif, sfx: "tap", gain: 0.75, scene: "R", what: "ketuk notifikasi" },
  { t: E.recap[1] - 0.06, sfx: "whoosh", args: [0.35], gain: 0.3, scene: "X", what: "rekap 2" },
  { t: E.recap[2] - 0.06, sfx: "whoosh", args: [0.35], gain: 0.3, scene: "X", what: "rekap 3" },
  { t: E.cta - 0.05, sfx: "whoosh", args: [0.65], gain: 0.45, scene: "C", what: "layar akhir" },
  { t: E.qrIn, sfx: "qrA", gain: 0.6, scene: "C", what: "kode QR muncul" },
];
