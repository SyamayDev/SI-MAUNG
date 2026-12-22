/**
 * QA contact sheets from the FINAL MP4 → qa/contact-sheet/
 *   overview.png      one frame per bar (every 2 s, mid-bar), 9 × 5
 *   transitions.png   frames on both sides of every scene change and morph
 *   cta.png           the call to action at full size (first, middle, last frame)
 */
import { join } from "node:path";
import { MOTION, ensureDir, ffmpeg, log } from "./lib/common.mjs";
import { sheet } from "./lib/sheet.mjs";
import { B, EVENTS as E } from "../src/timeline.js";

const src = join(MOTION, "renders/final/SI-MAUNG-Product-Reel-Final.mp4");
const out = ensureDir(join(MOTION, "qa/contact-sheet"));
const tmp = ensureDir(join(MOTION, ".cache/contact"));
const grab = (t, w = 1080) => {
  const f = join(tmp, `t-${t.toFixed(2)}.png`);
  ffmpeg(["-ss", t.toFixed(3), "-i", src, "-frames:v", "1", "-vf", `scale=${w}:-2`, "-update", "1", f]);
  return f;
};
const overview = Array.from({ length: 45 }, (_, b) => B(b) + 1.0);
sheet(overview.map((t) => grab(t)), join(out, "overview.png"), { cols: 9, w: 216, h: 384 });
const marks = [
  0.0, 0.4, E.drainHits[2] + 0.1, E.question + 0.3, E.drop + 0.05, E.drop + 0.4, E.maungIn + 0.3, E.motto[2] + 0.2, E.dive + 0.25, E.phoneIn + 0.2,
  E.phoneIn + 0.6, E.explode + 0.3, E.explode + 1.2, E.collapse + 0.2, E.collapse + 1.2, E.tapRecord + 0.3, E.tapRecord + 0.75, E.sheet + 0.15, E.tapMic + 0.6, E.tokens + 0.3,
  E.review - 0.1, E.review + 0.2, E.review + 0.6, E.markCategory + 0.2, E.tapSave + 0.2, E.flip + 0.2, E.flip + 0.6, E.balance + 0.3, E.roll + 0.8, E.history + 0.2,
  E.fan + 0.5, E.whip + 0.3, E.whip + 0.7, E.arus + 0.3, E.arus + 1.5, E.donut - 0.1, E.donut + 1.0, E.chart - 0.2, E.chart + 0.8, E.chart + 2.7,
  E.insight + 0.2, E.insight + 1.2, E.ring - 0.3, E.ring + 1.0, E.lift + 0.3, E.coinDrop + 0.5, E.deposit + 0.3, E.setor + 0.6, E.after + 0.3, E.goals + 0.4,
  E.goals + 1.5, E.recap[0] + 0.2, E.recap[1] + 0.2, E.recap[2] + 0.2, E.recap[3] + 0.4, E.toCta + 0.3, E.cta + 0.1, E.qrIn + 0.2, E.finalHit + 0.3, 89.95,
];
sheet(marks.map((t) => grab(t)), join(out, "transitions.png"), { cols: 10, w: 216, h: 384 });
sheet([80.5, 85.5, 89.96].map((t) => grab(t)), join(out, "cta.png"), { cols: 3, w: 540, h: 960 });
log("contact-sheet", `${out} (overview, transitions, cta)`);
