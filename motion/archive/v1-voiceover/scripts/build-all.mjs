/**
 * One command for every deliverable, in dependency order. Stops at the first
 * failure (each step exits non-zero when something critical is missing).
 *   npm run build:all              everything
 *   npm run build:all -- --no-capture   reuse assets/ui (no app rebuild)
 */
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { MOTION, log } from "./lib/common.mjs";

const skipCapture = process.argv.includes("--no-capture");
const steps = [
  ["inspect-environment.mjs", "Memeriksa alat"],
  ...(skipCapture ? [] : [["capture-ui.mjs", "Menangkap UI asli (data demo)"]]),
  ["generate-voiceover.mjs", "Narasi + subtitle"],
  ["generate-audio.mjs", "Musik orisinal, efek, mix"],
  ["generate-qr.mjs", "QR + validasi"],
  ["render-video.mjs", "Render 2700 frame + encode"],
  ["create-thumbnail.mjs", "Sampul Instagram"],
  ["create-contact-sheet.mjs", "Contact sheet"],
  ["validate-output.mjs", "QA"],
];
for (const [script, label] of steps) {
  log("build", `▶ ${label}`);
  const r = spawnSync(process.execPath, [join(MOTION, "scripts", script)], { stdio: "inherit", cwd: MOTION });
  if (r.status !== 0) {
    console.error(`✘ Langkah gagal: ${script}`);
    process.exit(r.status || 1);
  }
}
log("build", "✔ semua deliverable dibuat dan lolos QA");
