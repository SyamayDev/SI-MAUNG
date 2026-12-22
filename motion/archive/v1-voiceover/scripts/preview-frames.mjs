/**
 * Quick look at individual moments of the film (for review while editing):
 *   node scripts/preview-frames.mjs 3.5 16.4 27.4 …   (seconds)
 * Frames are rendered in order (MAUNG's animation is continuous) and saved
 * to .cache/preview/t-<seconds>.png.
 */
import { join } from "node:path";
import { CACHE, ensureDir, log } from "./lib/common.mjs";
import { openComposition } from "./lib/composition.mjs";

const times = process.argv.slice(2).map(Number).filter((n) => Number.isFinite(n)).sort((a, b) => a - b);
if (!times.length) throw new Error("beri daftar detik, mis. 3.5 16.4");
const dir = ensureDir(join(CACHE, "preview"));
const comp = await openComposition();
try {
  for (const s of times) {
    const f = Math.round(s * 30);
    await comp.page.evaluate((fr) => window.__reel.seek(fr), f);
    await comp.page.screenshot({ path: join(dir, `t-${s.toFixed(2)}.png`), type: "png" });
    log("preview", `${s}s`);
  }
  if (comp.errors.length) log("preview", `error konsol: ${comp.errors.join(" | ")}`);
} finally {
  await comp.close();
}
