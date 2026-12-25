/**
 * Quick look at individual moments of the film (for review while editing):
 *   node scripts/preview-frames.mjs 3.5 16.4 27.4 …   (seconds)
 *   node scripts/preview-frames.mjs --android 1 5 …     (the 30-s Android film)
 * Frames are rendered in order (MAUNG's animation is continuous) and saved
 * to .cache/preview/t-<seconds>.png. With --sheet, also tiles them into
 * .cache/preview/sheet.png (6 per row, ⅓ size).
 */
import { join } from "node:path";
import { CACHE, ensureDir, log } from "./lib/common.mjs";
import { openComposition } from "./lib/composition.mjs";
import { sheet } from "./lib/sheet.mjs";

const args = process.argv.slice(2);
const times = args.map(Number).filter((n) => Number.isFinite(n)).sort((a, b) => a - b);
if (!times.length) throw new Error("beri daftar detik, mis. 3.5 16.4");
const dir = ensureDir(join(CACHE, "preview"));
const android = args.includes("--android");
const comp = await openComposition({ page: android ? "android.html" : "" });
const files = [];
try {
  for (const s of times) {
    const f = Math.round(s * 30);
    await comp.page.evaluate((fr) => window.__reel.seek(fr), f);
    const file = join(dir, `${android ? "a" : "t"}-${s.toFixed(2)}.png`);
    await comp.page.screenshot({ path: file, type: "png" });
    files.push(file);
  }
  log("preview", `${times.length} frame`);
  if (comp.errors.length) log("preview", `error konsol: ${comp.errors.join(" | ")}`);
} finally {
  await comp.close();
}
if (args.includes("--sheet")) {
  await sheet(files, join(dir, "sheet.png"), { cols: Math.min(6, files.length), w: 360, h: 640 });
  log("preview", join(dir, "sheet.png"));
}
