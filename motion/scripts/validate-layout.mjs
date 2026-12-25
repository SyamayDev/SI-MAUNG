/**
 * Layout QA — renders the composition frame by frame and checks the real
 * boxes of everything on screen (DOM elements are measured with
 * getBoundingClientRect, canvas/WebGL items register their boxes).
 *
 * Fails on:
 *  - overlaps between elements that do not share a morph group
 *    (text ↔ anything, QR ↔ anything, UI ↔ UI, mascot ↔ UI/text, …);
 *  - text, brand or QR outside the Instagram-safe area
 *    (x 56–1024, y 210–1560) once visible;
 *  - UI/text cut by the frame edge unless marked as an intentional bleed.
 * Writes qa/layout-report.json and qa/layout-report.md.
 *   node scripts/validate-layout.mjs [--step 2]
 */
import { join } from "node:path";
import { writeFileSync } from "node:fs";
import { MOTION, ensureDir, log, writeJson } from "./lib/common.mjs";
import { openComposition } from "./lib/composition.mjs";
import * as REEL from "../src/timeline.js";
import * as ANDROID from "../src/timeline-android.js";

const android = process.argv.includes("--android");
const { FRAMES, FPS } = android ? ANDROID : REEL;

const step = Number(process.argv[process.argv.indexOf("--step") + 1]) || 2;
const SAFE = { x0: 56, x1: 1024, y0: 210, y1: 1560 };
const MIN_VIS = 0.15;

const groupsOf = (b) => new Set(String(b.group || "").split(/\s+/).filter(Boolean));
const share = (a, b) => [...groupsOf(a)].some((g) => groupsOf(b).has(g));
/** overlap area inside the frame (what a viewer can actually see) */
const inter = (a, b) => {
  const w = Math.min(a.x + a.w, b.x + b.w, 1080) - Math.max(a.x, b.x, 0);
  const h = Math.min(a.y + a.h, b.y + b.h, 1920) - Math.max(a.y, b.y, 0);
  return w > 0 && h > 0 ? w * h : 0;
};
/** may a and b overlap? */
function allowed(a, b) {
  if (share(a, b)) return true;
  const roles = [a.role, b.role].sort().join("+");
  // a focus ring / tap may only sit on its own group's elements
  if (roles === "focus+focus") return true;
  return false;
}

const comp = await openComposition({ page: android ? "android.html" : "" });
const issues = new Map(); // key → { kind, a, b, frames: [] }
const add = (kind, a, b, f, detail) => {
  const key = `${kind}|${a}|${b ?? ""}`;
  if (!issues.has(key)) issues.set(key, { kind, a, b, frames: [], detail });
  issues.get(key).frames.push(f);
};
let checked = 0;
const t0 = Date.now();
try {
  for (let f = 0; f < FRAMES; f += step) {
    await comp.page.evaluate((fr) => window.__reel.seek(fr), f);
    const boxes = (await comp.page.evaluate(() => window.__reel.layout())).filter((b) => b.vis >= MIN_VIS && b.w > 1 && b.h > 1);
    checked++;
    for (let i = 0; i < boxes.length; i++) {
      const a = boxes[i];
      // safe area for type, brand and QR
      if (["text", "brand", "qr"].includes(a.role) && a.vis >= 0.6) {
        if (a.x < SAFE.x0 - 0.5 || a.x + a.w > SAFE.x1 + 0.5 || a.y < SAFE.y0 - 0.5 || a.y + a.h > SAFE.y1 + 0.5) add("safe-area", a.id, null, f, `${Math.round(a.x)},${Math.round(a.y)} ${Math.round(a.w)}×${Math.round(a.h)}`);
      }
      // frame clipping
      if (["ui", "text", "brand", "qr"].includes(a.role) && !a.bleed && a.vis >= 0.6) {
        if (a.x < -2 || a.y < -2 || a.x + a.w > 1082 || a.y + a.h > 1922) add("frame-clip", a.id, null, f, `${Math.round(a.x)},${Math.round(a.y)} ${Math.round(a.w)}×${Math.round(a.h)}`);
      }
      for (let j = i + 1; j < boxes.length; j++) {
        const b = boxes[j];
        if (a.id === b.id) continue;
        const area = inter(a, b);
        if (area < 80) continue;
        const small = Math.min(a.w * a.h, b.w * b.h);
        if (area / small < 0.005) continue;
        if (allowed(a, b)) continue;
        const [p, q] = [a, b].sort((x, y) => (x.id < y.id ? -1 : 1));
        add("overlap", `${p.id} (${p.role})`, `${q.id} (${q.role})`, f, `${Math.round((area / small) * 100)}% dari elemen terkecil`);
      }
    }
    if (f % 300 === 0) log("layout", `frame ${f}/${FRAMES} (${((Date.now() - t0) / 1000).toFixed(0)} dtk), temuan ${issues.size}`);
  }
  if (comp.errors.length) throw new Error(comp.errors.join(" | "));
} finally {
  await comp.close();
}

// collapse frame lists into time ranges
const ranges = (frames) => {
  const out = [];
  let s = frames[0];
  let p = frames[0];
  for (const f of frames.slice(1)) {
    if (f - p > step) {
      out.push([s, p]);
      s = f;
    }
    p = f;
  }
  out.push([s, p]);
  return out.map(([a, b]) => (a === b ? `${(a / FPS).toFixed(2)} dtk` : `${(a / FPS).toFixed(2)}–${(b / FPS).toFixed(2)} dtk`));
};
const list = [...issues.values()].map((x) => ({ ...x, count: x.frames.length, when: ranges(x.frames), frames: undefined }));
const QA = ensureDir(join(MOTION, "qa"));
writeJson(join(QA, android ? "android-layout-report.json" : "layout-report.json"), { generated: new Date().toISOString(), framesChecked: checked, step, safeArea: SAFE, issues: list });
const md = [
  "# Layout QA — tabrakan, area aman, terpotong",
  "",
  `Frame diperiksa: ${checked} (setiap ${step} frame dari ${FRAMES}). Area aman teks/merek/QR: x ${SAFE.x0}–${SAFE.x1}, y ${SAFE.y0}–${SAFE.y1}.`,
  "",
  list.length ? "| Jenis | Elemen | Elemen lain | Kapan | Detail |\n| --- | --- | --- | --- | --- |" : "**Tidak ada temuan.** Semua tumpang-tindih yang terjadi adalah transisi yang disengaja (elemen satu grup morph).",
  ...list.map((x) => `| ${x.kind} | ${x.a} | ${x.b ?? "—"} | ${x.when.join(", ")} | ${x.detail} |`),
  "",
];
writeFileSync(join(QA, android ? "android-layout-report.md" : "layout-report.md"), md.join("\n"), "utf8");
for (const x of list) console.log(`✘ ${x.kind}: ${x.a}${x.b ? ` × ${x.b}` : ""} @ ${x.when.join(", ")} — ${x.detail}`);
log("layout", `${checked} frame, ${list.length} temuan`);
if (list.length) process.exitCode = 1;
