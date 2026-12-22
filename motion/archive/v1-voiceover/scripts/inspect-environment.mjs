/** Reports which tools the pipeline can use on this machine → out/reports/environment.json */
import { existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { CHROME_CANDIDATES, FFMPEG, FFPROBE, MOTION, OUT, log, writeJson } from "./lib/common.mjs";

const ver = (cmd, args = ["-version"]) => {
  const r = spawnSync(cmd, args, { encoding: "utf8" });
  return r.status === 0 ? (r.stdout || r.stderr).split("\n")[0].trim() : null;
};
const py = join(MOTION, ".tools/venv/Scripts/python.exe");
const report = {
  node: process.version,
  ffmpeg: ver(FFMPEG),
  ffprobe: ver(FFPROBE),
  chrome: CHROME_CANDIDATES.find((p) => existsSync(p)) || null,
  piper: existsSync(py) ? ver(py, ["-c", "import piper,onnxruntime;print('piper-tts + onnxruntime', onnxruntime.__version__)"]) : null,
  piperVoice: existsSync(join(MOTION, ".tools/voices/id_ID-news_tts-medium.onnx")) ? "id_ID-news_tts-medium" : null,
  notes: [
    "FFmpeg/ffprobe: paket npm ffmpeg-static / ffprobe-static (lokal di motion/).",
    "Chrome terpasang di sistem dipakai lewat puppeteer-core (tanpa unduhan browser).",
    "Piper TTS: venv lokal motion/.tools/venv (lihat README untuk memasangnya ulang).",
  ],
};
writeJson(join(OUT, "reports/environment.json"), report);
for (const [k, v] of Object.entries(report)) if (k !== "notes") log("env", `${k}: ${v ?? "TIDAK ADA"}`);
const missing = ["ffmpeg", "ffprobe", "chrome"].filter((k) => !report[k]);
if (missing.length) {
  console.error(`Alat wajib tidak ada: ${missing.join(", ")}`);
  process.exit(1);
}
