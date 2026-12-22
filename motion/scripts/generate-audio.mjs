/**
 * Original score + synthesized sound effects → final mix. NO VOICE:
 * this script reads no audio file. The score is rendered from notes written
 * in src/audio/score.js (sampled instruments from the GeneralUser GS sound
 * bank + synthesized drums); effects come from src/audio/sfx.js.
 *  - measures each stem with FFmpeg's EBU R128 meter and sets its level
 *  - masters (gentle bus compression + look-ahead limiter) and normalizes to
 *    −14 LUFS integrated, true peak ≤ −1 dBTP (two-pass linear loudnorm)
 * Outputs: public/audio/SI-MAUNG-Score.wav, SI-MAUNG-SFX.wav, SI-MAUNG-Mix.wav,
 *          qa/audio-levels.json, qa/audio-cues.json
 */
import { join } from "node:path";
import { MOTION, SAMPLE_RATE, ensureDir, ffmpeg, log, updateManifest, writeJson } from "./lib/common.mjs";
import { writeWav } from "../src/audio/wav.js";
import { renderScore, BPM } from "../src/audio/score.js";
import { SFX } from "../src/audio/sfx.js";
import { CUES } from "../src/audio/cues.js";
import { SR, addStereo, compress, db, limit, reverb, stereo } from "../src/audio/dsp.js";
import { DURATION } from "../src/timeline.js";

const AUDIO = ensureDir(join(MOTION, "public/audio"));
const QA = ensureDir(join(MOTION, "qa"));
const TMP = ensureDir(join(MOTION, ".cache/audio"));
if (SR !== SAMPLE_RATE) throw new Error("sample rate mismatch");
const N = Math.round(DURATION * SR);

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
const fit = (bus) => bus.map((c) => (c.length === N ? c : Float32Array.from({ length: N }, (_, i) => c[i] || 0)));

// ---------------------------------------------------------------- music
log("audio", `merender musik orisinal (${BPM} BPM, 45 bar = 90 dtk)`);
const { music: rawMusic, plan, notes } = await renderScore({ sf2Path: join(MOTION, ".tools/soundfonts/GeneralUser-GS.sf2") });
log("audio", `${notes} not dimainkan oleh band sampel GeneralUser GS`);
const music = fit(rawMusic);
writeWav(join(TMP, "music.wav"), music, SR, 32);
const mMusic = measure(join(TMP, "music.wav"));
scale(music, db(-15 - mMusic.integrated));
writeWav(join(AUDIO, "SI-MAUNG-Score.wav"), limit(music.map((c) => c.slice()), { ceiling: -1.0 }), SR, 24);

// ---------------------------------------------------------------- effects
log("audio", `merender ${CUES.length} efek suara`);
let sfx = stereo(DURATION);
const cueSheet = [];
for (const cue of CUES) {
  const fx = SFX[cue.sfx](...(cue.args || []));
  addStereo(sfx, fx, cue.t, cue.gain);
  cueSheet.push({ time: +cue.t.toFixed(3), scene: cue.scene, sfx: cue.sfx, gain: cue.gain, description: cue.what, duration: +(fx[0].length / SR).toFixed(2) });
}
sfx = fit(sfx);
addStereo(sfx, reverb(sfx, { room: 0.7, damp: 0.5, wet: 0.5 }), 0, 0.45);
writeWav(join(TMP, "sfx.wav"), sfx, SR, 32);
const mSfx = measure(join(TMP, "sfx.wav"));
scale(sfx, db(-25 - mSfx.integrated)); // sparse accents, well under the music
writeWav(join(AUDIO, "SI-MAUNG-SFX.wav"), sfx.map((c) => c.slice()), SR, 24);

// ---------------------------------------------------------------- mix + master
log("audio", "mixing & mastering");
const mix = [new Float32Array(N), new Float32Array(N)];
for (let c = 0; c < 2; c++) for (let i = 0; i < N; i++) mix[c][i] = music[c][i] + sfx[c][i];
compress(mix, { threshold: -13, ratio: 1.8, attack: 0.015, release: 0.2 });
limit(mix, { ceiling: -1.8 });
writeWav(join(TMP, "premaster.wav"), mix, SR, 32);
const pass1 = ffmpeg(["-nostats", "-i", join(TMP, "premaster.wav"), "-af", "loudnorm=I=-14:TP=-1.2:LRA=11:print_format=json", "-f", "null", "-"]);
const j = JSON.parse(pass1.stderr.slice(pass1.stderr.lastIndexOf("{"), pass1.stderr.lastIndexOf("}") + 1));
const finalFile = join(AUDIO, "SI-MAUNG-Mix.wav");
ffmpeg([
  "-i", join(TMP, "premaster.wav"),
  "-af",
  `loudnorm=I=-14:TP=-1.2:LRA=11:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true:print_format=summary,aresample=${SAMPLE_RATE}:filter_size=64:phase_shift=10:cutoff=0.97,aformat=sample_fmts=fltp:channel_layouts=stereo,alimiter=limit=0.82:attack=1:release=50:level=false,aformat=sample_fmts=s32:channel_layouts=stereo`,
  "-ar", String(SAMPLE_RATE), "-ac", "2", "-c:a", "pcm_s24le", finalFile,
]);
const mFinal = measure(finalFile);

// ---------------------------------------------------------------- reports
writeJson(join(QA, "audio-cues.json"), {
  music: { title: "Uang Bergerak v3 (orisinal)", bpm: BPM, meter: "4/4", key: "G mayor, naik ke A mayor di bar 27", bars: 45, structure: plan },
  sfx: cueSheet,
  voice: "Tidak ada. Tidak ada narasi, TTS, rekaman suara, atau sampel vokal di dalam pipeline.",
});
const report = {
  score: { measuredBeforeGain: mMusic, target: "-15 LUFS (stem)" },
  sfx: { measuredBeforeGain: mSfx, target: "-27 LUFS (stem, aksen jarang)" },
  loudnormPass1: { input_i: j.input_i, input_tp: j.input_tp, input_lra: j.input_lra, normalization_type: j.normalization_type },
  final: mFinal,
  target: "-14 LUFS terintegrasi, true peak <= -1 dBTP",
};
writeJson(join(QA, "audio-levels.json"), report);
updateManifest("audio", {
  voice: "TIDAK ADA - video ini tanpa narasi/voice-over",
  music: { file: "public/audio/SI-MAUNG-Score.wav", source: "Komposisi orisinal 'Uang Bergerak' v3 (src/audio/score.js): not ditulis untuk film ini, dimainkan instrumen sampel GeneralUser GS (S. Christian Collins, bebas untuk produksi musik komersial) lewat spessasynth_core (Apache-2.0), plus kick/clap/sub/riser sintesis (dsp.js). Tanpa vokal, tanpa loop/rekaman lagu pihak ketiga.", licence: "Komposisi milik proyek SI-MAUNG; bank suara GeneralUser GS (lisensi pemakaian bebas)" },
  sfx: { file: "public/audio/SI-MAUNG-SFX.wav", source: "Disintesis di kode (src/audio/sfx.js), nada sesuai kunci lagu.", licence: "Milik proyek SI-MAUNG" },
  mix: { file: "public/audio/SI-MAUNG-Mix.wav", loudness: report.final },
});
log("audio", `final: ${mFinal.integrated} LUFS, true peak ${mFinal.truePeak} dBTP, LRA ${mFinal.lra} LU -> ${finalFile}`);
