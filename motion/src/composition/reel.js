/**
 * SI-MAUNG Product Reel — the seven acts (no narration, no subtitles).
 *
 * Composition rules used everywhere:
 *  - one hero at a time in the hero zone (y 500–1500), one headline at a
 *    time in the title zone (y 262–462);
 *  - real UI only: the phone shows real captures; close-ups are windows
 *    ("cards") cropped from the same captures and lifted off the phone;
 *  - intentional overlaps share a layout group (see core.js / validate-layout);
 *  - every transition is one of: lift (phone → card), container morph,
 *    shape morph, shared-element focus ring, masked/circular reveal,
 *    directional push, or a match cut on the beat.
 */
import { B, EVENTS as E, HEADLINES } from "../timeline.js";
import {
  C, H, IMG, W, blob, card, clamp, drawRing, ease, el, ep, focus, h, headline, inflate, lerp, lerpRect, mixColor, phone, phoneAround,
  phoneGeom, pillPath, place, prog, regBox, shotToStage, tag, tapMark, text, win,
} from "./core.js";

let L = {};
export function bindLayers(layers) {
  L = layers;
}

/* ================================================================ real-UI geometry (screenshot px, 1170×2532) */
const NAVMIC = [489, 2319, 192, 192];
const RECORD = [48, 1920, 1074, 162];
const SUM = [30, 1255, 1110, 640];
const BALANCE = [48, 1355, 1074, 118];
const MASUK = [48, 1602, 525, 272];
const KELUAR = [597, 1602, 525, 272];
const MIC_IDLE = [441, 674, 288, 288];
const MIC = [435, 618, 300, 300];
const VP = [60, 568, 1050, 714];
const TRANSCRIPT_A = [343, 1051, 484, 187];
const TRANSCRIPT_B = [204, 1051, 761, 187];
const REV = [40, 420, 1090, 960];
const HEARD = [60, 485, 1050, 336];
const TYPE = [591, 883, 504, 120];
const AMOUNT = [60, 1157, 1050, 161];
const CATEGORY = [60, 1747, 1050, 150];
const SAVE = [597, 2340, 513, 132];
const SAVED = [0, 1463, 1170, 1068];
const SELESAI = [599, 2357, 512, 135];
const RIWAYAT_TAB = [300, 2370, 120, 140];
const ROW_IN = [99, 494, 972, 287];
const ROW_OUT = [99, 989, 972, 287];
const ARUS = [48, 1519, 1074, 545];
const ARUS_IN = [48, 1540, 1074, 175];
const ARUS_OUT = [48, 1715, 1074, 165];
const BAR_IN = { rect: [99, 1656, 972, 42], fill: 972, color: C.incomeFill };
const BAR_OUT = { rect: [99, 1818, 972, 42], fill: 387, color: C.expenseFill };
const SELISIH = [99, 1935, 972, 72];
const KAT = [48, 1495, 1074, 770];
const KAT_BARS = [
  [1731, 480, "#6450c8"],
  [1881, 108, "#e8930c"],
  [2031, 72, "#b4488f"],
  [2181, 54, "#3b6fd8"],
].map(([y, fill, color]) => ({ rect: [261, y, 810, 24], fill, color }));
const CHART = [48, 600, 1074, 1180];
const INSIGHT = [48, 1490, 1074, 600];
const GOAL = [48, 854, 1074, 631];
const GOAL2 = [48, 1534, 1074, 631];
const RING = [99, 905, 192, 192];
const SETOR_TARIK = [99, 1300, 442, 134];
const GOAL_AMOUNT = [339, 1002, 732, 77];
const DEPOSIT = [0, 1292, 1170, 1239];
const DEP_AMOUNT = [60, 1811, 1050, 161];
const DEP_SUBMIT = [597, 2340, 513, 132];

/* ================================================================ stage geometry */
const P2 = { cx: 540, cy: 1097, w: 540 }; // resting phone: outer top ≈ 500, below the title zone
const G2 = phoneGeom(P2);
const onPhone = (rect) => shotToStage(G2, rect);
const navMic = onPhone(NAVMIC);
const navMicC = { x: navMic.x + navMic.w / 2, y: navMic.y + navMic.h / 2 };
/** card geometry for a crop shown w px wide, centred at (540, cy) */
const hero = (rect, w, cy) => ({ x: 540, y: cy, w, h: (rect[3] * w) / rect[2] });
const fromPhone = (rect) => {
  const s = onPhone(rect);
  return { x: s.x + s.w / 2, y: s.y + s.h / 2, w: s.w, h: s.h };
};
const mixGeom = (a, b, k) => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), w: lerp(a.w, b.w, k), h: lerp(a.h, b.h, k) });
const radiusFor = (w) => 34 * clamp(w / 960, 0.35, 1);
const centerOf = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });

/** Focus ring that follows moving targets: keys = [{ t, get: () => stageRect }] */
function follow(t, keys, dur = 0.34) {
  let i = 0;
  while (i + 1 < keys.length && t >= keys[i + 1].t) i++;
  const cur = keys[i].get();
  if (i === 0) return cur;
  const k = ep(t, keys[i].t, keys[i].t + dur);
  return k >= 1 ? cur : lerpRect(keys[i - 1].get(), cur, k);
}
const tapPos = new Map();
const tapAt = (id, t, t0, r, group) => {
  if (t >= t0 - 0.02 && t <= t0 + 0.5) {
    if (!tapPos.has(id) || t <= t0) tapPos.set(id, centerOf(r)); // fixed at the moment of the tap
    const c = tapPos.get(id);
    tapMark(L.front, id, c.x, c.y, prog(t, t0, t0 + 0.45), { size: 64, group });
  }
};

/* ================================================================ background */
let grain = null;
function grainPattern(ctx) {
  if (grain) return grain;
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  const img = g.createImageData(256, 256);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.random() * 255;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  grain = ctx.createPattern(c, "repeat");
  return grain;
}
function paintNight(ctx) {
  const g = ctx.createRadialGradient(540, 820, 0, 540, 900, 1250);
  g.addColorStop(0, C.night2);
  g.addColorStop(0.55, C.night1);
  g.addColorStop(1, C.night0);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}
let glowT = 0;
function paintCream(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, C.cream2);
  g.addColorStop(1, C.cream0);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // the warm light drifts slowly behind the hero
  const gx = 540 + 90 * Math.sin(glowT * 0.55);
  const gy = 960 + 110 * Math.sin(glowT * 0.37 + 1);
  const r = ctx.createRadialGradient(gx, gy, 0, gx, gy, 760 + 40 * Math.sin(glowT * 0.8));
  r.addColorStop(0, "rgba(242,165,22,0.13)");
  r.addColorStop(1, "rgba(242,165,22,0)");
  ctx.fillStyle = r;
  ctx.fillRect(0, 0, W, H);
}
/** circular wipe from (cx, cy): inner world painted inside radius r, amber band at the edge */
function wipe(ctx, outer, inner, cx, cy, r, band) {
  outer(ctx);
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  inner(ctx);
  ctx.restore();
  if (band > 0.5) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(0.1, r - band / 2), 0, Math.PI * 2);
    ctx.lineWidth = band;
    ctx.strokeStyle = C.amber;
    ctx.stroke();
    ctx.restore();
  }
}
const COIN_C = { x: 540, y: 1180 };
const CTA_C = { x: 540, y: 920 };
function background(ctx, t) {
  glowT = t;
  if (t < E.coinOpen) paintNight(ctx);
  else if (t < E.coinOpen + 0.62) {
    const k = ep(t, E.coinOpen, E.coinOpen + 0.62, ease.inOutCubic);
    const r = lerp(46, 1340, k);
    const band = lerp(r, 16, ease.outCubic(clamp(k * 1.6))) * (1 - ep(t, E.coinOpen + 0.45, E.coinOpen + 0.62));
    wipe(ctx, paintNight, paintCream, COIN_C.x, COIN_C.y, r, band);
  } else if (t < E.cta) paintCream(ctx);
  else if (t < E.cta + 0.62) {
    const k = ep(t, E.cta, E.cta + 0.62, ease.inOutCubic);
    const r = lerp(70, 1340, k);
    const band = lerp(70, 16, ease.outCubic(clamp(k * 1.8))) * (1 - ep(t, E.cta + 0.45, E.cta + 0.62));
    wipe(ctx, paintCream, paintNight, CTA_C.x, CTA_C.y, r, band);
  } else paintNight(ctx);
  ctx.save();
  ctx.globalAlpha = 0.03;
  ctx.fillStyle = grainPattern(ctx);
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

/* ================================================================ MAUNG (the app's own 3D mascot) */
function maungBox(m) {
  const w = m.height * 0.72;
  regBox("maung", "mascot", { x: m.x - w / 2, y: m.feetY - m.height * 1.04, w, h: m.height * 1.04 }, { vis: m.opacity ?? 1, bleed: true });
}

/* ================================================================ Act 1 — hook & identity */
const LEAKS = [
  { html: "Nasi padang <b>−Rp28.000</b>", near: [300, 1330], away: [-420, 1290] },
  { html: "Es teh &amp; gorengan <b>−Rp12.000</b>", near: [780, 1330], away: [1500, 1290] },
  { html: "Makan malam <b>−Rp35.000</b>", near: [540, 1440], away: [540, 2160] },
];
function actHook(t, M) {
  if (t > B(4) + 0.6) return;
  // the hero line, word by word on the beat
  if (t < E.coinOpen + 0.5) {
    headline(L.top, "hook", ["Uang ke mana,", "*ya?*"], t, { times: [-0.1, 0.36, 0.83, 1.3], t1: E.coinOpen - 0.12, y: 545, size: 128, theme: "night", cls: "hl--hook", dur: 0.5 });
  }
  // the coin: it loses a little with every expense
  if (t < E.coinOpen) {
    const shrink = E.leak.reduce((s, tl) => s + 0.2 * ease.settle(prog(t, tl, tl + 0.32)), 0);
    const impact = 1 + 0.14 * (1 - ep(t, 0, 0.32, ease.outCubic));
    const node = el("coin", L.front, () => h("div", "coin", "Rp"));
    place(node, { x: COIN_C.x, y: COIN_C.y, w: 230, hgt: 230, scale: (1 - shrink) * impact });
    tag(node, "deco", { group: "coin" });
  }
  LEAKS.forEach((lk, i) => {
    const t0 = E.leak[i];
    if (t < t0 || t > t0 + 0.6) return;
    const a = ease.outCubic(prog(t, t0, t0 + 0.22));
    const b = ease.inCubic(prog(t, t0 + 0.22, t0 + 0.58));
    const x = b > 0 ? lerp(lk.near[0], lk.away[0], b) : lerp(COIN_C.x, lk.near[0], a);
    const y = b > 0 ? lerp(lk.near[1], lk.away[1], b) : lerp(COIN_C.y, lk.near[1], a);
    const node = el(`leak${i}`, L.front, () => h("div", "leak", lk.html));
    node.__w ??= node.offsetWidth;
    node.__h ??= node.offsetHeight;
    place(node, { x, y, w: node.__w, hgt: node.__h, scale: lerp(0.5, 1, a), opacity: Math.min(1, a * 3) });
    tag(node, "deco", { group: "coin", bleed: true });
  });
  // the coin opens into SI-MAUNG's world (background wipe) — then meet MAUNG
  if (t >= E.meet - 0.1 && t < B(4)) {
    const out = E.motto[2] + 0.47; // B(3,3)
    headline(L.top, "meet-k", ["Kenalan dengan"], t, { t0: E.meet, t1: out, y: 300, size: 46, cls: "label" });
    headline(L.top, "meet-w", ["SI *MAUNG*"], t, { t0: E.meet + 0.12, t1: out + 0.03, y: 374, size: 150, cls: "wordmark" });
    headline(L.top, "motto", ["Catat. Pantau. *Kelola.*"], t, { times: E.motto.map((m) => m - 0.1), t1: out + 0.06, y: 566, size: 58, cls: "motto" });
  }
  if (t >= E.meet - 0.06 && t < B(3, 3) + 0.27) {
    const rise = ease.outCubic(prog(t, E.meet - 0.05, E.meet + 0.6));
    const sink = ease.inCubic(prog(t, B(3, 3) - 0.08, B(3, 3) + 0.26));
    const m = { visible: true, opacity: 1, x: 540, feetY: lerp(2500, 1565, rise) + sink * 1100, height: 820, yaw: 0, pose: t > E.motto[2] ? { cheer: 1 } : { wave: 1 }, expression: "happy", night: 0, lookX: 540, lookY: 760 };
    Object.assign(M, m);
    maungBox(m);
  }
  // Act 1 → 2: a coin pops in exactly where the app's mic button will be;
  // the phone then grows around it (the coin becomes the button).
  if (t >= B(3, 3) + 0.3 && t < B(4) + 1.0) {
    const pop = ease.outBack(prog(t, B(3, 3) + 0.3, B(4)), 1.4);
    const land = ep(t, B(4), B(4) + 0.6, ease.inOutCubic);
    const d = lerp(lerp(0, 104, pop), navMic.w, land);
    const node = el("coin2", L.front, () => h("div", "coin coin--small"));
    const glyph = 1 - ep(t, B(4), B(4) + 0.25);
    if (node.__g !== glyph.toFixed(2)) {
      node.innerHTML = `<span style="opacity:${glyph.toFixed(2)};font-size:40px">Rp</span>`;
      node.__g = glyph.toFixed(2);
    }
    const fade = 1 - ep(t, B(4) + 0.62, B(4) + 0.85);
    place(node, { x: navMicC.x, y: navMicC.y, w: d, hgt: d, opacity: fade });
    node.style.boxShadow = land > 0.5 ? "none" : "";
    tag(node, "deco", { group: "p2", vis: fade });
  }
}

/* ================================================================ Act 2 — the product */
function phoneBuild(t) {
  const s = lerp(0.1, 1, ease.outExpo(prog(t, B(4), B(4) + 0.85)));
  return phoneAround(585, 2415, navMicC.x, navMicC.y, P2.w * s);
}
const SUM_HERO = hero(SUM, 960, 905);
function actReveal(t) {
  if (t < B(4) || t > E.liftMic) return;
  let g = t < B(4) + 0.86 ? phoneBuild(t) : P2;
  if (t >= B(4) + 0.86 && t < E.summaryReturn) {
    const k = ep(t, B(4) + 0.86, E.liftSummary + 0.7, ease.inOutSine);
    const w = P2.w * (1 + 0.045 * k);
    g = { cx: P2.cx, w, cy: P2.cy + (phoneGeom({ ...P2, w }).sh - G2.sh) / 2 };
  }
  const slot = (rect) => {
    const s = shotToStage(phoneGeom(g), rect);
    return { x: s.x + s.w / 2, y: s.y + s.h / 2, w: s.w, h: s.h };
  };
  // summary card: lift off at B(6), return at B(8)
  const up = ep(t, E.liftSummary, E.liftSummary + 0.7);
  const down = ep(t, E.summaryReturn, E.summaryReturn + 0.6);
  const lifted = up - down;
  // the phone clears out while the card still covers its slot (no ghost copy)
  const ph = { ...g, cy: g.cy + 140 * lifted };
  const phoneVis = 1 - clamp(lifted * 3.4);
  const sheet = t >= E.tapRecord + 0.08;
  const pg = phone(L.back, "p2", {
    ...ph,
    src: "dash-1-pre-voice",
    src2: sheet ? "voice-1-idle" : undefined,
    wipe: sheet ? ep(t, E.tapRecord + 0.08, E.sheetIn + 0.15, ease.outCubic) : undefined,
    opacity: phoneVis,
    group: "p2",
  });
  if (lifted > 0.001) {
    const geo = mixGeom(slot(SUM), SUM_HERO, lifted);
    const c = card(L.mid, "sum", { ...geo, src: "dash-1-pre-voice", rect: SUM, radius: radiusFor(geo.w), group: "p2", bg: "#f7e6c4" });
    // focus ring across balance → money in → money out
    if (t > E.summaryMarks[0] - 0.2 && t < E.summaryReturn + 0.35) {
      const r = follow(t, [
        { t: 0, get: () => c.map(BALANCE) },
        { t: E.summaryMarks[1], get: () => c.map(MASUK) },
        { t: E.summaryMarks[2], get: () => c.map(KELUAR) },
      ]);
      const op = win(t, E.summaryMarks[0] - 0.2, E.summaryReturn + 0.3, 0.2, 0.25);
      focus(L.front, "f-sum", r, { opacity: op, group: "p2" });
    }
  }
  // record button → tap
  if (t > E.summaryReturn + 0.5 && t < E.tapRecord + 0.2) {
    const op = win(t, E.summaryReturn + 0.5, E.tapRecord + 0.15, 0.2, 0.12);
    focus(L.front, "f-rec", shotToStage(pg, RECORD), { opacity: op, group: "p2", radius: 30 });
  }
  tapAt("tap-rec", t, E.tapRecord, shotToStage(pg, RECORD), "p2");
  // shape morph: the amber “Catat dengan suara” pill becomes the mic
  if (t >= E.tapRecord + 0.06 && t < E.sheetIn + 0.5) {
    const k = ep(t, E.tapRecord + 0.1, E.sheetIn + 0.2, ease.inOutCubic);
    const a = { ...shotToStage(pg, RECORD), r: 30 };
    const b0 = shotToStage(pg, MIC_IDLE);
    const b = { ...b0, r: b0.w / 2 };
    const r = lerpRect(a, b, k);
    const op = 1 - ep(t, E.sheetIn + 0.22, E.sheetIn + 0.42);
    blob(L.front, "m-mic", { ...r, r: r.r, color: C.amber, opacity: op, group: "p2" });
  }
}

/* ================================================================ Act 3 — voice → transaction → balance → history */
const VP_HERO = hero(VP, 960, 880);
const REV_HERO = hero(REV, 960, 950);
const SAVED_HERO = hero(SAVED, 940, 975);
let transcriptRows = null;
/** background colour of each transcript row, sampled at both sides (for the live-typing reveal) */
function sampleRows() {
  if (transcriptRows) return transcriptRows;
  const img = IMG["voice-2-listening"];
  const c = document.createElement("canvas");
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const g = c.getContext("2d");
  g.drawImage(img, 0, 0);
  const [x, y, w, hh] = TRANSCRIPT_A;
  const left = g.getImageData(x - 8, y, 1, hh).data;
  const right = g.getImageData(x + w + 8, y, 1, hh).data;
  transcriptRows = [];
  for (let i = 0; i < hh; i++) transcriptRows.push([`rgb(${left[i * 4]},${left[i * 4 + 1]},${left[i * 4 + 2]})`, `rgb(${right[i * 4]},${right[i * 4 + 1]},${right[i * 4 + 2]})`]);
  return transcriptRows;
}
/** silent speech: syllable envelope used only to drive the waveform picture */
function speech(t) {
  let e = 0;
  E.syllables.forEach((s, i) => {
    e = Math.max(e, Math.exp(-(((t - s) / 0.075) ** 2)) * (0.72 + 0.28 * Math.abs(Math.sin(i * 2.7))));
  });
  return e;
}
/** a calm beat-synced pulse (recap) */
const pulse = (t) => 0.35 + 0.65 * Math.abs(Math.sin((Math.PI * t) / 0.46875)) ** 3;
function drawWave(ctx, cx, cy, t, amt, env = speech) {
  if (amt <= 0.001) return;
  ctx.save();
  ctx.fillStyle = C.amberDeep;
  for (const side of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const e = env(t - i * 0.02) * (0.55 + 0.45 * Math.abs(Math.sin(i * 1.9 + t * 7.3)));
      const hgt = (12 + e * 96 * (1 - i * 0.07)) * amt;
      const x = cx + side * (176 + i * 22);
      ctx.globalAlpha = amt * (1 - i * 0.08);
      pillPath(ctx, x - 5, cy - hgt / 2, 10, hgt);
      ctx.fill();
    }
  }
  ctx.restore();
}
function actVoice(t) {
  if (t <= E.liftMic || t >= E.balance + 0.6) return;
  // phone leaves as the mic panel lifts off it; it comes back for the save
  const up = ep(t, E.liftMic, E.liftMic + 0.7);
  const back = ep(t, E.balance, E.balance + 0.6);
  // the card's journey
  let geo;
  let o;
  if (t < E.review) {
    geo = mixGeom(fromPhone(VP), VP_HERO, up);
    const state = t < E.heardA ? "voice-1-idle" : t < E.heardB ? "voice-2-listening" : "voice-3-heard";
    const prev = t < E.heardA ? "voice-1-idle" : t < E.heardB ? "voice-1-idle" : "voice-2-listening";
    const sw = t < E.heardA ? 1 : ep(t, t < E.heardB ? E.heardA : E.heardB, (t < E.heardB ? E.heardA : E.heardB) + 0.14);
    const amt = win(t, E.tapMic + 0.12, E.listenEnd + 0.12, 0.2, 0.15);
    o = {
      src: prev, rect: VP, src2: state, mix: state === prev ? 0 : sw,
      draw: (ctx, api) => {
        const m = api.local(MIC, "b");
        drawWave(ctx, m.x + m.w / 2, m.y + m.h / 2, t, amt);
        // live transcription: hide the not-yet-heard part of “gajian tiga juta”
        if (state === "voice-2-listening") {
          const rows = sampleRows();
          const tr = api.local(TRANSCRIPT_A, "b");
          const reveal = ep(t, E.syllables[0], E.syllables[6] + 0.12, ease.linear);
          const x0 = tr.x + tr.w * reveal;
          const step = tr.h / rows.length;
          rows.forEach(([lc, rc], i) => {
            const g = ctx.createLinearGradient(tr.x - 3, 0, tr.x + tr.w + 3, 0);
            g.addColorStop(0, lc);
            g.addColorStop(1, rc);
            ctx.fillStyle = g;
            ctx.fillRect(x0, tr.y + i * step, tr.x + tr.w + 4 - x0, step + 0.6);
          });
        }
      },
    };
  } else if (t < E.saved - 0.2) {
    const k = ep(t, E.review, E.review + 0.7);
    geo = mixGeom(VP_HERO, REV_HERO, k);
    const pan = 1100 * ep(t, E.markCategory - 0.1, E.markCategory + 0.45);
    o = k < 1 ? { src: "voice-3-heard", rect: VP, src2: "voice-4-review", rect2: REV, mix: ep(t, E.review + 0.05, E.review + 0.5, ease.linear), fadeThrough: true } : { src: "voice-4-review", rect: REV, pan };
  } else if (t < E.balance + 0.01) {
    const k = ep(t, E.saved - 0.2, E.saved + 0.45);
    geo = mixGeom(REV_HERO, SAVED_HERO, k);
    o = k < 1 ? { src: "voice-4-review", rect: REV, pan: 1100, src2: "voice-5-saved", rect2: SAVED, slide: k, anchor: 0 } : { src: "voice-5-saved", rect: SAVED };
  } else {
    // back into the phone, where the saved sheet really lives
    geo = mixGeom(SAVED_HERO, fromPhone(SAVED), back);
    o = { src: "voice-5-saved", rect: SAVED, opacity: 1 - ep(t, E.balance + 0.5, E.balance + 0.6) };
  }
  const c = card(L.mid, "voice", { ...geo, ...o, radius: radiusFor(geo.w), group: "voice", bg: t < E.review ? "#f6e8cb" : C.surface });
  // the phone under the card (leaving / returning)
  const pv = t < E.balance ? 1 - clamp(up * 3.4) : clamp((back - 0.7) / 0.3);
  if (pv > 0.001) {
    const lifted = t < E.balance ? up : 1 - back;
    phone(L.back, "p3", { ...P2, cy: P2.cy + 140 * lifted, src: t < E.balance ? "voice-1-idle" : "voice-5-saved", opacity: pv, group: "voice" });
  }
  // taps & the travelling focus ring (shared element: transcript → heard → type → amount → category → save)
  tapAt("tap-mic", t, E.tapMic, c.map(MIC, "b"), "voice");
  tapAt("tap-mic2", t, E.listenEnd, c.map(MIC, "b"), "voice");
  if (t > E.review - 0.35 && t < E.saved) {
    const keys = [
      { t: 0, get: () => (t < E.review ? c.map(TRANSCRIPT_B, "b") : t < E.review + 0.7 ? c.map(TRANSCRIPT_B, "a") : c.map(HEARD)) },
      { t: E.review + 0.02, get: () => c.map(HEARD, t < E.review + 0.7 ? "b" : "a") },
      { t: E.markType, get: () => c.map(TYPE) },
      { t: E.markAmount, get: () => c.map(AMOUNT) },
      { t: E.markCategory, get: () => c.map(CATEGORY) },
      { t: E.markSave, get: () => c.map(SAVE) },
    ];
    const op = win(t, E.review - 0.35, E.saved - 0.05, 0.25, 0.2);
    focus(L.front, "f-voice", follow(t, keys, 0.4), { opacity: op, group: "voice", radius: 20 });
  }
  tapAt("tap-save", t, E.tapSave, c.map(SAVE), "voice");
}
function actBalance(t) {
  if (t < E.balance + 0.6 || t > E.rowIncome + 0.8) return;
  // phone: saved sheet → tap “Selesai” → sheet closes → balance rolls → open Riwayat
  const closeK = ep(t, E.balance + 0.72, E.balanceRoll + 0.04, ease.inOutCubic);
  const roll = prog(t, E.balanceRoll, E.balanceRoll + 0.55);
  const roll2 = prog(t, E.balanceRoll + 0.12, E.balanceRoll + 0.67);
  const nav = ep(t, E.tapHistory + 0.06, E.tapHistory + 0.5, ease.inOutCubic);
  const lift = ep(t, E.rowIncome, E.rowIncome + 0.6);
  const closed = t >= E.balanceRoll;
  const o = closed
    ? { src: "dash-1-pre-voice", patches: [{ rect: BALANCE, a: "dash-1-pre-voice", b: "dash-1-after-voice", k: roll }, { rect: MASUK, a: "dash-1-pre-voice", b: "dash-1-after-voice", k: roll2 }] }
    : { src: "voice-5-saved", src2: "dash-1-pre-voice", wipe: closeK, wipeTop: true };
  if (nav > 0) Object.assign(o, { src2: "history-6-rows", ax: -0.28 * nav, bx: 1 - nav, mix: 1 });
  if (nav > 0.999) Object.assign(o, { src: "history-6-rows", src2: undefined, patches: [], ax: 0 });
  const pg = phone(L.back, "p4", { ...P2, cy: P2.cy + 140 * lift, opacity: 1 - clamp(lift * 3.4), group: "hist", ...o });
  tapAt("tap-done", t, E.balance + 0.64, shotToStage(pg, SELESAI), "hist");
  if (t > E.balanceRoll - 0.15 && t < E.tapHistory) {
    const op = win(t, E.balanceRoll - 0.15, E.tapHistory - 0.05, 0.2, 0.2);
    focus(L.front, "f-bal", shotToStage(pg, BALANCE), { opacity: op, group: "hist", radius: 18 });
  }
  tapAt("tap-hist", t, E.tapHistory, shotToStage(pg, RIWAYAT_TAB), "hist");
}
/* rows → monthly flow: individual transactions gather into the Arus card */
const ROW_IN_HERO = hero(ROW_IN, 900, 735);
const ROW_OUT_HERO = hero(ROW_OUT, 900, 1065);
const ARUS_HERO = hero(ARUS, 960, 880);
function arusSection(rect) {
  const k = ARUS_HERO.w / ARUS[2];
  const top = ARUS_HERO.y - ARUS_HERO.h / 2;
  return { x: 540, y: top + (rect[1] - ARUS[1] + rect[3] / 2) * k, w: ARUS_HERO.w, h: rect[3] * k };
}
function actRows(t) {
  if (t < E.rowIncome - 0.05 || t > E.arus + 0.3) return;
  const merge = ep(t, E.toArus + 0.15, E.arus - 0.05, ease.inOutCubic);
  const fadeContent = ep(t, E.toArus + 0.3, E.arus - 0.25);
  [
    [ROW_IN, ROW_IN_HERO, arusSection(ARUS_IN), 0],
    [ROW_OUT, ROW_OUT_HERO, arusSection(ARUS_OUT), 0.12],
  ].forEach(([rect, heroG, target, delay], i) => {
    const up = ep(t, E.rowIncome + delay, E.rowIncome + delay + 0.65);
    let geo = mixGeom(fromPhone(rect), heroG, up);
    geo = mixGeom(geo, target, merge);
    const end = 1 - ep(t, E.arus - 0.12, E.arus + 0.05);
    card(L.mid, `row${i}`, { ...geo, src: "history-6-rows", rect, opacity: (1 - fadeContent) * end + 0.0001, radius: lerp(radiusFor(geo.w), 0, merge), group: "hist dash", shadow: merge > 0.5 ? "none" : undefined });
    if (fadeContent > 0) blob(L.mid, `rowbg${i}`, { x: geo.x - geo.w / 2, y: geo.y - geo.h / 2, w: geo.w, h: geo.h, r: lerp(radiusFor(geo.w), 0, merge), color: C.surface, opacity: fadeContent * end, group: "hist dash", role: "ui" });
  });
  if (t > E.rowIncome + 0.5 && t < E.toArus + 0.1) {
    const k = (rect, which) => () => {
      const up = ep(t, E.rowIncome + which * 0.12, E.rowIncome + which * 0.12 + 0.65);
      const g = mixGeom(fromPhone(rect), which ? ROW_OUT_HERO : ROW_IN_HERO, up);
      return { x: g.x - g.w / 2, y: g.y - g.h / 2, w: g.w, h: g.h };
    };
    const r = follow(t, [{ t: 0, get: k(ROW_IN, 0) }, { t: E.rowExpense, get: k(ROW_OUT, 1) }]);
    focus(L.front, "f-rows", inflate(r, -4), { opacity: win(t, E.rowIncome + 0.5, E.toArus + 0.1, 0.2, 0.2), group: "hist", radius: 30 });
  }
}

/* ================================================================ Act 4 — dashboard & insights */
const KAT_HERO = hero(KAT, 960, 905);
const CHART_HERO = hero(CHART, 900, 1012);
const INSIGHT_HERO = hero(INSIGHT, 960, 905);
const DISC = { x: 540, y: 905, d: 210 };
/** redraw a real horizontal bar exactly (track + fill) at progress p */
function hbar(ctx, api, bar, p, which = "a") {
  const r = api.local(bar.rect, which);
  ctx.fillStyle = C.track;
  pillPath(ctx, r.x, r.y, r.w, r.h);
  ctx.fill();
  const fw = (bar.fill / bar.rect[2]) * r.w * p;
  if (fw > 0.5) {
    ctx.fillStyle = bar.color;
    pillPath(ctx, r.x, r.y, fw, r.h);
    ctx.fill();
  }
}
function arusBars(ctx, api, t0, t, which = "a") {
  hbar(ctx, api, BAR_IN, ep(t, t0, t0 + 0.8, ease.outCubic), which);
  hbar(ctx, api, BAR_OUT, ep(t, t0 + 0.3, t0 + 1.05, ease.outCubic), which);
}
function katBars(ctx, api, t0, t, which = "a") {
  KAT_BARS.forEach((bar, i) => hbar(ctx, api, bar, ep(t, t0 + i * 0.12, t0 + i * 0.12 + 0.6, ease.outCubic), which));
}
let chartBars = null;
function chartGrow(ctx, api, t0, t) {
  chartBars ??= IMG.rects["analytics-chart-12"].bars;
  const img = IMG["analytics-chart-12"];
  chartBars.forEach(([x, y, w, hh], i) => {
    const month = i % 12;
    const isExpense = i >= 12;
    const p = ep(t, t0 + month * 0.075 + (isExpense ? 0.04 : 0), t0 + month * 0.075 + (isExpense ? 0.04 : 0) + 0.5, ease.outCubic);
    const r = api.local([x, y - 2, w, hh + 2]);
    // cover the captured bar (and its anti-aliased edges) with a clean column
    // from the gap just left of it — the grid lines stay intact
    const c = api.local([x - 2, y - 4, w + 4, hh + 5]);
    ctx.drawImage(img, isExpense ? x - 3 : x - 4, y - 4, 1, hh + 5, c.x, c.y, c.w, c.h);
    const bh = r.h * p;
    if (bh > 0.5) {
      ctx.fillStyle = isExpense ? C.expenseFill : C.incomeFill;
      const rr = Math.min(r.w / 2, 18 * (r.w / w) * 0.66, bh);
      ctx.beginPath();
      ctx.moveTo(r.x, r.y + r.h);
      ctx.lineTo(r.x, r.y + r.h - bh + rr);
      ctx.arcTo(r.x, r.y + r.h - bh, r.x + rr, r.y + r.h - bh, rr);
      ctx.lineTo(r.x + r.w - rr, r.y + r.h - bh);
      ctx.arcTo(r.x + r.w, r.y + r.h - bh, r.x + r.w, r.y + r.h - bh + rr, rr);
      ctx.lineTo(r.x + r.w, r.y + r.h);
      ctx.closePath();
      ctx.fill();
    }
  });
}
function actDash(t) {
  if (t < E.arus - 0.5 || t > E.ring + 0.05) return;
  // Arus → Kategori (container morph + content slide)
  if (t < E.chart + 0.7) {
    const appear = ep(t, E.arus - 0.45, E.arus - 0.1);
    const toKat = ep(t, E.kategori, E.kategori + 0.7);
    const push = ep(t, E.chart, E.chart + 0.62, ease.inOutCubic);
    let geo = mixGeom(ARUS_HERO, KAT_HERO, toKat);
    geo = { ...geo, x: geo.x - 1080 * push };
    const o =
      toKat <= 0
        ? { src: "dash-3-arus", rect: ARUS, draw: (ctx, api) => arusBars(ctx, api, E.arus + 0.1, t) }
        : toKat < 1
          ? { src: "dash-3-arus", rect: ARUS, src2: "dash-4-kategori", rect2: KAT, slide: toKat, draw: (ctx, api) => { arusBars(ctx, api, E.arus + 0.1, t); katBars(ctx, api, E.kategori + 0.25, t, "b"); } }
          : { src: "dash-4-kategori", rect: KAT, draw: (ctx, api) => katBars(ctx, api, E.kategori + 0.25, t) };
    const c = card(L.mid, "dash", { ...geo, ...o, opacity: appear, radius: 34, group: "dash", bleed: push > 0 });
    if (t > E.arus + 1.6 && t < E.kategori + 0.1) {
      focus(L.front, "f-selisih", c.map(SELISIH), { opacity: win(t, E.arus + 1.7, E.kategori, 0.25, 0.2), group: "dash", radius: 18 });
    }
  }
  // Kategori → chart: horizontal push
  if (t >= E.chart && t < E.insight + 0.34) {
    const push = ep(t, E.chart, E.chart + 0.62, ease.inOutCubic);
    const zoomOut = ep(t, E.insight, E.insight + 0.32, ease.inCubic);
    card(L.mid, "chart", { ...CHART_HERO, x: 540 + 1080 * (1 - push), bleed: push < 1, src: "analytics-chart-12", rect: CHART, scale: 1 + 0.05 * zoomOut, opacity: 1 - zoomOut, radius: 34, group: "chart", draw: (ctx, api) => chartGrow(ctx, api, E.chart + 0.45, t) });
  }
  // chart → insight: scale-through, then the insight folds into an amber disc
  if (t >= E.insight + 0.3) {
    const inK = ep(t, E.insight + 0.3, E.insight + 0.75, ease.outCubic);
    const fold = ep(t, E.collapse + 0.06, E.collapse + 0.8, ease.inOutCubic);
    const contentOut = ep(t, E.collapse, E.collapse + 0.2);
    if (fold <= 0) {
      card(L.mid, "insight", { ...INSIGHT_HERO, src: "dash-4-wawasan", rect: INSIGHT, scale: lerp(0.9, 1, inK), opacity: inK * (1 - contentOut) + 0.0001, radius: 34, group: "chart" });
    }
    if (contentOut > 0) {
      const g = { x: lerp(INSIGHT_HERO.x, DISC.x, fold), y: lerp(INSIGHT_HERO.y, DISC.y, fold), w: lerp(INSIGHT_HERO.w, DISC.d, fold), h: lerp(INSIGHT_HERO.h, DISC.d, fold) };
      const breathe = 1 + [1, 2, 3].reduce((s, b) => s + 0.07 * Math.exp(-(((t - B(27, b)) / 0.07) ** 2)), 0) * fold;
      const d = { w: g.w * breathe, h: g.h * breathe };
      blob(L.mid, "disc", { x: g.x - d.w / 2, y: g.y - d.h / 2, w: d.w, h: d.h, r: lerp(34, DISC.d / 2, fold), color: mixColor(C.surface, C.amber, ep(t, E.collapse + 0.15, E.collapse + 0.7)), opacity: 1, group: "chart goal", role: "ui", shadow: `0 ${lerp(40, 20, fold)}px ${lerp(80, 40, fold)}px -30px rgba(14,21,51,${lerp(0.45, 0.3, fold).toFixed(2)})` });
    }
  }
}

/* ================================================================ Act 5 — savings goals */
const GOAL_HERO = hero(GOAL, 960, 890);
const DEP_HERO = hero(DEPOSIT, 860, 1000);
function goalRingStage(c) {
  const r = c.map(RING);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2, size: r.w };
}
function actSavings(t, fx) {
  if (t < E.ring - 0.05 || t > E.recap[0]) return;
  const BIG = { x: 540, y: 905, size: 460 };
  // the goal card: grows out of the ring (circular reveal), then deposit, then back
  const toDep = ep(t, E.tapDeposit + 0.25, E.tapDeposit + 0.9);
  const fromDep = ep(t, E.tapSetor + 0.25, E.tapSetor + 0.85);
  const intoPhone = ep(t, E.allGoals, E.allGoals + 0.65);
  let c = null;
  if (t >= E.ringToCard + 0.62) {
    let geo = GOAL_HERO;
    let o;
    if (toDep <= 0) o = { src: "savings-1-list", rect: GOAL };
    else if (fromDep <= 0) {
      geo = mixGeom(GOAL_HERO, DEP_HERO, toDep);
      o = toDep < 1 ? { src: "savings-1-list", rect: GOAL, src2: "savings-2-deposit", rect2: DEPOSIT, slide: toDep } : { src: "savings-2-deposit", rect: DEPOSIT };
    } else {
      geo = mixGeom(DEP_HERO, GOAL_HERO, fromDep);
      o = fromDep < 1 ? { src: "savings-2-deposit", rect: DEPOSIT, src2: "savings-3-after", rect2: GOAL, slide: fromDep, slideDir: -1 } : { src: "savings-3-after", rect: GOAL };
    }
    if (intoPhone > 0) geo = mixGeom(GOAL_HERO, fromPhone(GOAL), intoPhone);
    const ringRev = ep(t, E.ringToCard + 0.62, E.ringToCard + 1.2, ease.outCubic);
    // card-space centre of the ring for the reveal
    const kk = geo.w / GOAL[2];
    const rc = { cx: (RING[0] - GOAL[0] + RING[2] / 2) * kk, cy: (RING[1] - GOAL[1] + RING[3] / 2) * kk };
    const after = t >= E.tapSetor;
    const ringV = ep(t, E.tapSetor + 0.95, E.tapSetor + 1.55, ease.inOutCubic);
    c = card(L.mid, "goal", {
      ...geo, ...o, radius: radiusFor(geo.w), group: "goal",
      opacity: 1 - ep(t, E.allGoals + 0.55, E.allGoals + 0.65),
      reveal: ringRev < 1 ? { ...rc, r: lerp(RING[2] * kk * 0.5, 1300, ringRev) } : undefined,
      draw: after && fromDep > 0 && t < E.tapSetor + 1.7 ? (ctx, api) => {
        const r = api.local(RING, fromDep < 1 ? "b" : "a");
        drawRing(ctx, r.x + r.w / 2, r.y + r.h / 2, r.w, lerp(0.4, 0.45, ringV), { fill: C.surface });
      } : undefined,
    });
  }
  // phone with all goals (after the card returns)
  const exit = ep(t, E.recapOut - 0.45, E.recapOut + 0.1, ease.inCubic);
  if (intoPhone > 0 && exit < 1) {
    const pg = phone(L.back, "p5", { ...P2, cy: P2.cy + 140 * (1 - intoPhone) + 1500 * exit, opacity: clamp((intoPhone - 0.7) / 0.3), src: "savings-3-after", group: "goal", bleed: exit > 0 });
    if (t > E.goalMarks[0] - 0.2 && t < E.goalMarks[2]) {
      const r = follow(t, [{ t: 0, get: () => shotToStage(pg, GOAL) }, { t: E.goalMarks[1], get: () => shotToStage(pg, GOAL2) }]);
      focus(L.front, "f-goals", r, { opacity: win(t, E.goalMarks[0] - 0.2, E.goalMarks[2], 0.2, 0.2), group: "goal", radius: 26 });
    }
  }
  // focus ring inside the card: Setor/tarik → (sheet) amount → Setor → (card) new total
  if (c) {
    if (t > E.ringToCard + 1.45 && t < E.tapDeposit + 0.2) focus(L.front, "f-goal1", c.map(SETOR_TARIK), { opacity: win(t, E.ringToCard + 1.45, E.tapDeposit + 0.2, 0.2, 0.15), group: "goal", radius: 22 });
    if (t > E.markDepositAmount - 0.05 && t < E.tapSetor + 0.2) {
      const r = follow(t, [{ t: 0, get: () => c.map(DEP_AMOUNT) }, { t: E.tapSetor - 0.47, get: () => c.map(DEP_SUBMIT) }], 0.35);
      focus(L.front, "f-goal2", r, { opacity: win(t, E.markDepositAmount - 0.05, E.tapSetor + 0.2, 0.2, 0.15), group: "goal", radius: 22 });
    }
    if (t > E.tapSetor + 1.6 && t < E.allGoals + 0.25) focus(L.front, "f-goal3", c.map(GOAL_AMOUNT), { opacity: win(t, E.tapSetor + 1.6, E.allGoals + 0.25, 0.2, 0.2), group: "goal", radius: 18 });
  }
  if (c) {
    tapAt("tap-dep", t, E.tapDeposit, c.map(SETOR_TARIK), "goal");
    tapAt("tap-setor", t, E.tapSetor, c.map(DEP_SUBMIT), "goal");
  }
  // the disc becomes the app's progress ring, then lands on the real ring
  if (t < E.ringToCard + 1.35) {
    const grow = ep(t, E.ring, E.ring + 0.6, ease.inOutCubic);
    const value = 0.4 * ep(t, E.ring + 0.22, E.ring + 1.25, ease.outCubic);
    const land = ep(t, E.ringToCard, E.ringToCard + 0.62, ease.inOutCubic);
    const target = c ? goalRingStage(c) : { x: 60 + (RING[0] - GOAL[0] + 96) * (960 / 1074), y: GOAL_HERO.y - GOAL_HERO.h / 2 + (RING[1] - GOAL[1] + 96) * (960 / 1074), size: 192 * (960 / 1074) };
    const size = lerp(lerp(DISC.d, BIG.size, grow), target.size, land);
    const x = lerp(BIG.x, target.x, land);
    const y = lerp(BIG.y, target.y, land);
    const stroke = lerp(size / 2, size * 0.125, grow);
    const fade = 1 - ep(t, E.ringToCard + 1.15, E.ringToCard + 1.3);
    fx.save();
    fx.globalAlpha = fade;
    drawRing(fx, x, y, size, value, { stroke, track: mixColor(C.amber, C.track, grow), labelAlpha: ep(t, E.ring + 0.3, E.ring + 0.6), fill: land > 0.6 ? C.surface : undefined });
    fx.restore();
    regBox("ring", "ui", { x: x - size / 2, y: y - size / 2, w: size, h: size }, { group: "goal", vis: fade });
  }
}

/* ================================================================ Act 6 — recap */
const RECAP = [
  { src: "voice-3-heard", rect: VP, w: 920, wave: true },
  { src: "dash-4-kategori", rect: KAT, w: 920, kat: true },
  { src: "savings-3-after", rect: GOAL, w: 920, ring: true },
];
const RECAP_CY = 930;
function actRecap(t) {
  if (t < E.recapOut + 0.15 || t > E.cta + 0.05) return;
  const enter = ep(t, E.recapOut + 0.2, E.recap[0] - 0.1, ease.outCubic);
  const i = t < E.recap[1] ? 0 : t < E.recap[2] ? 1 : 2;
  const swap = i > 0 ? ep(t, E.recap[i], E.recap[i] + 0.62, ease.inOutCubic) : 1;
  const A = RECAP[Math.max(0, i - 1)];
  const Bi = RECAP[i];
  const ga = hero(A.rect, A.w, RECAP_CY);
  const gb = hero(Bi.rect, Bi.w, RECAP_CY);
  let geo = i > 0 ? mixGeom(ga, gb, swap) : gb;
  geo = { ...geo, y: geo.y + 1100 * (1 - enter) };
  const fold = ep(t, E.toCta + 0.05, E.cta - 0.05, ease.inOutCubic);
  const contentOut = ep(t, E.toCta, E.toCta + 0.18);
  const drawFor = (it, t0, which) => (ctx, api) => {
    if (it.wave) {
      const m = api.local(MIC, which);
      drawWave(ctx, m.x + m.w / 2, m.y + m.h / 2, t, 0.9 * ep(t, t0, t0 + 0.4), pulse);
    }
    if (it.kat) katBars(ctx, api, t0 + 0.2, t, which);
    if (it.ring) {
      const r = api.local(RING, which);
      drawRing(ctx, r.x + r.w / 2, r.y + r.h / 2, r.w, 0.45 * ep(t, t0 + 0.2, t0 + 1.0, ease.outCubic), { fill: C.surface });
    }
  };
  if (fold <= 0) {
    const o = i > 0 && swap < 1
      ? { src: A.src, rect: A.rect, src2: Bi.src, rect2: Bi.rect, slide: swap, anchor: 0.5, draw: (ctx, api) => { drawFor(A, E.recap[i - 1], "a")(ctx, api); drawFor(Bi, E.recap[i], "b")(ctx, api); } }
      : { src: Bi.src, rect: Bi.rect, draw: drawFor(Bi, E.recap[i], "a") };
    card(L.mid, "recap", { ...geo, ...o, opacity: 1 - contentOut + 0.0001, radius: 34, group: "recap", bleed: enter < 1, bg: Bi.wave && swap > 0.5 ? "#f6e8cb" : C.surface });
  }
  if (contentOut > 0) {
    const d = 140;
    const g = { x: lerp(geo.x, CTA_C.x, fold), y: lerp(geo.y, CTA_C.y, fold), w: lerp(geo.w, d, fold), h: lerp(geo.h, d, fold) };
    blob(L.mid, "recap-disc", { x: g.x - g.w / 2, y: g.y - g.h / 2, w: g.w, h: g.h, r: lerp(34, d / 2, fold), color: mixColor(C.surface, C.amber, ep(t, E.toCta + 0.12, E.cta - 0.2)), group: "recap", role: "ui" });
  }
}

/* ================================================================ Act 7 — brand & call to action */
function actCTA(t, M) {
  if (t < E.cta) return;
  const lock = ep(t, E.cta + 0.3, E.cta + 0.9, ease.outCubic);
  const lk = el("lockup", L.top, () => {
    const d = h("div", "lockup");
    d.innerHTML = `<img alt="" width="156" height="128"><div class="wordmark wordmark--night" style="font-size:112px"><span class="si">SI</span> <span class="maung">MAUNG</span></div>`;
    d.firstChild.src = IMG.logo.src;
    return d;
  });
  place(lk, { x: 540, y: 372 + (1 - lock) * 30, w: 900, hgt: 140, opacity: lock, scale: lerp(0.94, 1, lock) });
  tag(lk, "brand", { vis: lock });
  const line = ep(t, E.cta + 0.75, E.cta + 1.25, ease.outCubic);
  text(L.top, "cta-line", "Scan QR untuk mencoba", "cta-line", { x: 540, y: 520 + (1 - line) * 24, w: 900, opacity: line });
  // the QR: arrives once, then never moves (scan-safe: integer pixels, no effects over it)
  const q = ep(t, E.qrIn, E.qrIn + 0.45, ease.outCubic);
  const qr = el("qr", L.top, () => {
    const d = h("div", "qr-card");
    d.innerHTML = `<img alt="" width="481" height="481" style="left:30px;top:30px">`;
    d.firstChild.src = IMG.qr.src;
    return d;
  });
  place(qr, { x: 540.5, y: 880.5, w: 541, hgt: 541, opacity: q, scale: q >= 1 ? 1 : lerp(0.94, 1, q) });
  tag(qr, "qr", { vis: q });
  const u = ep(t, E.qrIn + 0.5, E.qrIn + 1.0, ease.outCubic);
  text(L.top, "cta-url", "si-maung.vercel.app", "url", { x: 540, y: 1196 + (1 - u) * 24, w: 900, opacity: u });
  // MAUNG waves from below the call to action (never over the QR or the URL)
  const rise = ep(t, E.qrStatic + 0.2, E.qrStatic + 0.95, ease.outCubic);
  if (rise > 0) {
    const m = { visible: true, opacity: 1, x: 540, feetY: lerp(2700, 2010, rise), height: 640, yaw: 0, pose: t >= E.finalHit - 0.1 ? { cheer: 1 } : { wave: 1 }, expression: "happy", night: 1, lookX: 540, lookY: 900 };
    Object.assign(M, m);
    maungBox(m);
  }
}

/* ================================================================ headlines */
function headlines(t) {
  HEADLINES.forEach((hl, i) => {
    const prev = HEADLINES[i - 1];
    const t0 = prev && Math.abs(prev.t1 - hl.t0) < 0.01 ? hl.t0 + 0.28 : hl.t0;
    if (t < t0 - 0.05 || t > hl.t1 + 0.6) return;
    headline(L.top, hl.id, hl.lines, t, { t0, t1: hl.t1, size: 88 });
  });
}

/* ================================================================ camera: a slow push while the viewer reads */
const HOLDS = [
  [E.liftSummary + 0.7, E.summaryReturn],
  [E.liftMic + 0.7, E.review],
  [E.review + 0.7, E.saved - 0.2],
  [E.rowIncome + 0.8, E.toArus],
  [E.arus + 0.4, E.kategori],
  [E.kategori + 0.7, E.chart],
  [E.chart + 0.62, E.insight],
  [E.insight + 0.75, E.collapse],
  [E.ringToCard + 1.2, E.tapDeposit + 0.25],
  [E.tapDeposit + 0.9, E.tapSetor + 0.25],
  [E.tapSetor + 0.85, E.allGoals],
  [E.allGoals + 0.65, E.recapOut - 0.45],
  [E.recap[0] - 0.1, E.recap[1]],
  [E.recap[1] + 0.62, E.recap[2]],
  [E.recap[2] + 0.62, E.toCta],
];
const PUSH = 0.022;
export function cameraScale(t) {
  for (const [a, b] of HOLDS) {
    if (t >= a && t <= b + 0.45) return 1 + PUSH * ease.inOutSine(prog(t, a, b)) * (1 - ep(t, b, b + 0.45));
  }
  return 1;
}
let camLayers = null;
function camera(t, fx) {
  camLayers ??= [L.back, L.mid, L.front, fx.canvas];
  const s = cameraScale(t);
  const tf = s === 1 ? "none" : `scale(${s.toFixed(5)})`;
  for (const n of camLayers) {
    if (n.__tf !== tf) {
      n.style.transformOrigin = "540px 900px";
      n.style.transform = tf;
      n.__tf = tf;
    }
  }
}

/* ================================================================ frame */
export function renderReel(t, { bg, fx }) {
  background(bg, t);
  camera(t, fx);
  const M = { visible: false };
  actHook(t, M);
  actReveal(t);
  actVoice(t);
  actBalance(t);
  actRows(t);
  actDash(t);
  actSavings(t, fx);
  actRecap(t);
  actCTA(t, M);
  headlines(t);
  return M;
}

export { background };
