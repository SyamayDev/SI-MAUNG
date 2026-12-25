/**
 * “SI-MAUNG kini hadir di Android” — 30-second update film (no voice-over).
 *
 * Musical grid of its original score (src/audio/score-android.js): 120 BPM, 4/4,
 * 15 bars = exactly 30.000 s. One bar = 2 s, one beat = 0.5 s. Every cut, lift,
 * tap and title lands on this grid. Screens are the real Android app
 * (scripts/capture-android.mjs), fictional demo data.
 */
export const BPM = 120;
export const BEAT = 60 / BPM; // 0.5 s
export const BAR = BEAT * 4; // 2 s
export const BARS = 15;
export const DURATION = BARS * BAR; // 30 s
export const FPS = 30;
export const FRAMES = Math.round(DURATION * FPS); // 900

/** Time of bar `bar` (0-based) + `beat` beats. */
export const B = (bar, beat = 0) => (bar * 4 + beat) * BEAT;

export const ACTS = [
  { id: "H", name: "Hook: SI-MAUNG kini hadir di Android", from: B(0), to: B(2) },
  { id: "I", name: "Pasang dari web → aplikasi terbuka", from: B(2), to: B(4) },
  { id: "V", name: "Catat lewat suara (pengenal suara bawaan HP)", from: B(4), to: B(6) },
  { id: "A", name: "Tersimpan → anggaran bulanan & peringatan", from: B(6), to: B(9) },
  { id: "R", name: "Pengingat harian → ketuk → langsung catat", from: B(9), to: B(11) },
  { id: "X", name: "Juga baru: CSV, sembunyikan saldo, sering dicatat", from: B(11), to: B(12) },
  { id: "C", name: "Merek & ajakan (QR)", from: B(12), to: B(15) },
];

/** Key moments shared by picture, music, effects and QA. */
export const EVENTS = {
  hook: B(0),
  maungHop: B(0, 0.4),
  phoneIn: B(1),
  install: B(2),
  liftPopup: B(2, 2),
  tapApk: B(3),
  installed: B(3, 2),
  voice: B(4),
  tapMic: B(4, 2),
  heard: B(5),
  review: B(5, 2),
  tapSave: B(5, 3.5),
  saved: B(6), // drop
  alert: B(6, 2),
  budget: B(7),
  focusTransport: B(8),
  reminder: B(9), // key lift (+2)
  notif: B(9, 2),
  tapNotif: B(10),
  opened: B(10, 1),
  recap: [B(11), B(11, 1), B(11, 2)],
  cta: B(12),
  qrIn: B(12, 1),
  urlIn: B(12, 2),
  finalHit: B(14),
  end: DURATION,
};

/** One headline at a time, in the title zone (y 262–462). `*…*` = accent. */
export const HEADLINES = [
  { id: "h-hook", lines: ["Kini hadir", "*di Android.*"], t0: EVENTS.hook + 0.05, t1: EVENTS.install - 0.35, fx: "pop", times: [0.05, 0.3, 1.0, 1.25] },
  { id: "h-install", lines: ["Pasang langsung", "*dari web.*"], t0: EVENTS.install, t1: EVENTS.voice - 0.3 },
  { id: "h-voice", lines: ["Catat cukup", "*lewat suara.*"], t0: EVENTS.voice, t1: EVENTS.saved - 0.3 },
  { id: "h-budget", lines: ["Anggaran bulanan,", "*tahu sisa per hari.*"], t0: EVENTS.saved, t1: EVENTS.reminder - 0.3 },
  { id: "h-reminder", lines: ["Pengingat", "*harian.*"], t0: EVENTS.reminder, t1: B(11) - 0.3 },
  { id: "h-recap", lines: ["Juga baru"], t0: B(11), t1: EVENTS.cta - 0.25, size: 72 },
];

/** Screen states of the phone (assets/ui-android/*.png), for the storyboard and QA. */
export const SCREENS = [
  ["web-popup", B(1), EVENTS.installed + 0.4],
  ["and-dash", EVENTS.installed, EVENTS.voice + 0.3],
  ["and-voice-idle", EVENTS.voice, EVENTS.tapMic + 0.2],
  ["and-voice-listening", EVENTS.tapMic, EVENTS.review + 0.2],
  ["and-voice-review", EVENTS.review, EVENTS.saved + 0.2],
  ["and-voice-saved", EVENTS.saved, EVENTS.budget + 0.3],
  ["and-budget", EVENTS.budget, EVENTS.reminder + 0.3],
  ["and-settings-reminder", EVENTS.reminder, EVENTS.tapNotif + 0.3],
  ["and-voice-idle", EVENTS.opened, B(11)],
  ["and-csv", B(11), B(11, 1)],
  ["and-dash-hidden", B(11, 1), B(11, 2)],
  ["and-voice-idle", B(11, 2), EVENTS.cta + 0.5],
];
