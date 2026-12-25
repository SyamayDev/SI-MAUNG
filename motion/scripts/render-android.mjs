/**
 * Frame-accurate render of the 30-s Android film (android.html), then QA of the files.
 *
 *   node scripts/render-android.mjs              → renders/preview/SI-MAUNG-Android-Update-30s-Preview.mp4 (720×1280)
 *                                                  renders/final/SI-MAUNG-Android-Update-30s.mp4 (1080×1920)
 *   node scripts/render-android.mjs --encode-only (re-encode from .cache/android-intermediate.mp4)
 *
 * Final: H.264 High 4.2, two-pass ~16 Mbps, yuv420p, BT.709, CFR 30, AAC 256 kb/s 48 kHz.
 * Checks (fails loudly): 900 frames, 30.0 s, 1080×1920, audio stream present and not silent,
 * QR decoded from a final frame = https://si-maung.vercel.app/, no black frames.
 * Writes qa/android-render-report.json and a cover frame.
 */
import { copyFileSync, existsSync, statSync, unlinkSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { CACHE, MOTION, ensureDir, ffmpeg, ffmpegStream, log, probe, writeJson } from "./lib/common.mjs";
import { openComposition } from "./lib/composition.mjs";
import { decodePng, URL } from "./lib/qr.mjs";
import { DURATION, FPS, FRAMES, EVENTS } from "../src/timeline-android.js";

const MIX = join(MOTION, "public/audio/SI-MAUNG-Android-Mix.wav");
if (!existsSync(MIX)) throw new Error("Jalankan dulu: node scripts/generate-audio-android.mjs");
const inter = join(ensureDir(CACHE), "android-intermediate.mp4");
const NAME = "SI-MAUNG-Android-Update-30s";

if (!process.argv.includes("--encode-only")) {
  const comp = await openComposition({ page: "android.html" });
  const { child, done } = ffmpegStream(["-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-", "-c:v", "libx264", "-preset", "veryfast", "-crf", "8", "-pix_fmt", "yuv420p", "-r", String(FPS), inter]);
  const t0 = Date.now();
  try {
    for (let f = 0; f < FRAMES; f++) {
      await comp.page.evaluate((fr) => window.__reel.renderFrame(fr), f);
      const jpg = await comp.page.screenshot({ type: "jpeg", quality: 96, optimizeForSpeed: true });
      if (!child.stdin.write(jpg)) await new Promise((r) => child.stdin.once("drain", r));
      if (f % 150 === 0) log("render", `frame ${f}/${FRAMES} (${((Date.now() - t0) / 1000).toFixed(0)} dtk)`);
      if (comp.errors.length) throw new Error(`Error di komposisi (frame ${f}): ${comp.errors.join(" | ")}`);
    }
  } finally {
    child.stdin.end();
    await comp.close();
  }
  await done;
  log("render", `${FRAMES} frame dalam ${((Date.now() - t0) / 1000).toFixed(0)} dtk`);
}

const colour = ["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv"];
const vf = (w, h) => `scale=${w}:${h}:flags=lanczos:in_color_matrix=bt601:out_color_matrix=bt709:in_range=tv:out_range=tv,format=yuv420p`;
const meta = ["-metadata", "title=SI-MAUNG kini hadir di Android", "-metadata", "comment=https://si-maung.vercel.app/ (tanpa narasi, musik orisinal)"];

const preview = join(ensureDir(join(MOTION, "renders/preview")), `${NAME}-Preview.mp4`);
ffmpeg(["-i", inter, "-i", MIX, "-map", "0:v:0", "-map", "1:a:0", "-vf", vf(720, 1280), ...colour, "-c:v", "libx264", "-preset", "medium", "-crf", "23", "-profile:v", "high", "-r", String(FPS), "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-ac", "2", "-t", String(DURATION), ...meta, "-movflags", "+faststart", preview]);

const finalFile = join(ensureDir(join(MOTION, "renders/final")), `${NAME}.mp4`);
if (existsSync(finalFile)) {
  const stamp = new Date(statSync(finalFile).mtimeMs).toISOString().replace(/[:.]/g, "-").slice(0, 19);
  copyFileSync(finalFile, join(ensureDir(join(MOTION, "renders/archive")), `${NAME}-${stamp}.mp4`));
}
const passlog = join(CACHE, "x264pass-android");
const vout = ["-vf", vf(1080, 1920), ...colour, "-c:v", "libx264", "-preset", "slow", "-profile:v", "high", "-level", "4.2", "-r", String(FPS), "-b:v", "16M", "-maxrate", "20M", "-bufsize", "32M", "-g", "60", "-bf", "2", "-passlogfile", passlog];
log("encode", "final pass 1/2");
ffmpeg(["-i", inter, ...vout, "-pass", "1", "-an", "-f", "mp4", process.platform === "win32" ? "NUL" : "/dev/null"]);
log("encode", "final pass 2/2 + audio");
ffmpeg(["-i", inter, "-i", MIX, "-map", "0:v:0", "-map", "1:a:0", ...vout, "-pass", "2", "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-ac", "2", "-t", String(DURATION), ...meta, "-movflags", "+faststart", finalFile]);
for (const ext of ["-0.log", "-0.log.mbtree"]) if (existsSync(passlog + ext)) unlinkSync(passlog + ext);

/* ------------------------------------------------------------ QA of the delivered files */
const report = { file: `renders/final/${NAME}.mp4`, checks: [] };
const check = (name, ok, detail) => {
  report.checks.push({ name, ok, detail });
  log("qa", `${ok ? "OK  " : "GAGAL"} ${name} — ${detail}`);
};
for (const [label, file, w, h] of [["final", finalFile, 1080, 1920], ["preview", preview, 720, 1280]]) {
  const p = probe(file);
  const v = p.streams.find((s) => s.codec_type === "video");
  const a = p.streams.find((s) => s.codec_type === "audio");
  check(`${label}: resolusi`, v.width === w && v.height === h, `${v.width}×${v.height}`);
  check(`${label}: frame & fps`, Number(v.nb_frames) === FRAMES && v.r_frame_rate === "30/1", `${v.nb_frames} frame @ ${v.r_frame_rate}`);
  check(`${label}: durasi`, Math.abs(Number(p.format.duration) - DURATION) < 0.06, `${Number(p.format.duration).toFixed(3)} dtk`);
  check(`${label}: audio`, !!a && a.codec_name === "aac" && Number(a.sample_rate) === 48000, a ? `${a.codec_name} ${a.sample_rate} Hz ${a.channels} ch` : "tidak ada");
  if (label === "final") {
    report.video = { codec: v.codec_name, profile: v.profile, pix_fmt: v.pix_fmt, bitrateMbps: +(Number(p.format.bit_rate) / 1e6).toFixed(1), sizeMB: +(statSync(file).size / 1048576).toFixed(1) };
  }
}
const loud = ffmpeg(["-nostats", "-i", finalFile, "-vn", "-af", "ebur128=peak=true:framelog=quiet", "-f", "null", "-"]).stderr;
const sum = loud.slice(loud.lastIndexOf("Summary:"));
const I = Number((/I:\s+(-?[\d.]+) LUFS/.exec(sum) || [])[1]);
const TP = Number((/Peak:\s+(-?[\d.]+) dBFS/.exec(sum) || [])[1]);
check("audio tidak senyap & keras wajar", I > -18 && I < -10 && TP <= -0.5, `${I} LUFS, true peak ${TP} dBTP`);
const black = ffmpeg(["-nostats", "-i", finalFile, "-vf", "blackdetect=d=0.1:pix_th=0.05", "-an", "-f", "null", "-"]).stderr;
check("tanpa frame hitam", !/black_start/.test(black), /black_start/.test(black) ? black.match(/black_start[^\n]*/)[0] : "tidak ada");
const qrDir = ensureDir(join(MOTION, "qa/contact-sheet"));
for (const s of [EVENTS.qrIn + 0.6, 27, 29.8]) {
  const png = join(qrDir, `android-qr-${s.toFixed(1)}.png`);
  ffmpeg(["-ss", String(s), "-i", finalFile, "-frames:v", "1", "-update", "1", png]);
  const got = decodePng(png);
  check(`QR terbaca di ${s.toFixed(1)} dtk`, got === URL, got || "tidak terbaca");
}
const cover = join(MOTION, "renders/final/SI-MAUNG-Android-Update-Cover.png");
ffmpeg(["-ss", "1.6", "-i", finalFile, "-frames:v", "1", "-update", "1", cover]);
report.cover = "renders/final/SI-MAUNG-Android-Update-Cover.png";
report.voice = "Tidak ada narasi/voice-over: audio = SI-MAUNG-Android-Mix.wav (musik orisinal + efek sintesis), tidak ada file suara manusia di pipeline.";
writeJson(join(MOTION, "qa/android-render-report.json"), report);
void readFileSync;
if (report.checks.some((c) => !c.ok)) throw new Error("QA render gagal — lihat qa/android-render-report.json");
log("qa", "semua pemeriksaan lolos");
