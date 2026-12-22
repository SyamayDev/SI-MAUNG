/** Tile PNG frames into one review sheet (ffmpeg xstack). */
import { ffmpeg } from "./common.mjs";
import { basename } from "node:path";
export function sheet(files, out, { cols = 3, w = 360, h = 640 } = {}) {
  const args = [];
  let filt = "";
  files.forEach((f, i) => {
    args.push("-i", f);
    const label = basename(f, ".png").replace(/[:']/g, "");
    filt += `[${i}:v]scale=${w}:${h},drawtext=text='${label}':fontcolor=white:fontsize=18:box=1:boxcolor=black@0.6:x=6:y=6[v${i}];`;
  });
  const layout = files.map((_, k) => `${(k % cols) * w}_${Math.floor(k / cols) * h}`).join("|");
  ffmpeg([...args, "-filter_complex", `${filt}${files.map((_, i) => `[v${i}]`).join("")}xstack=inputs=${files.length}:layout=${layout}:fill=black[o]`, "-map", "[o]", out]);
}
