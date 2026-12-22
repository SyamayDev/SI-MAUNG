/**
 * Frame-accurate render. Every frame is rendered by the composition page at
 * an exact time (frame / 30), captured, and piped to FFmpeg in order.
 *
 *   node scripts/render-video.mjs --sample 16 30     → renders/samples/sample-16-30.mp4
 *   node scripts/render-video.mjs                    → frames → .cache/intermediate.mp4 (near-lossless)
 *                                                      → renders/preview/SI-MAUNG-Product-Reel-Preview.mp4 (720×1280)
 *                                                      → renders/final/SI-MAUNG-Product-Reel-Final.mp4 (1080×1920)
 *   node scripts/render-video.mjs --encode-only      → re-encode both from the existing intermediate
 *   node scripts/render-video.mjs --preview-only     → render frames + preview encode only
 *
 * Final: H.264 High 4.2, two-pass ~16 Mbps (max 20), yuv420p, BT.709, CFR 30,
 * AAC-LC 256 kb/s 48 kHz stereo, +faststart. A previous final is kept as a
 * timestamped backup (renders/archive/) instead of being overwritten.
 */
import { copyFileSync, existsSync, statSync, unlinkSync } from "node:fs";
import { join } from "node:path";
import { CACHE, MOTION, VIDEO, ensureDir, ffmpeg, ffmpegStream, log, probe } from "./lib/common.mjs";
import { openComposition } from "./lib/composition.mjs";

const args = process.argv.slice(2);
const MIX = join(MOTION, "public/audio/SI-MAUNG-Mix.wav");
const QR = join(MOTION, "public/qr/si-maung-qr-video.png");
for (const f of [MIX, QR]) if (!existsSync(f)) throw new Error(`Input belum ada: ${f}. Jalankan npm run audio dan npm run qr.`);

const sampleAt = args.indexOf("--sample");
const sample = sampleAt >= 0 ? [Number(args[sampleAt + 1]), Number(args[sampleAt + 2])] : null;
const encodeOnly = args.includes("--encode-only");
const previewOnly = args.includes("--preview-only");
const inter = join(ensureDir(CACHE), sample ? "sample-intermediate.mp4" : "intermediate.mp4");

async function renderFrames(f0, f1, out) {
  const comp = await openComposition();
  const { child, done } = ffmpegStream([
    "-f", "image2pipe", "-framerate", String(VIDEO.fps), "-c:v", "mjpeg", "-i", "-",
    "-c:v", "libx264", "-preset", "veryfast", "-crf", "8", "-pix_fmt", "yuv420p", "-r", String(VIDEO.fps), out,
  ]);
  const t0 = Date.now();
  try {
    if (f0 > 0) await comp.page.evaluate((fr) => window.__reel.seek(fr - 1), f0); // advance MAUNG's continuous state
    for (let f = f0; f < f1; f++) {
      await comp.page.evaluate((fr) => window.__reel.renderFrame(fr), f);
      const jpg = await comp.page.screenshot({ type: "jpeg", quality: 96, optimizeForSpeed: true });
      if (!child.stdin.write(jpg)) await new Promise((r) => child.stdin.once("drain", r));
      if ((f - f0) % 300 === 0) log("render", `frame ${f}/${f1} (${((Date.now() - t0) / 1000).toFixed(0)} dtk)`);
      if (comp.errors.length) throw new Error(`Error di halaman komposisi (frame ${f}): ${comp.errors.join(" | ")}`);
    }
  } finally {
    child.stdin.end();
    await comp.close();
  }
  await done;
  log("render", `${f1 - f0} frame dirender dalam ${((Date.now() - t0) / 1000).toFixed(0)} dtk`);
}

// Browser frames are BT.601 (JPEG); convert to BT.709 (limited range) and tag it,
// so phones and Instagram show the colours as designed.
const colour = ["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv"];
const vf = (w, h) => `scale=${w}:${h}:flags=lanczos:in_color_matrix=bt601:out_color_matrix=bt709:in_range=tv:out_range=tv,format=yuv420p`;
const audio = (from, dur) => ["-ss", String(from), "-t", String(dur), "-i", MIX];
const meta = ["-metadata", "title=SI-MAUNG — Product Reel", "-metadata", "comment=https://si-maung.vercel.app/ (tanpa narasi)"];

function report(file) {
  const p = probe(file);
  const v = p.streams.find((s) => s.codec_type === "video");
  const a = p.streams.find((s) => s.codec_type === "audio");
  log("encode", `${file.split(/[\\/]/).slice(-2).join("/")} — ${v.width}×${v.height}, ${v.r_frame_rate} fps, ${v.nb_frames} frame, ${(Number(p.format.bit_rate) / 1e6).toFixed(1)} Mbps, audio ${a?.codec_name} ${a?.sample_rate} Hz, ${(statSync(file).size / 1048576).toFixed(1)} MB`);
  return { v, a, p };
}

if (sample) {
  const [s0, s1] = sample;
  const f0 = Math.round(s0 * VIDEO.fps);
  const f1 = Math.round(s1 * VIDEO.fps);
  await renderFrames(f0, f1, inter);
  const out = join(ensureDir(join(MOTION, "renders/samples")), `sample-${s0}-${s1}.mp4`);
  ffmpeg(["-i", inter, ...audio(s0, s1 - s0), "-map", "0:v:0", "-map", "1:a:0", "-vf", vf(1080, 1920), ...colour, "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", out]);
  report(out);
  process.exit(0);
}

if (!encodeOnly) await renderFrames(0, VIDEO.frames, inter);

// ---------------- preview (720×1280, fast single pass)
const preview = join(ensureDir(join(MOTION, "renders/preview")), "SI-MAUNG-Product-Reel-Preview.mp4");
ffmpeg(["-i", inter, ...audio(0, VIDEO.seconds), "-map", "0:v:0", "-map", "1:a:0", "-vf", vf(720, 1280), ...colour, "-c:v", "libx264", "-preset", "medium", "-crf", "23", "-profile:v", "high", "-r", String(VIDEO.fps), "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-ac", "2", "-t", String(VIDEO.seconds), ...meta, "-movflags", "+faststart", preview]);
report(preview);
if (previewOnly) process.exit(0);

// ---------------- final (two-pass)
const finalDir = ensureDir(join(MOTION, "renders/final"));
const finalFile = join(finalDir, "SI-MAUNG-Product-Reel-Final.mp4");
if (existsSync(finalFile)) {
  const stamp = new Date(statSync(finalFile).mtimeMs).toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const backup = join(ensureDir(join(MOTION, "renders/archive")), `SI-MAUNG-Product-Reel-Final-${stamp}.mp4`);
  copyFileSync(finalFile, backup);
  log("encode", `final sebelumnya disimpan: renders/archive/${backup.split(/[\\/]/).pop()}`);
}
const passlog = join(CACHE, "x264pass");
const vout = [
  "-vf", vf(1080, 1920), ...colour,
  "-c:v", "libx264", "-preset", "slow", "-profile:v", "high", "-level", "4.2", "-r", String(VIDEO.fps),
  "-b:v", "16M", "-maxrate", "20M", "-bufsize", "32M", "-g", "60", "-bf", "2", "-passlogfile", passlog,
];
log("encode", "final pass 1/2");
ffmpeg(["-i", inter, ...vout, "-pass", "1", "-an", "-f", "mp4", process.platform === "win32" ? "NUL" : "/dev/null"]);
log("encode", "final pass 2/2 + audio");
ffmpeg(["-i", inter, ...audio(0, VIDEO.seconds), "-map", "0:v:0", "-map", "1:a:0", ...vout, "-pass", "2", "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-ac", "2", "-t", String(VIDEO.seconds), ...meta, "-movflags", "+faststart", finalFile]);
for (const ext of ["-0.log", "-0.log.mbtree"]) if (existsSync(passlog + ext)) unlinkSync(passlog + ext);
const { v } = report(finalFile);
if (Number(v.nb_frames) !== VIDEO.frames) throw new Error(`Jumlah frame ${v.nb_frames} ≠ ${VIDEO.frames}`);
