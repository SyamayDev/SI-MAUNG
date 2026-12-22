/**
 * Quality assurance for the delivered reel. Every check is measured, not
 * assumed. Writes out/reports/qa-report.json and qa-report.md and exits with
 * an error when a critical check fails.
 */
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { PNG } from "pngjs";
import { CACHE, MOTION, OUT, VIDEO, ensureDir, ffmpeg, probe, writeJson } from "./lib/common.mjs";
import { decodePng, URL } from "./lib/qr.mjs";

const master = join(OUT, "master/si-maung-reel-1080x1920.mp4");
const checks = [];
const check = (name, ok, detail, critical = true) => checks.push({ name, ok: Boolean(ok), critical, detail });

// ---------------------------------------------------------------- container & streams
const p = probe(master);
const v = p.streams.find((s) => s.codec_type === "video");
const a = p.streams.find((s) => s.codec_type === "audio");
const duration = Number(p.format.duration);
const vDur = Number(v.duration);
check("Kontainer MP4", /mp4/.test(p.format.format_name), p.format.format_name);
check("Video H.264/AVC", v.codec_name === "h264", `${v.codec_name} ${v.profile}`);
check("Resolusi 1080×1920 (9:16)", v.width === 1080 && v.height === 1920, `${v.width}×${v.height}`);
check("Piksel yuv420p", v.pix_fmt === "yuv420p", v.pix_fmt);
check("Frame rate konstan 30 fps", v.r_frame_rate === "30/1" && v.avg_frame_rate === "30/1", `r=${v.r_frame_rate} avg=${v.avg_frame_rate}`);
check("Jumlah frame 2700", Number(v.nb_frames) === VIDEO.frames, v.nb_frames);
check("Durasi video 90 dtk (±1 frame)", Math.abs(vDur - 90) <= 1 / 30 + 1e-6, `${vDur.toFixed(4)} dtk`);
check("Durasi kontainer 90 dtk (±1 frame)", Math.abs(duration - 90) <= 1 / 30 + 0.01, `${duration.toFixed(4)} dtk`);
check("Audio AAC stereo 48 kHz", a && a.codec_name === "aac" && Number(a.sample_rate) === 48000 && Number(a.channels) === 2, a ? `${a.codec_name} ${a.sample_rate} Hz ${a.channels} ch` : "tidak ada audio");
check("Stream mulai di 0", Math.abs(Number(v.start_time)) < 0.001 && Math.abs(Number(a.start_time)) < 0.03, `video ${v.start_time}, audio ${a.start_time}`);
const mbps = Number(p.format.bit_rate) / 1e6;
check("Bitrate ~12–20 Mbps", mbps >= 10 && mbps <= 21, `${mbps.toFixed(1)} Mbps`, false);

// ---------------------------------------------------------------- black / frozen frames
const blk = ffmpeg(["-nostats", "-i", master, "-vf", "blackdetect=d=0.05:pix_th=0.08:pic_th=0.98", "-an", "-f", "null", "-"]).stderr;
const blacks = [...blk.matchAll(/black_start:([\d.]+) black_end:([\d.]+)/g)].map((m) => [+m[1], +m[2]]);
check("Tidak ada frame hitam", blacks.length === 0, blacks.length ? JSON.stringify(blacks) : "tidak ada");
const frz = ffmpeg(["-nostats", "-i", master, "-vf", "freezedetect=n=0.0008:d=1.5", "-an", "-f", "null", "-"]).stderr;
const freezes = [...frz.matchAll(/freeze_start: ([\d.]+)[\s\S]*?freeze_end: ([\d.]+)/g)].map((m) => [+m[1], +m[2]]);
const unexpected = freezes.filter(([s]) => s < 83.4);
check("Tidak ada adegan membeku (≥1,5 dtk) sebelum kartu akhir", unexpected.length === 0, freezes.length ? `terdeteksi: ${JSON.stringify(freezes)} (kartu QR statis disengaja ≥ 83,9 dtk)` : "tidak ada");

// ---------------------------------------------------------------- audio
const eb = ffmpeg(["-nostats", "-i", master, "-vn", "-af", "ebur128=peak=true:framelog=quiet", "-f", "null", "-"]).stderr;
const sum = eb.slice(eb.lastIndexOf("Summary:"));
const I = Number((/I:\s+(-?[\d.]+) LUFS/.exec(sum) || [])[1]);
const TP = Number((/Peak:\s+(-?[\d.]+) dBFS/.exec(sum) || [])[1]);
const LRA = Number((/LRA:\s+(-?[\d.]+) LU/.exec(sum) || [])[1]);
check("Loudness −14 … −16 LUFS", I <= -13.9 && I >= -16.1, `${I} LUFS (LRA ${LRA} LU)`);
check("True peak ≤ −1 dBTP", TP <= -1.0, `${TP} dBTP`);
const sil = ffmpeg(["-nostats", "-i", master, "-vn", "-af", "silencedetect=n=-50dB:d=1.2", "-f", "null", "-"]).stderr;
const silences = [...sil.matchAll(/silence_start: ([\d.]+)/g)].map((m) => +m[1]).filter((s) => s < 88.5);
check("Tidak ada keheningan tak terjelaskan (> 1,2 dtk)", silences.length === 0, silences.length ? JSON.stringify(silences) : "tidak ada (fade akhir disengaja setelah 88,6 dtk)");

// ---------------------------------------------------------------- QR from the final video
const qrDir = ensureDir(join(CACHE, "qa"));
const qrResults = [];
for (const s of [84.0, 86.5, 89.9]) {
  const f = join(qrDir, `frame-${s}.png`);
  ffmpeg(["-ss", String(s), "-i", master, "-frames:v", "1", "-update", "1", f]);
  qrResults.push({ time: s, decoded: decodePng(f) });
}
check("QR di video terbaca → URL persis", qrResults.every((r) => r.decoded === URL), qrResults.map((r) => `${r.time}s: ${r.decoded}`).join("; "));
// QR region must not change after it settles
const crop = (file) => {
  const png = PNG.sync.read(readFileSync(file));
  const out = [];
  for (let y = 960; y < 1400; y += 2) for (let x = 320; x < 760; x += 2) out.push(png.data[(y * png.width + x) * 4]);
  return out;
};
const c1 = crop(join(qrDir, "frame-84.png"));
const c2 = crop(join(qrDir, "frame-89.9.png"));
const maxDiff = c1.reduce((m, v2, i) => Math.max(m, Math.abs(v2 - c2[i])), 0);
check("Area QR statis 84,0–89,9 dtk", maxDiff <= 12, `selisih piksel maks ${maxDiff} (0–255, termasuk noise kompresi)`);

// ---------------------------------------------------------------- subtitles
const srt = readFileSync(join(OUT, "subtitles/si-maung-reel.id-ID.srt"), "utf8").trim().split(/\r?\n\r?\n/);
const tsec = (x) => {
  const [h, m, s] = x.replace(",", ".").split(":");
  return +h * 3600 + +m * 60 + +s;
};
let prevEnd = 0;
const subIssues = [];
for (const block of srt) {
  const [, time, ...lines] = block.split(/\r?\n/);
  const [st, en] = time.split(" --> ").map(tsec);
  if (st < prevEnd - 1e-3) subIssues.push(`tumpang tindih di ${time}`);
  if (en <= st) subIssues.push(`durasi ≤ 0 di ${time}`);
  if (lines.length > 2) subIssues.push(`> 2 baris di ${time}`);
  for (const l of lines) if (l.length > 40) subIssues.push(`baris > 40 karakter: “${l}”`);
  prevEnd = en;
}
check("Subtitle SRT valid (≤ 2 baris, ≤ 40 karakter, berurutan)", subIssues.length === 0, subIssues.length ? subIssues.join("; ") : `${srt.length} cue`);

// ---------------------------------------------------------------- covers, caption, QR files
for (const [name, w, h] of [["si-maung-reels-cover-1080x1920.png", 1080, 1920], ["si-maung-feed-cover-1080x1350.png", 1080, 1350]]) {
  const f = join(OUT, "thumbnails", name);
  const ok = existsSync(f) && (() => {
    const png = PNG.sync.read(readFileSync(f));
    return png.width === w && png.height === h;
  })();
  check(`Sampul ${name}`, ok, ok ? `${w}×${h}` : "tidak ada / ukuran salah");
}
const qrFile = join(OUT, "stills/si-maung-qr.png");
check("File QR terbaca → URL persis", decodePng(qrFile) === URL, decodePng(qrFile));
const caption = existsSync(join(OUT, "captions/caption-instagram.txt")) ? readFileSync(join(OUT, "captions/caption-instagram.txt"), "utf8") : "";
check("Caption berisi URL yang benar", caption.includes(URL), caption ? `${caption.length} karakter` : "tidak ada");

// ---------------------------------------------------------------- no secrets in the workspace
const SECRET = [/sk-[A-Za-z0-9]{20,}/, /service_role/i, /eyJhbGciOi[A-Za-z0-9._-]{20,}/, /sb_secret_[A-Za-z0-9]/, /OPENAI_API_KEY\s*=\s*\S+/];
const hits = [];
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    if ([".tools", "node_modules", ".cache"].includes(name) || name === "validate-output.mjs" || name.startsWith("qa-report.")) continue; // the scanner and its own reports hold the patterns
    const f = join(dir, name);
    const st = statSync(f);
    if (st.isDirectory()) walk(f);
    else if (/\.(m?js|json|md|txt|srt|html|css|ts)$/.test(name) && st.size < 2e6) {
      const txt = readFileSync(f, "utf8");
      for (const re of SECRET) if (re.test(txt)) hits.push(`${relative(MOTION, f)} (pola #${SECRET.indexOf(re) + 1})`);
    }
  }
};
walk(MOTION);
check("Tidak ada secret di motion/", hits.length === 0, hits.length ? hits.join("; ") : "bersih");

// ---------------------------------------------------------------- report
const failed = checks.filter((c) => !c.ok && c.critical);
const report = { file: relative(MOTION, master).replace(/\\/g, "/"), size_mb: +(statSync(master).size / 1048576).toFixed(1), generated: new Date().toISOString(), passed: checks.filter((c) => c.ok).length, failed: failed.length, freezes, checks };
writeJson(join(OUT, "reports/qa-report.json"), report);
const md = [
  "# QA — SI-MAUNG reel",
  "",
  `File: \`${report.file}\` (${report.size_mb} MB). Lolos ${report.passed}/${checks.length}.`,
  "",
  "| Pemeriksaan | Hasil | Detail |",
  "| --- | --- | --- |",
  ...checks.map((c) => `| ${c.name} | ${c.ok ? "✔" : c.critical ? "✘" : "⚠"} | ${String(c.detail).replace(/\|/g, "\\|")} |`),
  "",
];
writeFileSync(join(OUT, "reports/qa-report.md"), md.join("\n"), "utf8");
for (const c of checks) console.log(`${c.ok ? "✔" : c.critical ? "✘" : "⚠"} ${c.name} — ${c.detail}`);
if (failed.length) {
  console.error(`\n${failed.length} pemeriksaan penting gagal.`);
  process.exit(1);
}
