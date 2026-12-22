/**
 * Instagram covers rendered from the composition's dedicated cover layout
 * (src/composition/cover.js) — the real 3D MAUNG and the real app UI.
 *   out/thumbnails/si-maung-reels-cover-1080x1920.png
 *   out/thumbnails/si-maung-feed-cover-1080x1350.png  (central 4:5 band)
 */
import { join } from "node:path";
import { PNG } from "pngjs";
import { readFileSync } from "node:fs";
import { OUT, ensureDir, log } from "./lib/common.mjs";
import { openComposition } from "./lib/composition.mjs";

const dir = ensureDir(join(OUT, "thumbnails"));
const comp = await openComposition();
try {
  for (const [kind, name] of [["reels", "si-maung-reels-cover-1080x1920.png"], ["feed", "si-maung-feed-cover-1080x1350.png"]]) {
    const clip = await comp.page.evaluate((k) => window.__reel.renderCover(k), kind);
    const file = join(dir, name);
    await comp.page.screenshot({ path: file, type: "png", clip });
    const png = PNG.sync.read(readFileSync(file));
    log("thumbnail", `${name} — ${png.width}×${png.height}`);
  }
  if (comp.errors.length) throw new Error(comp.errors.join(" | "));
} finally {
  await comp.close();
}
