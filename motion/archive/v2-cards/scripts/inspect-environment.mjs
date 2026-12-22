/** Reports which tools the pipeline can use on this machine → qa/environment.json */
import { existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { cpus, totalmem } from "node:os";
import { join } from "node:path";
import { CHROME_CANDIDATES, FFMPEG, FFPROBE, MOTION, ensureDir, log, writeJson } from "./lib/common.mjs";

const ver = (cmd, args = ["-version"]) => {
  const r = spawnSync(cmd, args, { encoding: "utf8" });
  return r.status === 0 ? (r.stdout || r.stderr).split("\n")[0].trim() : null;
};
const enc = spawnSync(FFMPEG, ["-hide_banner", "-encoders"], { encoding: "utf8" }).stdout || "";
const flt = spawnSync(FFMPEG, ["-hide_banner", "-filters"], { encoding: "utf8" }).stdout || "";
const report = {
  node: process.version,
  cpu: `${cpus()[0]?.model} ×${cpus().length}`,
  memoryGB: +(totalmem() / 2 ** 30).toFixed(1),
  ffmpeg: ver(FFMPEG),
  ffprobe: ver(FFPROBE),
  libx264: /libx264/.test(enc),
  aac: /\baac\b/.test(enc),
  filters: ["ebur128", "loudnorm", "blackdetect", "silencedetect", "xstack"].filter((f) => new RegExp(`\\b${f}\\b`).test(flt)),
  chrome: CHROME_CANDIDATES.find((p) => existsSync(p)) || null,
  fonts: "Fraunces + Manrope (@fontsource-variable, dibundel lokal oleh aplikasi; OFL 1.1)",
  voice: "Tidak dipakai. Pipeline ini tidak memiliki langkah suara/TTS.",
};
writeJson(join(ensureDir(join(MOTION, "qa")), "environment.json"), report);
for (const [k, v] of Object.entries(report)) log("env", `${k}: ${Array.isArray(v) ? v.join(", ") : v ?? "TIDAK ADA"}`);
const missing = ["ffmpeg", "ffprobe", "chrome", "libx264", "aac"].filter((k) => !report[k]);
if (missing.length) {
  console.error(`Alat wajib tidak ada: ${missing.join(", ")}`);
  process.exit(1);
}
