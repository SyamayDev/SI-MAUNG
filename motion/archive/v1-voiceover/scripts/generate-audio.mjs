/**
 * Original score + sound design + narration → final mix.
 *  - renders the score (src/audio/score.js) and the effect cues (src/audio/cues.js)
 *  - measures each layer with FFmpeg's EBU R128 meter and sets its level
 *  - ducks the music smoothly under the narration (no pumping)
 *  - masters (gentle bus compression + look-ahead limiter) and normalizes to
 *    about −15 LUFS integrated with true peak ≤ −1.5 dBTP (two-pass loudnorm)
 * Outputs (out/audio): si-maung-original-score.wav, si-maung-sfx.wav,
 * si-maung-final-mix.wav, project/audio-cues.json, out/reports/audio-levels.json
 */
import { join } from "node:path";
import { OUT, PROJECT, SAMPLE_RATE, ensureDir, ffmpeg, log, readJson, updateManifest, writeJson } from "./lib/common.mjs";
import { readWav, writeWav } from "../src/audio/wav.js";
import { renderScore } from "../src/audio/score.js";
import { SFX } from "../src/audio/sfx.js";
import { CUES } from "../src/audio/cues.js";
import { SR, addStereo, compress, db, follower, limit, reverb, stereo } from "../src/audio/dsp.js";

const AUDIO = ensureDir(join(OUT, "audio"));
const REPORTS = ensureDir(join(OUT, "reports"));
if (SR !== SAMPLE_RATE) throw new Error("sample rate mismatch");

function measure(file) {
  const r = ffmpeg(["-nostats", "-i", file, "-af", "ebur128=peak=true:framelog=quiet", "-f", "null", "-"]);
  const s = r.stderr.slice(r.stderr.lastIndexOf("Summary:"));
  const num = (re) => Number((re.exec(s) || [])[1]);
  return { integrated: num(/I:\s+(-?[\d.]+) LUFS/), lra: num(/LRA:\s+(-?[\d.]+) LU/), truePeak: num(/Peak:\s+(-?[\d.]+) dBFS/) };
}
const scale = (bus, g) => {
  for (const c of bus) for (let i = 0; i < c.length; i++) c[i] *= g;
  return bus;
};
const tmp = (name) => join(AUDIO, `.${name}.wav`);

// ---------------------------------------------------------------- inputs
const timing = readJson(join(PROJECT, "timing.json"));
const voice = readWav(join(AUDIO, "si-maung-voiceover.wav"));
const vo = [voice.channels[0], voice.channels[1] ?? voice.channels[0]];
const N = SR * 90;
for (let c = 0; c < 2; c++) if (vo[c].length !== N) vo[c] = Float32Array.from({ length: N }, (_, i) => vo[c][i] || 0);

// ---------------------------------------------------------------- music
log("audio", "merender musik orisinal (120 BPM, G mayor, 45 bar)");
const { music, events } = renderScore({ voice: timing.lines.map((l) => ({ start: l.start, end: l.end })) });
for (let c = 0; c < 2; c++) music[c] = music[c].subarray(0, N);
writeWav(tmp("music"), music, SR, 32);
const mMusic = measure(tmp("music"));
scale(music, db(-16 - mMusic.integrated)); // score stem at −16 LUFS
writeWav(join(AUDIO, "si-maung-original-score.wav"), limit(music.map((c) => c.slice()), { ceiling: -1.0 }), SR, 24);

// ---------------------------------------------------------------- effects
log("audio", `merender ${CUES.length} efek suara`);
const sfx = stereo(90);
const cueSheet = [];
for (const cue of CUES) {
  const fx = SFX[cue.sfx]();
  addStereo(sfx, fx, cue.t, cue.gain);
  cueSheet.push({ time: +cue.t.toFixed(3), scene: cue.scene, sfx: cue.sfx, gain: cue.gain, description: cue.what, duration: +(fx[0].length / SR).toFixed(2) });
}
for (let c = 0; c < 2; c++) sfx[c] = sfx[c].subarray(0, N);
addStereo(sfx, reverb(sfx, { room: 0.7, damp: 0.5, wet: 0.5 }), 0, 0.5);
writeWav(tmp("sfx"), sfx, SR, 32);
const mSfx = measure(tmp("sfx"));
scale(sfx, db(-25 - mSfx.integrated)); // sparse effects sit well below the music
writeWav(join(AUDIO, "si-maung-sfx.wav"), sfx.map((c) => c.slice()), SR, 24);

// ---------------------------------------------------------------- narration level
writeWav(tmp("vo"), vo, SR, 32);
const mVo = measure(tmp("vo"));
scale(vo, db(-15.5 - mVo.integrated));

// ---------------------------------------------------------------- ducking (smooth, no pumping)
const voMono = vo[0];
const env = follower(voMono, 0.03, 0.45);
const duck = new Float32Array(N);
let g = 1;
const k = Math.exp(-1 / (0.12 * SR));
for (let i = 0; i < N; i++) {
  const amount = Math.min(1, env[i] / 0.06);
  const target = db(-6.5 * amount);
  g = target + (g - target) * k;
  duck[i] = g;
}

// ---------------------------------------------------------------- mix + master
log("audio", "mixing & mastering");
const mix = stereo(90);
for (let c = 0; c < 2; c++) {
  mix[c] = mix[c].subarray(0, N);
  for (let i = 0; i < N; i++) mix[c][i] = music[c][i] * duck[i] * db(-1) + sfx[c][i] + vo[c][i];
}
compress(mix, { threshold: -14, ratio: 1.8, attack: 0.02, release: 0.25 });
limit(mix, { ceiling: -2.0 });
writeWav(tmp("premaster"), mix, SR, 32);

// two-pass loudnorm (linear) → −15 LUFS, ≤ −1.5 dBTP
const pass1 = ffmpeg(["-nostats", "-i", tmp("premaster"), "-af", "loudnorm=I=-15:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"]);
const j = JSON.parse(pass1.stderr.slice(pass1.stderr.lastIndexOf("{"), pass1.stderr.lastIndexOf("}") + 1));
const finalFile = join(AUDIO, "si-maung-final-mix.wav");
ffmpeg([
  "-i", tmp("premaster"),
  "-af",
  `loudnorm=I=-15:TP=-1.5:LRA=11:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true:print_format=summary,aresample=${SAMPLE_RATE},aformat=sample_fmts=s32:channel_layouts=stereo`,
  "-ar", String(SAMPLE_RATE), "-ac", "2", "-c:a", "pcm_s24le", finalFile,
]);
const mFinal = measure(finalFile);

// ---------------------------------------------------------------- reports
writeJson(join(PROJECT, "audio-cues.json"), {
  music: { title: "SI-MAUNG — Money in Motion (orisinal)", bpm: 120, key: "G mayor", bars: 45, structure: events },
  sfx: cueSheet,
  ducking: "Musik turun hingga −6,5 dB saat narasi (attack 30 ms, release 450 ms, dihaluskan 120 ms).",
});
const report = {
  score: { measuredBeforeGain: mMusic, target: "−16 LUFS (stem)" },
  sfx: { measuredBeforeGain: mSfx, target: "−25 LUFS (stem, jarang)" },
  voice: { measuredBeforeGain: mVo, target: "−15,5 LUFS di dalam mix" },
  loudnormPass1: { input_i: j.input_i, input_tp: j.input_tp, input_lra: j.input_lra, normalization_type: j.normalization_type },
  final: mFinal,
};
writeJson(join(REPORTS, "audio-levels.json"), report);
updateManifest("audio", {
  music: { file: "out/audio/si-maung-original-score.wav", source: "Komposisi orisinal, disintesis di kode (src/audio/score.js + dsp.js). Tanpa sampel, loop, atau rekaman pihak ketiga.", licence: "Milik proyek SI-MAUNG" },
  sfx: { file: "out/audio/si-maung-sfx.wav", source: "Disintesis di kode (src/audio/sfx.js), nada dalam G mayor.", licence: "Milik proyek SI-MAUNG" },
  mix: { file: "out/audio/si-maung-final-mix.wav", loudness: report.final },
});
log("audio", `final: ${mFinal.integrated} LUFS, true peak ${mFinal.truePeak} dBTP, LRA ${mFinal.lra} LU → ${finalFile}`);
for (const n of ["music", "sfx", "vo", "premaster"]) ffmpeg(["-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo", "-t", "0.01", tmp(n)]); // overwrite temp files with tiny placeholders
