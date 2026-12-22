/** One frame every 3 s of the final MP4, tiled 6×5 → out/stills/si-maung-contact-sheet.png */
import { join } from "node:path";
import { OUT, ensureDir, ffmpeg, log } from "./lib/common.mjs";

const src = join(OUT, "master/si-maung-reel-1080x1920.mp4");
const out = join(ensureDir(join(OUT, "stills")), "si-maung-contact-sheet.png");
ffmpeg([
  "-i", src,
  "-vf", "fps=1/3,scale=270:480,drawtext=text='%{pts\\:hms}':fontcolor=white:fontsize=16:box=1:boxcolor=black@0.6:x=6:y=6,tile=6x5:padding=6:margin=6:color=0x0e1533",
  "-frames:v", "1", "-update", "1", out,
]);
log("contact-sheet", out);
