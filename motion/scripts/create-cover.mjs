/**
 * Reel cover rendered from the composition's cover layout (src/composition/cover.js):
 * the real 3D MAUNG and the real app UI.
 *   renders/final/SI-MAUNG-Reel-Cover.png          1080×1920
 *   renders/final/SI-MAUNG-Reel-Cover-Feed.png     1080×1350 (central 4:5 band, y 285–1635)
 */
import { join } from "node:path";
import { PNG } from "pngjs";
import { readFileSync } from "node:fs";
import { MOTION, ensureDir, ffmpeg, log } from "./lib/common.mjs";
import { openComposition } from "./lib/composition.mjs";

const dir = ensureDir(join(MOTION, "renders/final"));
const cover = join(dir, "SI-MAUNG-Reel-Cover.png");
const comp = await openComposition();
try {
  const clip = await comp.page.evaluate(() => window.__reel.renderCover());
  await comp.page.screenshot({ path: cover, type: "png", clip });
  if (comp.errors.length) throw new Error(comp.errors.join(" | "));
} finally {
  await comp.close();
}
const feed = join(dir, "SI-MAUNG-Reel-Cover-Feed.png");
ffmpeg(["-i", cover, "-vf", "crop=1080:1350:0:285", "-update", "1", feed]);
for (const f of [cover, feed]) {
  const png = PNG.sync.read(readFileSync(f));
  log("cover", `${f.split(/[\/]/).pop()} — ${png.width}×${png.height}`);
}
