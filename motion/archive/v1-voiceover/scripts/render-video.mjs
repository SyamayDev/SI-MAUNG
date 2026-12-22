/**
 * Frame-accurate render: every one of the 2700 frames is rendered by the
 * composition page at an exact time (frame / 30) and captured, in order.
 *   1. frames → near-lossless intermediate (.cache/intermediate.mp4)
 *   2. two-pass H.264 High, ~16 Mbps (max 20), yuv420p, CFR 30 fps
 *      + AAC 48 kHz stereo final mix → out/master/si-maung-reel-1080x1920.mp4
 * Fails loudly on any missing input, page error or frame-count mismatch.
 */
import { existsSync, statSync, unlinkSync } from "node:fs";
import { join } from "node:path";
import { CACHE, OUT, VIDEO, ensureDir, ffmpeg, ffmpegStream, log, probe, updateManifest } from "./lib/common.mjs";
import { openComposition } from "./lib/composition.mjs";

const need = [
  join(OUT, "audio/si-maung-final-mix.wav"),
  join(OUT, "stills/si-maung-qr-video.png"),
  join(OUT, "subtitles/si-maung-reel.id-ID.srt"),
];
for (const f of need) if (!existsSync(f)) throw new Error(`Input belum ada: ${f}. Jalankan npm run build:all.`);

const MASTER = ensureDir(join(OUT, "master"));
const inter = join(ensureDir(CACHE), "intermediate.mp4");
const finalFile = join(MASTER, "si-maung-reel-1080x1920.mp4");
const only = process.argv.includes("--encode-only");

if (!only) {
  const comp = await openComposition();
  const { child, done } = ffmpegStream([
    "-f", "image2pipe", "-framerate", String(VIDEO.fps), "-c:v", "mjpeg", "-i", "-",
    "-c:v", "libx264", "-preset", "veryfast", "-crf", "8", "-pix_fmt", "yuv420p", "-r", String(VIDEO.fps), inter,
  ]);
  const t0 = Date.now();
  try {
    for (let f = 0; f < VIDEO.frames; f++) {
      await comp.page.evaluate((fr) => window.__reel.renderFrame(fr), f);
      const jpg = await comp.page.screenshot({ type: "jpeg", quality: 96, optimizeForSpeed: true });
      if (!child.stdin.write(jpg)) await new Promise((r) => child.stdin.once("drain", r));
      if (f % 150 === 0) log("render", `frame ${f}/${VIDEO.frames} (${((Date.now() - t0) / 1000).toFixed(0)} dtk)`);
      if (comp.errors.length) throw new Error(`Error di halaman komposisi (frame ${f}): ${comp.errors.join(" | ")}`);
    }
  } finally {
    child.stdin.end();
    await comp.close();
  }
  await done;
  log("render", `${VIDEO.frames} frame dirender dalam ${((Date.now() - t0) / 1000).toFixed(0)} dtk`);
}

// two-pass encode + mux
const passlog = join(CACHE, "x264pass");
// Browser frames are BT.601 (JPEG); convert to BT.709 (limited range) and tag it,
// so phones and Instagram show the colours as designed.
const vout = [
  "-vf", "scale=in_color_matrix=bt601:out_color_matrix=bt709:in_range=tv:out_range=tv,format=yuv420p",
  "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv",
  "-c:v", "libx264", "-preset", "slow", "-profile:v", "high", "-level", "4.2", "-r", String(VIDEO.fps),
  "-b:v", "16M", "-maxrate", "20M", "-bufsize", "32M", "-g", "60", "-bf", "2", "-passlogfile", passlog,
];
log("encode", "pass 1/2");
ffmpeg(["-i", inter, ...vout, "-pass", "1", "-an", "-f", "mp4", process.platform === "win32" ? "NUL" : "/dev/null"]);
log("encode", "pass 2/2 + audio");
ffmpeg([
  "-i", inter,
  "-i", join(OUT, "audio/si-maung-final-mix.wav"),
  "-map", "0:v:0", "-map", "1:a:0",
  ...vout, "-pass", "2",
  "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-ac", "2",
  "-t", String(VIDEO.seconds),
  "-metadata", "title=SI-MAUNG — Uang Bergerak, Hidup Lebih Terarah",
  "-metadata", "comment=https://si-maung.vercel.app/",
  "-movflags", "+faststart",
  finalFile,
]);
for (const ext of ["-0.log", "-0.log.mbtree"]) if (existsSync(passlog + ext)) unlinkSync(passlog + ext);

const p = probe(finalFile);
const v = p.streams.find((s) => s.codec_type === "video");
const a = p.streams.find((s) => s.codec_type === "audio");
log("encode", `${finalFile} — ${v.width}×${v.height}, ${v.r_frame_rate} fps, ${v.nb_frames} frame, ${(Number(p.format.bit_rate) / 1e6).toFixed(1)} Mbps, audio ${a.codec_name} ${a.sample_rate} Hz, ${(statSync(finalFile).size / 1048576).toFixed(1)} MB`);
if (Number(v.nb_frames) !== VIDEO.frames) throw new Error(`Jumlah frame ${v.nb_frames} ≠ ${VIDEO.frames}`);
updateManifest("visual", {
  mascot: "MAUNG asli: model prosedural & animator aplikasi (src/three/maung/createMaung.js, animateMaung.js), dirender three.js di halaman komposisi — tidak ada model dari luar.",
  logo: "TigerMark (SVG dari src/components/scene/TigerMark.jsx / index.html aplikasi) dan public/images/logo-simang.webp",
  fonts: "Fraunces & Manrope via @fontsource-variable (SIL Open Font License 1.1) — sama dengan aplikasi",
  palette: "Token warna aplikasi (src/styles/tokens.css)",
  data: "Data sintetis (src/data/demoData.js), pengguna fiktif — bukan data keuangan nyata",
  external: "Tidak ada gambar, video, musik, atau suara stok dari luar",
});
