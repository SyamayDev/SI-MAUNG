/**
 * QA contact sheets from the FINAL MP4 → qa/contact-sheet/
 *   overview.png      one frame per bar (every 1.875 s, mid-bar), 12 × 4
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
const overview = Array.from({ length: 48 }, (_, b) => B(b) + 0.94);
sheet(overview.map((t) => grab(t)), join(out, "overview.png"), { cols: 12, w: 180, h: 320 });
const marks = [
  0.0, 0.5, E.leak[1] + 0.2, E.coinOpen + 0.15, E.coinOpen + 0.35, E.meet + 0.6, E.coinReturn + 0.75, B(4) + 0.2, B(4) + 0.5, B(4) + 0.8,
  E.liftSummary + 0.2, E.liftSummary + 0.45, E.summaryReturn + 0.3, E.tapRecord + 0.1, E.tapRecord + 0.35, E.sheetIn + 0.1, E.liftMic + 0.2, E.liftMic + 0.45,
  E.review + 0.15, E.review + 0.35, E.review + 0.55, E.saved + 0.05, E.saved + 0.25, E.balance + 0.2, E.balance + 0.45, E.balance + 0.9, E.balanceRoll + 0.25,
  E.tapHistory + 0.25, E.rowIncome + 0.25, E.toArus + 0.4, E.toArus + 0.7, E.arus + 0.1, E.kategori + 0.3, E.chart + 0.3, E.insight + 0.25, E.collapse + 0.4,
  E.ring + 0.3, E.ringToCard + 0.3, E.ringToCard + 0.6, E.tapDeposit + 0.4, E.tapSetor + 0.35, E.allGoals + 0.3, E.recapOut + 0.2, E.recapOut + 0.6,
  E.recap[1] + 0.3, E.recap[2] + 0.3, E.toCta + 0.4, E.cta + 0.2, E.cta + 0.45, E.qrIn + 0.2, 89.9,
];
sheet(marks.map((t) => grab(t)), join(out, "transitions.png"), { cols: 10, w: 216, h: 384 });
sheet([81, 85.5, 89.96].map((t) => grab(t)), join(out, "cta.png"), { cols: 3, w: 540, h: 960 });
log("contact-sheet", `${out} (overview, transitions, cta)`);
