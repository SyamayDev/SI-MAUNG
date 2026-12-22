/**
 * Contact sheet from a rendered video (QA): frames at the given seconds.
 *   node scripts/frames-sheet.mjs <video> <out.png> [--offset s] [--cols n] [--w px] t1 t2 …
 */
import { join } from "node:path";
import { CACHE, ensureDir, ffmpeg } from "./lib/common.mjs";
import { sheet } from "./lib/sheet.mjs";

const a = process.argv.slice(2);
const opt = (k, d) => (a.includes(k) ? Number(a[a.indexOf(k) + 1]) : d);
const [video, out] = a;
const offset = opt("--offset", 0);
const cols = opt("--cols", 8);
const w = opt("--w", 270);
const skip = new Set();
["--offset", "--cols", "--w"].forEach((k) => a.includes(k) && skip.add(a.indexOf(k)).add(a.indexOf(k) + 1));
const times = a.slice(2).filter((_, i) => !skip.has(i + 2)).map(Number).filter(Number.isFinite);
const dir = ensureDir(join(CACHE, "sheet-frames"));
const files = times.map((t) => {
  const f = join(dir, `t-${t.toFixed(2)}.png`);
  ffmpeg(["-ss", String(Math.max(0, t - offset)), "-i", video, "-frames:v", "1", "-update", "1", f]);
  return f;
});
sheet(files, out, { cols, w, h: Math.round((w * 16) / 9) });
console.log(out);
