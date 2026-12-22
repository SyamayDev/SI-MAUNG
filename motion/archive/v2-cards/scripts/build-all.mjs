/**
 * One command for every deliverable, in dependency order. Stops at the first
 * failure (each step exits non-zero when something critical is missing).
 *   npm run build:all                    everything
 *   npm run build:all -- --no-capture    reuse assets/ui (no app rebuild)
 * There is deliberately no voice/TTS step: the reel has no narration.
 */
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { MOTION, log } from "./lib/common.mjs";

const skipCapture = process.argv.includes("--no-capture");
const steps = [
  ["inspect-environment.mjs", [], "Memeriksa alat"],
  ...(skipCapture ? [] : [["capture-ui.mjs", [], "Menangkap UI asli (data demo)"]]),
  ["generate-qr.mjs", [], "QR + validasi"],
  ["generate-audio.mjs", [], "Musik orisinal + efek (tanpa suara)"],
  ["validate-layout.mjs", ["--step", "1"], "Cek tabrakan & area aman (2700 frame)"],
  ["render-video.mjs", [], "Render 2700 frame → preview + final"],
  ["create-cover.mjs", [], "Sampul Reels"],
  ["create-contact-sheet.mjs", [], "Contact sheet QA"],
  ["validate-output.mjs", [], "QA berkas final"],
];
for (const [script, args, label] of steps) {
  log("build", `▶ ${label}`);
  const r = spawnSync(process.execPath, [join(MOTION, "scripts", script), ...args], { stdio: "inherit", cwd: MOTION });
  if (r.status !== 0) {
    console.error(`✘ Langkah gagal: ${script}`);
    process.exit(r.status || 1);
  }
}
log("build", "✔ semua deliverable dibuat dan lolos QA");
