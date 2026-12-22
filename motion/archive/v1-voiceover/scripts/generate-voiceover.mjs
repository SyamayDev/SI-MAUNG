/**
 * Indonesian voice-over with the local Piper TTS (voice id_ID-news_tts-medium).
 * Per line: synthesize (cached by text+settings — Piper's sampling noise is not
 * deterministic, so a line is only re-generated when it changes), trim
 * silence, voice EQ/compression (FFmpeg), measure, place on the storyboard
 * time and verify it never collides with the next line.
 * Outputs: out/audio/si-maung-voiceover.wav, project/timing.json,
 * project/vo-envelope.json (per-frame level for the waveform visuals),
 * project/voiceover-id.txt, out/subtitles/si-maung-reel.id-ID.srt.
 *
 * A human recording can replace any line: put a WAV at
 * assets/audio/voice/<SceneId>.wav and it is used instead of TTS.
 */
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ASSETS, CACHE, FFMPEG, MOTION, OUT, PROJECT, SAMPLE_RATE, VIDEO, ensureDir, ffmpeg, log, readJson, run, updateManifest, writeJson } from "./lib/common.mjs";
import { readWav, writeWav } from "../src/audio/wav.js";

const PY = join(MOTION, ".tools/venv/Scripts/python.exe");
const MODEL = join(MOTION, ".tools/voices/id_ID-news_tts-medium.onnx");
const VOCACHE = ensureDir(join(CACHE, "vo"));
const SPEEDS = [0.9, 0.86, 0.82];
const GAP = 0.3; // minimum silence before the next line

const board = readJson(join(PROJECT, "storyboard.json"));
const lines = board.scenes.map((s, i) => ({ id: s.id, scene: s, next: board.scenes[i + 1] }));

if (!existsSync(PY) || !existsSync(MODEL)) {
  throw new Error("Piper belum terpasang. Jalankan `npm run inspect` lalu ikuti petunjuk di README (bagian Narasi).");
}

function synth(text, speed) {
  const key = createHash("sha1").update(`${text}|${speed}|news_tts-medium|v1`).digest("hex").slice(0, 12);
  const raw = join(VOCACHE, `raw-${key}.wav`);
  if (!existsSync(raw)) {
    const txt = join(VOCACHE, `${key}.txt`);
    writeFileSync(txt, text, "utf8");
    run(PY, ["-m", "piper", "-m", MODEL, "-i", txt, "-f", raw, "--length-scale", String(speed), "--sentence-silence", "0.18"], { quiet: true });
  }
  return { raw, key };
}

function polish(raw, out) {
  // trim, de-rumble, a little presence and warmth, gentle compression, 48 kHz
  ffmpeg([
    "-i", raw,
    "-af",
    [
      "silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.02",
      "areverse",
      "silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.06",
      "areverse",
      "highpass=f=85",
      "equalizer=f=200:t=q:w=1:g=1.5",
      "equalizer=f=3200:t=q:w=1.2:g=2.5",
      "equalizer=f=7500:t=q:w=1:g=-1.5",
      "acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120:makeup=2",
      `aresample=${SAMPLE_RATE}:filter_size=64:phase_shift=10:cutoff=0.97`,
    ].join(","),
    "-ac", "1", "-c:a", "pcm_f32le", out,
  ]);
  return readWav(out).channels[0];
}

const timing = [];
const total = new Float32Array(SAMPLE_RATE * VIDEO.seconds);
const humanDir = join(ASSETS, "audio/voice");

for (const { id, scene, next } of lines) {
  const at = scene.vo.at;
  const limit = (next ? next.vo.at : VIDEO.seconds - 1.2) - GAP;
  let chosen = null;
  const human = join(humanDir, `${id}.wav`);
  if (existsSync(human)) {
    const out = join(VOCACHE, `${id}-human.wav`);
    chosen = { samples: polish(human, out), speed: null, source: "rekaman manusia" };
  } else {
    for (const speed of SPEEDS) {
      const { raw } = synth(scene.vo.tts, speed);
      const samples = polish(raw, join(VOCACHE, `${id}-${speed}.wav`));
      chosen = { samples, speed, source: "Piper id_ID-news_tts-medium" };
      if (at + samples.length / SAMPLE_RATE <= limit) break;
    }
  }
  const dur = chosen.samples.length / SAMPLE_RATE;
  const end = at + dur;
  if (end > limit + 1e-6) {
    throw new Error(`${id}: narasi ${dur.toFixed(2)} dtk tidak muat (berakhir ${end.toFixed(2)} > batas ${limit.toFixed(2)}). Persingkat teks di storyboard.json.`);
  }
  // fade 8 ms at both ends (no clicks) and place
  const fade = Math.round(0.008 * SAMPLE_RATE);
  const s0 = Math.round(at * SAMPLE_RATE);
  for (let i = 0; i < chosen.samples.length; i++) {
    const g = Math.min(1, i / fade, (chosen.samples.length - 1 - i) / fade);
    if (s0 + i < total.length) total[s0 + i] += chosen.samples[i] * g;
  }
  timing.push({ id, start: +at.toFixed(3), end: +end.toFixed(3), duration: +dur.toFixed(3), lengthScale: chosen.speed, source: chosen.source, text: scene.vo.text });
  log("voice", `${id} ${at.toFixed(2)}–${end.toFixed(2)} dtk (${dur.toFixed(2)} dtk, kecepatan ${chosen.speed ?? "asli"}) — sisa ${(limit - end + GAP).toFixed(2)} dtk sebelum kalimat berikut`);
}

// stem (stereo, mono-compatible)
ensureDir(join(OUT, "audio"));
const stem = join(OUT, "audio/si-maung-voiceover.wav");
writeWav(stem, [total, total], SAMPLE_RATE, 24);

// per-frame level for the waveform visuals (RMS over the frame, smoothed)
const spf = SAMPLE_RATE / VIDEO.fps;
const env = [];
let smooth = 0;
for (let f = 0; f < VIDEO.frames; f++) {
  let sum = 0;
  const a = Math.round(f * spf);
  for (let i = a; i < a + spf; i++) sum += total[i] * total[i];
  const rms = Math.sqrt(sum / spf);
  smooth = rms > smooth ? smooth + (rms - smooth) * 0.6 : smooth + (rms - smooth) * 0.25;
  env.push(+Math.min(1, smooth * 6).toFixed(4));
}
writeJson(join(PROJECT, "vo-envelope.json"), { fps: VIDEO.fps, values: env });

// subtitles: phrase-aware cues of ≤ 2 lines × ~34 chars, timed by syllable-ish weight.
// Lines never end on a function word ("ke | mana", "yang | …").
const WEAK_END = new Set(["ke", "di", "dari", "yang", "dan", "atau", "dengan", "tentang", "untuk", "buat", "soal", "jadi", "si", "se", "tiga", "dua", "enam"]);
function splitLong(p) {
  const words = p.split(" ");
  let best = [p];
  let bestScore = Infinity;
  for (let i = 2; i < words.length - 1; i++) {
    const a = words.slice(0, i).join(" ");
    const b = words.slice(i).join(" ");
    const score = Math.abs(a.length - b.length) + (WEAK_END.has(words[i - 1].toLowerCase()) ? 40 : 0);
    if (score < bestScore) {
      bestScore = score;
      best = [a, b];
    }
  }
  return best;
}
function cues(text, start, end) {
  const phrases = (text.match(/[^,.!?]+[,.!?”]*/g) || [text]).map((s) => s.trim()).filter(Boolean);
  const parts = phrases.flatMap((p) => (p.length <= 60 ? [p] : splitLong(p)));
  const chunks = [];
  let cur = "";
  for (const p of parts) {
    const cand = cur ? `${cur} ${p}` : p;
    if (cur && cand.length > 62) {
      chunks.push(cur);
      cur = p;
    } else cur = cand;
    if (/[.!?]”?$/.test(cur) && cur.length > 20) {
      chunks.push(cur);
      cur = "";
    }
  }
  if (cur) chunks.push(cur);
  // never leave a tiny cue on its own: merge it into a neighbour (next first)
  for (let i = 0; i < chunks.length; i++) {
    if (chunks.length < 2 || chunks[i].length >= 16) continue;
    if (i + 1 < chunks.length && chunks[i].length + chunks[i + 1].length < 72) {
      chunks.splice(i, 2, `${chunks[i]} ${chunks[i + 1]}`);
      i--;
    } else if (i > 0 && chunks[i - 1].length + chunks[i].length < 72) {
      chunks.splice(i - 1, 2, `${chunks[i - 1]} ${chunks[i]}`);
      i -= 2;
    }
  }
  const weight = (s) => s.replace(/[^a-z0-9]/gi, "").length + (s.match(/[,.!?]/g) || []).length * 3;
  const totalW = chunks.reduce((a, c) => a + weight(c), 0);
  // estimated boundaries, then snapped to the nearest real pause in the speech
  const pauses = speechPauses(start, end);
  const bounds = [start];
  let acc = start;
  for (let i = 0; i < chunks.length - 1; i++) {
    acc += ((end - start) * weight(chunks[i])) / totalW;
    const near = pauses.filter((p) => Math.abs(p - acc) < 0.7 && p > bounds.at(-1) + 0.8).sort((a, b) => Math.abs(a - acc) - Math.abs(b - acc))[0];
    bounds.push(near ?? acc);
  }
  bounds.push(end);
  return chunks.map((c, i) => ({ text: wrap(c), start: bounds[i], end: bounds[i + 1] }));
}
/** Midpoints of ≥ 90 ms near-silent gaps inside [start, end] of the voice stem. */
function speechPauses(start, end) {
  const win = Math.round(0.01 * SAMPLE_RATE);
  const out = [];
  let run = 0;
  for (let s = Math.round(start * SAMPLE_RATE); s < Math.round(end * SAMPLE_RATE); s += win) {
    let sum = 0;
    for (let i = s; i < s + win; i++) sum += total[i] * total[i];
    const quiet = Math.sqrt(sum / win) < 0.012;
    if (quiet) run++;
    else {
      if (run >= 9) out.push((s - (run * win) / 2) / SAMPLE_RATE);
      run = 0;
    }
  }
  return out;
}
function wrap(s) {
  if (s.length <= 34) return s;
  const words = s.split(" ");
  let best = s;
  let bestDiff = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(" ");
    const b = words.slice(i).join(" ");
    const diff = Math.abs(a.length - b.length) + (a.length > 36 || b.length > 36 ? 100 : 0) + (WEAK_END.has(words[i - 1].toLowerCase()) ? 30 : 0) - (/[,.!?]$/.test(words[i - 1]) ? 6 : 0) + ((a.match(/“/g) || []).length > (a.match(/”/g) || []).length ? 25 : 0);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = `${a}\n${b}`;
    }
  }
  return best;
}
const subs = timing.flatMap((l) => cues(l.text, l.start, l.end + 0.15));
const ts = (s) => {
  const ms = Math.round(s * 1000);
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const sec = Math.floor((ms % 60000) / 1000);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")},${String(ms % 1000).padStart(3, "0")}`;
};
ensureDir(join(OUT, "subtitles"));
writeFileSync(join(OUT, "subtitles/si-maung-reel.id-ID.srt"), subs.map((c, i) => `${i + 1}\n${ts(c.start)} --> ${ts(c.end)}\n${c.text}\n`).join("\n"), "utf8");
writeJson(join(PROJECT, "subtitles.json"), subs.map((c) => ({ ...c, start: +c.start.toFixed(3), end: +c.end.toFixed(3) })));

// timing + human-readable script
writeJson(join(PROJECT, "timing.json"), { voice: "Piper TTS (MIT) · suara id_ID-news_tts-medium (rhasspy/piper-voices)", sampleRate: SAMPLE_RATE, lines: timing });
const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${(s % 60).toFixed(1).padStart(4, "0")}`;
writeFileSync(
  join(PROJECT, "voiceover-id.txt"),
  [
    "SI-MAUNG — Naskah narasi (Bahasa Indonesia)",
    "Waktu = posisi sebenarnya di video (hasil pengukuran durasi ucapan).",
    "",
    ...timing.flatMap((l) => [`[${mmss(l.start)}–${mmss(l.end)}] ${l.id} · ${board.scenes.find((s) => s.id === l.id).name}`, l.text, ""]),
    "Catatan pelafalan untuk TTS: “SI-MAUNG” ditulis “Si Maung”; “dasbor” = dashboard (ejaan KBBI).",
    "",
  ].join("\n"),
  "utf8"
);
copyFileSync(join(PROJECT, "subtitles.json"), join(CACHE, "subtitles.json"));
updateManifest("voice", {
  file: "out/audio/si-maung-voiceover.wav",
  engine: "Piper TTS 1.3.0 (MIT), lokal — tanpa layanan daring",
  voice: "id_ID-news_tts-medium dari rhasspy/piper-voices",
  licenceNote: "Kartu model suara ini tidak menyebut lisensi dataset dengan jelas (\"License: See URL\", tautan Kaggle yang tidak sesuai). Periksa sebelum publikasi komersial, atau ganti dengan rekaman manusia: taruh WAV per adegan di assets/audio/voice/<S01..S12>.wav lalu jalankan ulang npm run build:all.",
  lines: timing.map(({ id, start, end, source }) => ({ id, start, end, source })),
});
log("voice", `stem → ${stem}; ${subs.length} cue subtitle`);
void FFMPEG;
