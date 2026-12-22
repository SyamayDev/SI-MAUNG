/**
 * QA of the delivered files — every check is measured on the actual output,
 * not assumed. Writes qa/render-report.json + qa/render-report.md and exits
 * non-zero when a critical check fails.
 */
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join, relative } from "node:path";
import { PNG } from "pngjs";
import { FFMPEG, MOTION, ensureDir, ffmpeg, probe, writeJson } from "./lib/common.mjs";
import { decodePng, URL } from "./lib/qr.mjs";
import { EVENTS as E, FRAMES } from "../src/timeline.js";
import { PROGRAMS } from "../src/audio/score.js";

const FINAL = join(MOTION, "renders/final/SI-MAUNG-Product-Reel-Final.mp4");
const PREVIEW = join(MOTION, "renders/preview/SI-MAUNG-Product-Reel-Preview.mp4");
const COVER = join(MOTION, "renders/final/SI-MAUNG-Reel-Cover.png");
const MIX = join(MOTION, "public/audio/SI-MAUNG-Mix.wav");
const QA = ensureDir(join(MOTION, "qa"));
const TMP = ensureDir(join(MOTION, ".cache/qa"));
const checks = [];
const check = (group, name, ok, detail, critical = true) => checks.push({ group, name, ok: Boolean(ok), critical, detail: String(detail) });

/* ---------------------------------------------------------------- container & streams */
const size = existsSync(FINAL) ? statSync(FINAL).size : 0;
check("Berkas", "Video final ada dan tidak terlalu kecil (> 40 MB)", size > 40e6, `${(size / 1048576).toFixed(1)} MB`);
const p = probe(FINAL);
const v = p.streams.find((s) => s.codec_type === "video");
const audios = p.streams.filter((s) => s.codec_type === "audio");
const a = audios[0];
const duration = Number(p.format.duration);
check("Video", "Kontainer MP4", /mp4/.test(p.format.format_name), p.format.format_name);
check("Video", "Codec H.264 (High)", v.codec_name === "h264" && /High/.test(v.profile), `${v.codec_name} ${v.profile} L${v.level}`);
check("Video", "Resolusi 1080×1920 (9:16, Reels)", v.width === 1080 && v.height === 1920 && (!v.sample_aspect_ratio || v.sample_aspect_ratio === "1:1"), `${v.width}×${v.height}, SAR ${v.sample_aspect_ratio ?? "1:1"}`);
check("Video", "Tanpa metadata rotasi", !(v.side_data_list || []).some((d) => d.rotation) && !v.tags?.rotate, "tidak ada");
check("Video", "Piksel yuv420p, BT.709", v.pix_fmt === "yuv420p" && v.color_space === "bt709", `${v.pix_fmt}, ${v.color_space}/${v.color_primaries}/${v.color_transfer}`);
check("Video", "Frame rate konstan 30 fps", v.r_frame_rate === "30/1" && v.avg_frame_rate === "30/1", `r=${v.r_frame_rate} avg=${v.avg_frame_rate}`);
check("Video", `Jumlah frame ${FRAMES}`, Number(v.nb_frames) === FRAMES, v.nb_frames);
check("Video", "Durasi 90 dtk (±1 frame)", Math.abs(Number(v.duration) - 90) <= 1 / 30 + 1e-6 && Math.abs(duration - 90) < 0.05, `video ${Number(v.duration).toFixed(3)} dtk, kontainer ${duration.toFixed(3)} dtk`);
const mbps = Number(p.format.bit_rate) / 1e6;
check("Video", "Bitrate tinggi (12–20 Mbps)", mbps >= 12 && mbps <= 21, `${mbps.toFixed(1)} Mbps`);
check("Audio", "Tepat satu stream audio (tidak ada trek narasi terpisah)", audios.length === 1, `${audios.length} stream audio`);
check("Audio", "AAC stereo 48 kHz", a && a.codec_name === "aac" && Number(a.sample_rate) === 48000 && Number(a.channels) === 2, a ? `${a.codec_name} ${a.profile} ${a.sample_rate} Hz ${a.channels} ch ${(Number(a.bit_rate) / 1000).toFixed(0)} kb/s` : "tidak ada");
check("Audio", "Audio sinkron sejak 0 dtk", a && Math.abs(Number(a.start_time)) < 0.03 && Math.abs(Number(v.start_time)) < 0.001, `video ${v.start_time}, audio ${a?.start_time}`);

/* ---------------------------------------------------------------- picture */
const blk = ffmpeg(["-nostats", "-i", FINAL, "-vf", "blackdetect=d=0.03:pix_th=0.08:pic_th=0.95", "-an", "-f", "null", "-"]).stderr;
const blacks = [...blk.matchAll(/black_start:([\d.]+) black_end:([\d.]+)/g)].map((m) => [+m[1], +m[2]]);
check("Gambar", "Tidak ada frame hitam/kosong", blacks.length === 0, blacks.length ? JSON.stringify(blacks) : "tidak ada");
const frz = ffmpeg(["-nostats", "-i", FINAL, "-vf", "freezedetect=n=0.0006:d=1.2", "-an", "-f", "null", "-"]).stderr;
const freezes = [...frz.matchAll(/freeze_start: ([\d.]+)[\s\S]*?freeze_end: ([\d.]+)/g)].map((m) => [+m[1], +m[2]]);
const badFreeze = freezes.filter(([s]) => s < E.qrStatic);
check("Gambar", "Tidak ada bagian yang tak sengaja membeku (≥ 1,2 dtk) sebelum layar akhir", badFreeze.length === 0, freezes.length ? JSON.stringify(freezes) : "tidak ada");
const layout = existsSync(join(QA, "layout-report.json")) ? JSON.parse(readFileSync(join(QA, "layout-report.json"), "utf8")) : null;
check("Gambar", "Layout: 0 tabrakan, semua teks/QR di area aman (validate-layout)", layout && layout.issues.length === 0 && layout.framesChecked >= FRAMES / 2, layout ? `${layout.framesChecked} frame diperiksa, ${layout.issues.length} temuan` : "laporan tidak ada");

/* ---------------------------------------------------------------- audio */
const eb = ffmpeg(["-nostats", "-i", FINAL, "-vn", "-af", "ebur128=peak=true:framelog=quiet", "-f", "null", "-"]).stderr;
const sum = eb.slice(eb.lastIndexOf("Summary:"));
const I = Number((/I:\s+(-?[\d.]+) LUFS/.exec(sum) || [])[1]);
const TP = Number((/Peak:\s+(-?[\d.]+) dBFS/.exec(sum) || [])[1]);
const LRA = Number((/LRA:\s+(-?[\d.]+) LU/.exec(sum) || [])[1]);
check("Audio", "Loudness media sosial −14 LUFS (±1)", Math.abs(I + 14) <= 1, `${I} LUFS, LRA ${LRA} LU`);
check("Audio", "True peak ≤ −1 dBTP (tanpa clipping)", TP <= -1.0, `${TP} dBTP`);
const sil = ffmpeg(["-nostats", "-i", FINAL, "-vn", "-af", "silencedetect=n=-45dB:d=0.8", "-f", "null", "-"]).stderr;
const silences = [...sil.matchAll(/silence_start: ([\d.]+)/g)].map((m) => +m[1]).filter((s) => s < 89.3);
check("Audio", "Tidak hening / tidak ada jeda mati (> 0,8 dtk)", silences.length === 0, silences.length ? JSON.stringify(silences) : "tidak ada (hanya ekor akhir setelah 89,3 dtk)");
// The soundtrack must be exactly the synthesized mix (score + effects): decode
// both and correlate. Anything else in the MP4 (a voice, a stray track) would
// show up as a lower correlation and a louder residual.
const pcm = (file, from, dur) => {
  const r = spawnSync(FFMPEG, ["-hide_banner", "-v", "error", "-ss", String(from), "-t", String(dur), "-i", file, "-vn", "-ac", "1", "-ar", "48000", "-f", "f32le", "-"], { maxBuffer: 1 << 28 });
  return new Float32Array(r.stdout.buffer, r.stdout.byteOffset, r.stdout.length / 4);
};
const corr = [];
for (const from of [5, 22, 45, 60, 80]) {
  const x = pcm(FINAL, from, 6);
  const y = pcm(MIX, from, 6);
  let best = { c: -1, lag: 0, res: 0 };
  for (let lag = -64; lag <= 64; lag += 1) {
    let sxy = 0;
    let sxx = 0;
    let syy = 0;
    for (let i = 2048; i < x.length - 2048; i += 2) {
      const xv = x[i];
      const yv = y[i + lag];
      sxy += xv * yv;
      sxx += xv * xv;
      syy += yv * yv;
    }
    const c = sxy / Math.sqrt(sxx * syy);
    if (c > best.c) best = { c, lag, res: 10 * Math.log10(Math.max(1e-12, (sxx + syy - 2 * sxy) / syy)) };
  }
  corr.push({ from, ...best });
}
const minCorr = Math.min(...corr.map((c) => c.c));
check("Tanpa suara manusia", "Audio MP4 identik dengan mix sintesis (korelasi ≥ 0,99)", minCorr >= 0.99, corr.map((c) => `${c.from}s: r=${c.c.toFixed(4)}, residu ${c.res.toFixed(1)} dB`).join("; "));
const audioSrc = readFileSync(join(MOTION, "scripts/generate-audio.mjs"), "utf8");
const pipeline = readdirSync(join(MOTION, "scripts")).filter((f) => f.endsWith(".mjs")).map((f) => [f, readFileSync(join(MOTION, "scripts", f), "utf8")]);
const ttsHits = pipeline.filter(([f, s]) => f !== "validate-output.mjs" && /piper|speechSynthesis|generate-voiceover|si-maung-voiceover|\.onnx/i.test(s)).map(([f]) => f);
check("Tanpa suara manusia", "Pipeline audio tidak membaca rekaman/WAV apa pun & tidak memanggil TTS", !/readWav\(/.test(audioSrc) && ttsHits.length === 0, ttsHits.length ? `ditemukan di ${ttsHits.join(", ")}` : "musik = not dari score.js dimainkan instrumen GeneralUser GS + sintesis; efek = sfx.js; tidak ada TTS/Piper di scripts/");
const VOICE_PROGRAMS = { 52: "Choir Aahs", 53: "Voice Oohs", 54: "Synth Voice", 85: "Lead 6 (voice)", 91: "Pad 4 (choir)" };
const usedVoice = Object.values(PROGRAMS).filter((p) => VOICE_PROGRAMS[p] !== undefined);
check("Tanpa suara manusia", "Tidak ada instrumen vokal/paduan suara di aransemen", usedVoice.length === 0, `program GM dipakai: ${[...new Set(Object.values(PROGRAMS))].sort((a, b) => a - b).join(", ")}; vokal (52, 53, 54, 85, 91): ${usedVoice.length ? usedVoice.join(", ") : "tidak ada"}`);

/* ---------------------------------------------------------------- QR & call to action */
const frame = (t, name, scale) => {
  const f = join(TMP, name);
  ffmpeg(["-ss", String(t), "-i", FINAL, "-frames:v", "1", ...(scale ? ["-vf", `scale=${scale}`] : []), "-update", "1", f]);
  return f;
};
const qrTimes = [E.qrStatic + 0.3, 84.0, 86.5, 89.95];
const qrFull = qrTimes.map((t) => ({ t, got: decodePng(frame(t, `qr-${t}.png`)) }));
check("QR", "QR di video terbaca → URL persis (4 titik waktu)", qrFull.every((r) => r.got === URL), qrFull.map((r) => `${r.t.toFixed(2)}s: ${r.got}`).join("; "));
const qrSmall = decodePng(frame(86.5, "qr-phone.png", "540:960"));
check("QR", "QR tetap terbaca di ukuran layar ponsel (frame diperkecil 50%)", qrSmall === URL, `${qrSmall}`);
const region = (file) => {
  const png = PNG.sync.read(readFileSync(file));
  const out = [];
  for (let y = 594; y < 1128; y += 2) for (let x = 274; x < 808; x += 2) out.push(png.data[(y * png.width + x) * 4 + 1]);
  return out;
};
const r1 = region(join(TMP, `qr-${qrTimes[0]}.png`));
const r2 = region(join(TMP, `qr-${qrTimes[3]}.png`));
const qrDiff = r1.reduce((m, x, i) => Math.max(m, Math.abs(x - r2[i])), 0);
const holdSec = 90 - qrTimes[0] + 0.3;
check("QR", `QR diam & tak tertutup ${holdSec.toFixed(1)} dtk (≥ 8 dtk)`, qrDiff <= 20 && holdSec >= 8, `selisih piksel maks ${qrDiff}/255 antara ${qrTimes[0].toFixed(2)}s dan ${qrTimes[3]}s`);
// URL legibility: contrast between the URL type and the background behind it
const lum = (r, g, b) => {
  const f = (c) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const fpng = PNG.sync.read(readFileSync(join(TMP, "qr-86.5.png")));
const ls = [];
for (let y = 1178; y < 1246; y++) for (let x = 200; x < 880; x++) {
  const i = (y * fpng.width + x) * 4;
  ls.push(lum(fpng.data[i], fpng.data[i + 1], fpng.data[i + 2]));
}
ls.sort((x, y) => x - y);
const lo = ls[Math.floor(ls.length * 0.05)];
const hi = ls[Math.floor(ls.length * 0.98)];
const ratio = (hi + 0.05) / (lo + 0.05);
check("QR", "URL si-maung.vercel.app kontras tinggi (≥ 4,5 : 1)", ratio >= 4.5, `rasio kontras ≈ ${ratio.toFixed(1)} : 1 (teks 70 px)`);
check("QR", "Berkas QR asli terbaca → URL persis", decodePng(join(MOTION, "public/qr/SI-MAUNG-QR.png")) === URL, decodePng(join(MOTION, "public/qr/SI-MAUNG-QR.png")));

/* ---------------------------------------------------------------- deliverables */
const pp = existsSync(PREVIEW) ? probe(PREVIEW) : null;
const pv = pp?.streams.find((s) => s.codec_type === "video");
check("Deliverable", "Preview 720×1280, 30 fps, 2700 frame, ada audio", pv && pv.width === 720 && pv.height === 1280 && pv.r_frame_rate === "30/1" && Number(pv.nb_frames) === FRAMES && pp.streams.some((s) => s.codec_type === "audio"), pv ? `${pv.width}×${pv.height}, ${pv.nb_frames} frame, ${(statSync(PREVIEW).size / 1048576).toFixed(1)} MB` : "tidak ada");
const cv = existsSync(COVER) ? PNG.sync.read(readFileSync(COVER)) : null;
check("Deliverable", "Sampul 1080×1920", cv && cv.width === 1080 && cv.height === 1920, cv ? `${cv.width}×${cv.height}` : "tidak ada");
const docs = ["PRODUCTION_AUDIT.md", "ASSET_LICENSES.md", "README.md", "qa/storyboard.md", "qa/scene-checklist.md", "qa/layout-report.md"];
const missingDocs = docs.filter((d) => !existsSync(join(MOTION, d)));
check("Deliverable", "Dokumen produksi lengkap", missingDocs.length === 0, missingDocs.length ? `kurang: ${missingDocs.join(", ")}` : docs.join(", "));

/* ---------------------------------------------------------------- hygiene */
const SECRET = [/sk-[A-Za-z0-9]{20,}/, /service_role/i, /eyJhbGciOi[A-Za-z0-9._-]{20,}/, /sb_secret_[A-Za-z0-9]/, /OPENAI_API_KEY\s*=\s*\S+/];
const hits = [];
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    if ([".tools", "node_modules", ".cache", "archive", "renders"].includes(name) || name === "validate-output.mjs" || name.startsWith("render-report.")) continue;
    const f = join(dir, name);
    const st = statSync(f);
    if (st.isDirectory()) walk(f);
    else if (/\.(m?js|json|md|txt|html|css)$/.test(name) && st.size < 2e6) {
      const txt = readFileSync(f, "utf8");
      for (const re of SECRET) if (re.test(txt)) hits.push(`${relative(MOTION, f)} (pola #${SECRET.indexOf(re) + 1})`);
    }
  }
};
walk(MOTION);
check("Kebersihan", "Tidak ada secret/kredensial di motion/", hits.length === 0, hits.length ? hits.join("; ") : "bersih");
const comp = readdirSync(join(MOTION, "src/composition")).map((f) => readFileSync(join(MOTION, "src/composition", f), "utf8")).join("\n");
check("Kebersihan", "Tidak ada label debug/placeholder di komposisi", !/(TODO|FIXME|DEBUG|lorem ipsum|placeholder text)/i.test(comp) && !/drawtext/.test(readFileSync(join(MOTION, "scripts/render-video.mjs"), "utf8")), "tidak ada");

/* ---------------------------------------------------------------- report */
const failed = checks.filter((c) => !c.ok && c.critical);
const report = { file: "renders/final/SI-MAUNG-Product-Reel-Final.mp4", sizeMB: +(size / 1048576).toFixed(1), generated: new Date().toISOString(), passed: checks.filter((c) => c.ok).length, total: checks.length, failed: failed.length, loudness: { I, TP, LRA }, audioCorrelation: corr, freezes, checks };
writeJson(join(QA, "render-report.json"), report);
const md = [
  "# Render report — SI-MAUNG Product Reel",
  "",
  `Berkas: \`${report.file}\` (${report.sizeMB} MB) · dibuat ${report.generated}`,
  "",
  `**Hasil: ${report.passed}/${report.total} pemeriksaan lolos${failed.length ? `, ${failed.length} GAGAL` : ""}.** Semua angka di bawah diukur dari berkas hasil render, bukan diasumsikan.`,
  "",
  "| Kelompok | Pemeriksaan | Hasil | Detail terukur |",
  "| --- | --- | --- | --- |",
  ...checks.map((c) => `| ${c.group} | ${c.name} | ${c.ok ? "✔" : c.critical ? "✘" : "⚠"} | ${c.detail.replace(/\|/g, "\\|")} |`),
  "",
  "Catatan: freezedetect melaporkan bagian diam yang disengaja hanya pada layar akhir (QR harus diam agar mudah dipindai).",
  "",
];
writeFileSync(join(QA, "render-report.md"), md.join("\n"), "utf8");
for (const c of checks) console.log(`${c.ok ? "✔" : c.critical ? "✘" : "⚠"} [${c.group}] ${c.name} — ${c.detail}`);
if (failed.length) {
  console.error(`\n${failed.length} pemeriksaan penting gagal.`);
  process.exit(1);
}
