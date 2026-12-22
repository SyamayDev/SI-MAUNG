/**
 * SI-MAUNG Product Reel v3 — the film. A 3D product film on a night stage:
 * real UI on a real-looking phone, panels lifted into space, data turned
 * into 3D objects, MAUNG as the character, kinetic type on the beat.
 * No narration: picture, type, music and a few effects carry everything.
 *
 * Structure: frame(t) poses the 3D scene for time t (also called for motion-
 * blur sub-frames, with dom=false) and, on the main pass, drives the DOM
 * type and registers layout boxes for QA.
 */
import { B, EVENTS as E, HEADLINES } from "../timeline.js";
import { C, IMG, clamp, ease, el, ep, h, headline, lerp, place, prog, regBox, set, tag, text, win } from "./core.js";
import { canvasTexture, glowTexture, ringTexture, makeBars, makeCard, makeCoins, makeDonut, makePhone, makeRing, makeSprite, SHOT, Vector3 } from "./engine3d.js";
import { DATA, rp } from "./data.js";

/* ================================================================ real-UI geometry (screenshot px, 1170×2532) */
const R = {
  navMic: [489, 2319, 192, 192],
  record: [48, 1920, 1074, 162],
  head: [30, 1150, 1110, 165],
  sum: [30, 1255, 1110, 640],
  balance: [48, 1355, 1074, 118],
  masuk: [48, 1602, 525, 272],
  nav: [0, 2300, 1170, 232],
  vp: [60, 568, 1050, 714],
  mic: [435, 618, 300, 300],
  transcript: [204, 1051, 761, 187],
  rev: [40, 420, 1090, 960],
  heard: [60, 485, 1050, 336],
  type: [591, 883, 504, 120],
  amount: [60, 1157, 1050, 161],
  desc: [60, 1458, 1050, 150],
  category: [60, 1747, 1050, 150],
  save: [597, 2340, 513, 132],
  saved: [0, 1463, 1170, 1068],
  selesai: [599, 2357, 512, 135],
  rows: [[99, 494, 972, 287], [99, 989, 972, 287], [99, 1484, 972, 287], [99, 1979, 972, 287]],
  riwayatTab: [300, 2370, 120, 140],
  arus: [48, 1519, 1074, 545],
  barIn: [99, 1656, 972, 42],
  barOut: [99, 1818, 972, 42],
  selisih: [99, 1935, 972, 72],
  kat: [48, 1495, 1074, 770],
  chart: [48, 600, 1074, 1180],
  insight: [48, 1490, 1074, 600],
  insightText: [70, 1505, 1030, 420],
  goal: [48, 854, 1074, 631],
  goal2: [48, 1534, 1074, 631],
  ring: [99, 905, 192, 192],
  setorTarik: [99, 1300, 442, 134],
  goalAmount: [339, 1002, 732, 77],
  deposit: [0, 1292, 1170, 1100],
  depAmount: [60, 1811, 1050, 161],
  depSubmit: [597, 2340, 513, 132],
};

/* ================================================================ helpers */
const D2R = Math.PI / 180;
/** orbit camera: target, distance, azimuth/elevation (deg), fov, roll (deg) */
function orbit({ target = [0, 0, 0], dist = 9.4, az = 0, el: elev = 0, fov = 30, roll = 0 }) {
  const a = az * D2R;
  const e = elev * D2R;
  return { pos: [target[0] + dist * Math.sin(a) * Math.cos(e), target[1] + dist * Math.sin(e), target[2] + dist * Math.cos(a) * Math.cos(e)], target, fov, roll: roll * D2R };
}
const lerpArr = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
/** keyframes: [[t, {props}, ease?], …] → interpolated props (numbers or number arrays) */
function kf(t, keys) {
  if (t <= keys[0][0]) return { ...keys[0][1] };
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1, e = ease.inOutCubic] = keys[i];
    if (t <= t1) {
      const [t0, v0] = keys[i - 1];
      const k = e(prog(t, t0, t1));
      const out = {};
      for (const key of Object.keys(v1)) {
        const a = v0[key] ?? v1[key];
        out[key] = Array.isArray(v1[key]) ? lerpArr(a, v1[key], k) : lerp(a, v1[key], k);
      }
      return { ...v0, ...out };
    }
  }
  return { ...keys[keys.length - 1][1] };
}
/** deterministic pseudo-random in [0,1) */
const hash = (i, s = 1) => {
  const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const PX = 381; // px per world unit at z = 0 with the default camera (dist 9.4, fov 30)

/* ================================================================ the cast (built once) */
let S; // stage
let L; // DOM layers
let phone;
let cards = {};
let coins;
let bars;
let donut;
let ring;
let pool = [];
let logoGlow;
let expense = [];
let waves = [];
const EXPENSES = [
  ["Bayar kos", 1200000, "#3B6FD8"],
  ["Belanja bulanan", 650000, "#B4488F"],
  ["Cicilan", 500000, "#6450C8"],
  ["Makan", 420000, "#E8930C"],
  ["Langganan", 185000, "#D9622B"],
  ["Ojek", 160000, "#0A7559"],
  ["Kopi", 125000, "#874F00"],
  ["Pulsa", 100000, "#444D72"],
];
function expenseTexture(label, amount, color) {
  const c = document.createElement("canvas");
  c.width = 720;
  c.height = 190;
  const g = c.getContext("2d");
  g.fillStyle = "#fffdf8";
  g.beginPath();
  g.roundRect(4, 4, 712, 182, 44);
  g.fill();
  g.fillStyle = color;
  g.beginPath();
  g.arc(98, 95, 48, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#fff";
  g.font = '800 46px "Manrope Variable"';
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(label[0], 98, 98);
  g.textAlign = "left";
  g.fillStyle = "#0e1533";
  g.font = '800 48px "Manrope Variable"';
  g.fillText(label, 172, 98);
  g.textAlign = "right";
  g.fillStyle = "#be343a";
  g.fillText(`−${rp(amount)}`, 680, 98);
  return c;
}
function waveRingMesh() {
  return makeSprite(ringTexture(), { additive: true });
}

export function initFilm(stage, layers) {
  S = stage;
  L = layers;
  const sc = S.scene;
  phone = makePhone(S.env);
  sc.add(phone.group);
  for (const name of ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"]) {
    cards[name] = makeCard();
    sc.add(cards[name].group);
  }
  coins = makeCoins(90, S.env);
  sc.add(coins.mesh);
  bars = makeBars(30, S.env);
  sc.add(bars.mesh);
  donut = makeDonut(DATA.categories.slice(0, 6).map((c) => ({ value: c.amount, color: c.color })), S.env);
  sc.add(donut.group);
  ring = makeRing(S.env);
  sc.add(ring.group);
  logoGlow = makeSprite(glowTexture(), { additive: true });
  sc.add(logoGlow);
  for (const [label, amount, color] of EXPENSES) {
    const m = makeSprite(canvasTexture(expenseTexture(label, amount, color)));
    sc.add(m);
    expense.push(m);
  }
  for (let i = 0; i < 5; i++) {
    const m = waveRingMesh();
    sc.add(m);
    waves.push(m);
  }
  pool = [phone.group, ...Object.values(cards).map((c) => c.group), coins.mesh, bars.mesh, donut.group, ring.group, logoGlow, ...expense, ...waves];
}

/* ================================================================ background (2D canvas, night stage) */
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
export function background(ctx, t, { rays = 0, warm = 1 } = {}) {
  const g = ctx.createRadialGradient(540, 860, 0, 540, 960, 1300);
  g.addColorStop(0, "#1c2866");
  g.addColorStop(0.5, "#121a47");
  g.addColorStop(1, "#070b22");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1080, 1920);
  // drifting warm and cool lights
  const blobs = [
    [540 + 260 * Math.sin(t * 0.31), 760 + 220 * Math.sin(t * 0.23 + 1), 620, `rgba(242,165,22,${(0.15 * warm).toFixed(3)})`],
    [540 + 300 * Math.sin(t * 0.21 + 2), 1300 + 200 * Math.cos(t * 0.27), 700, "rgba(110,120,255,0.12)"],
    [540 + 200 * Math.cos(t * 0.17 + 4), 420 + 120 * Math.sin(t * 0.33), 520, `rgba(255,120,60,${(0.07 * warm).toFixed(3)})`],
  ];
  for (const [x, y, r, col] of blobs) {
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, col);
    rg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, 1080, 1920);
  }
  if (rays > 0.001) {
    ctx.save();
    ctx.translate(540, 560);
    ctx.rotate(t * 0.15);
    for (let i = 0; i < 14; i++) {
      ctx.rotate((Math.PI * 2) / 14);
      const lg = ctx.createLinearGradient(0, 0, 0, -1400);
      lg.addColorStop(0, `rgba(255,200,100,${(0.12 * rays).toFixed(3)})`);
      lg.addColorStop(1, "rgba(255,200,100,0)");
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.moveTo(-18, 0);
      ctx.lineTo(18, 0);
      ctx.lineTo(120, -1400);
      ctx.lineTo(-120, -1400);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
  const v = ctx.createRadialGradient(540, 960, 600, 540, 960, 1250);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(0,0,8,0.45)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, 1080, 1920);
  ctx.save();
  ctx.globalAlpha = 0.035;
  ctx.fillStyle = grainPattern(ctx);
  ctx.fillRect(0, 0, 1080, 1920);
  ctx.restore();
}

/* ================================================================ per-frame state */
let M; // MAUNG params for this frame
let dom; // main pass?
let boxes; // objects to register for layout QA
const show = (o) => {
  o.visible = true;
  return o;
};
const reg = (obj, id, role, group, vis = 1, bleed = false) => {
  if (dom) boxes.push({ obj, id, role, group, vis, bleed });
};
function setCard(c, o, transform) {
  c.set(o);
  show(c.group);
  const g = c.group;
  g.position.set(...(transform.pos ?? [0, 0, 0]));
  g.rotation.set(...(transform.rot ?? [0, 0, 0]));
  g.scale.setScalar(transform.scale ?? 1);
  return c;
}
function placePhone(p) {
  const g = phone.group;
  show(g);
  g.position.set(...(p.pos ?? [0, 0, 0]));
  g.rotation.set(...(p.rot ?? [0, 0, 0]));
  g.scale.setScalar(p.scale ?? 1);
  g.updateMatrixWorld(true);
}
/** world position of a screenshot point on the phone screen (after placePhone) */
function onPhone(sx, sy, z = 0.06) {
  return phone.local(sx, sy, z).applyMatrix4(phone.group.matrixWorld);
}
/** a card lifted off the phone screen: same pixels, now its own 3D panel */
function liftFromPhone(c, src, rect, k, to, extra = {}) {
  // start: exactly on the screen; end: transform `to`
  const w0 = (rect[2] / SHOT.w) * 1.0;
  const cx = rect[0] + rect[2] / 2;
  const cy = rect[1] + rect[3] / 2;
  const p0 = phone.local(cx, cy, 0.056);
  const q = phone.group;
  const start = p0.clone().applyMatrix4(q.matrixWorld);
  const pos = lerpArr([start.x, start.y, start.z], to.pos, k);
  const rot = lerpArr([q.rotation.x, q.rotation.y, q.rotation.z], to.rot ?? [0, 0, 0], k);
  const w = lerp(w0 * q.scale.x, to.w, k);
  return setCard(c, { src, rect, w, radius: lerp(0.02, 0.07, k), shadow: k, ...extra }, { pos, rot });
}
function counterEl(id, value, { y, size = 112, color = "#f2a516", sign = "", opacity = 1, scale = 1 }) {
  const node = el(id, L.top, () => h("div", "counter"));
  node.textContent = `${sign}${rp(value)}`;
  node.__w = node.offsetWidth || node.__w;
  place(node, { x: 540, y, w: 1000, hgt: size * 1.1, opacity, scale });
  set(node, { fontSize: `${size}px`, color });
  tag(node, "text", { vis: opacity });
  return node;
}

/* ================================================================ ACT 1 — the problem, then the brand (0–8 s) */
const salaryStart = 3500000;
const drained = (() => {
  const out = [salaryStart];
  let v = salaryStart;
  for (const [, amount] of EXPENSES) out.push((v -= amount));
  return out;
})();
function act1(t) {
  if (t > E.phoneIn + 0.1) return;
  // ---------------- camera
  let cam;
  if (t < E.drop) cam = kf(t, [[0, { dist: 10.2, az: -6, el: 2, roll: 0 }], [2, { dist: 9.2, az: 3, el: 1, roll: 0 }, ease.inOutSine], [3.5, { dist: 8.8, az: 6, el: 0, roll: -2 }], [4, { dist: 7.4, az: 0, el: 0, roll: -8 }, ease.inCubic]]);
  else cam = kf(t, [[E.drop, { dist: 9.6, az: 0, el: 1, roll: 0 }], [E.dive, { dist: 9.2, az: 4, el: 2, roll: 0 }, ease.inOutSine], [E.phoneIn, { dist: 8.6, az: 0, el: 0, roll: 0 }, ease.inCubic]]);
  S.setCamera(orbit({ target: [0, 0, 0], ...cam }));
  // ---------------- 3D: the salary coin, the rain, the drain, the vortex
  const list = [];
  if (t < E.drop) {
    const enter = ease.outExpo(prog(t, 0, 0.45));
    const hits = E.drainHits.filter((x) => t >= x).length;
    const shrink = 1 - hits * 0.06;
    const suck = ease.inCubic(prog(t, B(1, 3), E.drop));
    const kick = E.drainHits.reduce((s, x) => s + Math.exp(-(((t - x) / 0.09) ** 2)) * (t >= x ? 1 : 0), 0);
    list.push({ p: [0, lerp(0.15, 0.05, enter), lerp(-14, 0, enter) + suck * 3], r: [0.15 * Math.sin(t * 2), lerp(Math.PI * 8, 0, ease.outCubic(prog(t, 0, 0.9))) + kick * 0.6 + suck * 9, 0], s: 3.2 * shrink * (1 - suck) * (1 + 0.04 * kick) });
    // falling salary coins (bar 0)
    for (let i = 0; i < 36; i++) {
      const st = 0.08 + hash(i) * 1.5;
      const k = (t - st) / 1.35;
      if (k < 0 || k > 1) continue;
      const x = (hash(i, 2) - 0.5) * 2.8;
      const z = -2.5 + hash(i, 3) * 3;
      list.push({ p: [x * (1 - suck), lerp(3.1, -3.3, ease.inQuad(k)), z], r: [t * (3 + hash(i, 4) * 4), t * 5 * hash(i, 5), 0.3], s: 0.75 + hash(i, 6) * 0.5 });
    }
    // every expense knocks coins off the pile
    E.drainHits.forEach((x, j) => {
      for (let i = 0; i < 4; i++) {
        const k = (t - x) / 0.7;
        if (k < 0 || k > 1) continue;
        const ang = hash(j * 9 + i, 7) * Math.PI * 2;
        const sp = 1.4 + hash(j * 9 + i, 8) * 1.6;
        list.push({ p: [Math.cos(ang) * sp * k * 1.6, 0.05 + Math.sin(ang) * sp * k - 1.6 * k * k, k * 2], r: [t * 9, t * 7, 0], s: 0.7 * (1 - k * 0.5) });
      }
    });
    // expense cards rush in from deep space and swerve out of frame
    expense.forEach((m, i) => {
      const x0 = E.drainHits[i];
      const k = (t - x0 + 0.18) / 0.62;
      if (k < 0 || k > 1) return;
      show(m);
      const side = i % 2 ? 1 : -1;
      const kk = ease.inCubic(k);
      m.position.set(lerp(side * 0.35, side * 3.2, kk), lerp(0.25 + (hash(i, 9) - 0.5) * 0.3, 0.15 + (hash(i, 10) - 0.5) * 0.5, kk), lerp(-16, 2.5, ease.outCubic(k)));
      m.rotation.set(0, -side * 0.5 * kk, side * 0.18 * kk);
      m.scale.set(1.5, 1.5 * (190 / 720), 1);
      reg(m, `exp${i}`, "deco", "hook", 1, true);
    });
  }
  // the coin MAUNG tosses into the camera (transition into the product)
  if (t >= E.dive && t <= E.phoneIn + 0.1) {
    const k = prog(t, E.dive, E.phoneIn);
    list.push({ p: [lerp(0.55, 0, ease.inCubic(k)), lerp(-0.25, 0.02, k) + Math.sin(k * Math.PI) * 0.6, lerp(0.4, 8.2, ease.inCubic(k))], r: [lerp(0, Math.PI * 6, k), 0.3, 0], s: lerp(0.6, 1.4, k) });
  }
  if (list.length) {
    show(coins.mesh);
    coins.set(list);
    reg(coins.mesh, "coins", "deco", "hook", 1, true);
  }
  // logo glow behind the lockup
  if (t >= E.drop && t < E.phoneIn) {
    show(logoGlow);
    const pulse = 1 + 0.25 * Math.exp(-(((t - E.drop) / 0.25) ** 2));
    logoGlow.position.set(0, 1.0, -1.2);
    logoGlow.scale.setScalar(3.6 * pulse);
    logoGlow.material.opacity = 0.55 * win(t, E.drop, E.dive + 0.2, 0.15, 0.4);
  }
  // MAUNG: jumps up from below, waves, cups his ear, cheers, tosses the coin
  if (t >= E.maungIn - 0.4 && t < E.phoneIn) {
    const up = ease.outBack(prog(t, E.maungIn - 0.4, E.maungIn + 0.1), 1.1);
    const out = ease.inCubic(prog(t, E.dive + 0.15, E.phoneIn - 0.05));
    const pose = t < E.motto[0] ? { wave: 1 } : t < E.motto[2] ? { point: 0, wave: 0, listen: 0, coin: t > E.motto[1] ? 1 : 0 } : { cheer: 1 };
    Object.assign(M, { visible: true, pos: [0, lerp(-6.5, -2.02, up) - out * 4, 0], height: 2.05, yaw: 0, pose, expression: "happy", look: [0, 0.4, 9], hop: E.maungIn + 0.1 });
  }
  if (!dom) return;
  // ---------------- type
  if (t < E.question) headline(L.top, "salary", ["Gajian *masuk!*"], t, { t0: 0.02, t1: E.question - 0.18, size: 112, theme: "night", fx: "pop", cls: "hl-pop", dur: 0.5 });
  if (t >= E.question - 0.05 && t < E.drop + 0.1) headline(L.top, "question", ["Uang ke mana,", "*ya?*"], t, { times: [E.question, E.question + 0.12, E.question + 0.24, E.question + 0.5], t1: E.drop - 0.32, size: 112, theme: "night", fx: "pop", cls: "hl-pop", dur: 0.45 });
  if (t < E.drop) {
    const hits = E.drainHits.filter((x) => t >= x).length;
    const prev = drained[Math.max(0, hits - 1)];
    const cur = drained[hits];
    const lastHit = hits ? E.drainHits[hits - 1] : 0;
    const roll = hits ? ep(t, lastHit, lastHit + 0.22, ease.outCubic) : ep(t, 0.15, 1.0, ease.outCubic);
    const value = hits ? lerp(prev, cur, roll) : lerp(0, salaryStart, roll);
    const drainK = hits / EXPENSES.length;
    const col = `rgb(${Math.round(lerp(242, 255, drainK))},${Math.round(lerp(165, 107, drainK))},${Math.round(lerp(22, 94, drainK))})`;
    const fade = 1 - ep(t, B(1, 3), E.drop - 0.05);
    counterEl("counter", value, { y: 1300, size: 108, color: col, sign: hits ? "" : "+", opacity: ep(t, 0.1, 0.3) * fade, scale: 1 + 0.06 * Math.exp(-(((t - lastHit) / 0.1) ** 2)) });
  }
  // the brand
  if (t >= E.drop && t < E.phoneIn) {
    const k = prog(t, E.drop + 0.02, E.drop + 0.35);
    const s = k <= 0 ? 1.1 : 1 + 0.1 * (1 - ease.outCubic(k));
    const out = ep(t, E.dive, E.dive + 0.3, ease.inCubic);
    const lk = el("lockup", L.top, () => {
      const d = h("div", "lockup lockup--hero");
      d.innerHTML = `<img alt="" width="150" height="124"><div class="wordmark wordmark--night"><span class="si">SI</span> <span class="maung">MAUNG</span><i class="sheen"></i></div>`;
      d.firstChild.src = IMG.logo.src;
      return d;
    });
    place(lk, { x: 540, y: 470 - out * 60, w: 860, hgt: 170, opacity: Math.min(1, k * 4) * (1 - out), scale: s, filter: k < 0.3 ? `blur(${((0.3 - k) * 20).toFixed(1)}px)` : "none" });
    set(lk.querySelector(".sheen"), { transform: `translateX(${lerp(-120, 220, ep(t, E.drop + 0.25, E.drop + 1.1)).toFixed(1)}%)` });
    tag(lk, "brand", { vis: Math.min(1, k * 4) * (1 - out) });
    headline(L.top, "motto", ["Catat. Pantau. *Kelola.*"], t, { times: E.motto.map((m) => m - 0.06), t1: E.dive, y: 600, size: 66, cls: "motto motto--night hl-pop", fx: "pop", dur: 0.4 });
  }
}

/* ================================================================ ACT 2 — the product (8–18 s) */
const PH = { pos: [0, -0.16, 0] };
function act2(t) {
  if (t < E.phoneIn - 0.001 || t >= E.sheet) return;
  // ---------------- camera
  const btn = (() => {
    placePhone({ pos: PH.pos, rot: [0.05, -0.22, 0] });
    return onPhone(585, 2415);
  })();
  let cam;
  if (t < E.phoneIn + 0.95) {
    const k = ease.outExpo(prog(t, E.phoneIn, E.phoneIn + 0.95));
    const near = { target: [btn.x, btn.y, btn.z], dist: 0.35, az: -12, el: 2 };
    const far = { target: [0, -0.1, 0], dist: 9.0, az: -14, el: 5 };
    cam = { target: lerpArr(near.target, far.target, k), dist: lerp(near.dist, far.dist, k), az: lerp(near.az, far.az, k), el: lerp(near.el, far.el, k), fov: 30 };
  } else if (t < E.collapse) {
    const c = kf(t, [[E.phoneIn + 0.95, { az: -14, el: 5, dist: 9.0, ty: -0.1, tx: 0 }], [E.explode, { az: -10, el: 5, dist: 9.0, ty: -0.1, tx: 0 }, ease.inOutSine], [E.explode + 1.6, { az: 24, el: 10, dist: 8.4, ty: 0.05, tx: 0 }], [E.collapse - 0.05, { az: 18, el: 6, dist: 6.4, ty: 0.25, tx: 0.05 }, ease.inOutSine]]);
    cam = { target: [c.tx, c.ty, 0], dist: c.dist, az: c.az, el: c.el };
  } else {
    const c = kf(t, [[E.collapse, { az: 18, el: 6, dist: 6.4, ty: 0.25, tx: 0.05 }], [E.collapse + 0.6, { az: 2, el: 2, dist: 8.8, ty: -0.05, tx: 0.22 }], [E.tapRecord, { az: -2, el: 3, dist: 8.4, ty: -0.05, tx: 0.0 }, ease.inOutSine], [E.sheet, { az: 0, el: 0, dist: 0.9, ty: -0.25, tx: -0.3 }, ease.inCubic]]);
    cam = { target: [c.tx, c.ty, 0], dist: c.dist, az: c.az, el: c.el };
  }
  S.setCamera(orbit(cam));
  // ---------------- the phone
  const rotK = ease.outCubic(prog(t, E.phoneIn, E.phoneIn + 1.3));
  const side = t >= E.collapse ? ep(t, E.collapse, E.collapse + 0.6) : 0;
  const rot = [lerp(0.18, 0.05, rotK), lerp(-0.9, -0.22, rotK) + side * 0.22, 0];
  const pos = [lerp(0, -0.32, side), PH.pos[1], 0];
  placePhone({ pos, rot });
  // lifted layers (exploded view) and their slots
  const up = ep(t, E.explode, E.explode + 0.55, ease.outCubic) * (1 - ep(t, E.collapse, E.collapse + 0.35, ease.inCubic));
  const holes = up > 0.001 ? [{ rect: R.head, k: up }, { rect: R.sum, k: up }, { rect: R.record, k: up }, { rect: R.nav, k: up }] : [];
  const wipe = t >= E.tapRecord + 0.1 ? ep(t, E.tapRecord + 0.1, E.sheet - 0.1, ease.outCubic) : undefined;
  phone.set({ a: "dash-1-pre-voice", b: "voice-1-idle", wipe, holes, sweep: lerp(-0.4, 1.6, ep(t, E.phoneIn + 0.5, E.phoneIn + 1.5)) });
  reg(phone.group, "phone", "ui", "phone", 1, t < E.phoneIn + 0.35 || t > E.tapRecord + 0.3);
  if (up > 0.001) {
    const layers = [
      [cards.a, R.head, 0.22],
      [cards.b, R.sum, 0.62],
      [cards.c, R.record, 0.38],
      [cards.d, R.nav, 0.16],
    ];
    layers.forEach(([c, rect, dz], i) => {
      const cx = rect[0] + rect[2] / 2;
      const cy = rect[1] + rect[3] / 2;
      const p0 = onPhone(cx, cy, 0.056 + dz * up);
      const w = (rect[2] / SHOT.w) * 1.0 * (1 + 0.06 * up * (i === 1 ? 1 : 0));
      setCard(c, { src: "dash-1-pre-voice", rect, w, radius: 0.03, shadow: up * 0.8, bg: "#f6e3bd" }, { pos: [p0.x, p0.y, p0.z], rot: [rot[0], rot[1], 0] });
      reg(c.group, `layer${i}`, "ui", "phone", 1, true);
    });
  }
  // tap
  if (t >= E.tapRecord - 0.02 && t < E.tapRecord + 0.5) {
    const p = onPhone(585, 2001, 0.07);
    const c = cards.e;
    setCard(c, { src: "dash-1-pre-voice", rect: R.record, w: (R.record[2] / SHOT.w) * 1.0, radius: 0.04, shadow: 0, opacity: 0.001 }, { pos: [p.x, p.y, p.z], rot });
    c.tap(R.record, prog(t, E.tapRecord, E.tapRecord + 0.45));
  }
  // MAUNG arrives beside the phone, waves, then cups his ear
  if (t >= E.collapse + 0.45) {
    const inK = ease.outBack(prog(t, E.collapse + 0.45, E.collapse + 1.0), 1.2);
    const out = ep(t, E.tapRecord + 0.3, E.sheet, ease.inCubic);
    Object.assign(M, { visible: true, pos: [lerp(2.6, 1.0, inK) + out * 1.6, -1.28, 0.2], height: 1.38, yaw: -0.35, pose: t < E.collapse + 1.4 ? { wave: 1 } : { listen: 1 }, expression: t < E.collapse + 1.4 ? "happy" : "listening", look: [-0.4, 0.2, 6], hop: E.collapse + 0.45 });
  }
  if (!dom) return;
}

/* ================================================================ ACT 3 — voice → transaction → balance → history (18–36 s) */
const SYL = [20.25, 20.45, 20.7, 20.95, 21.15, 21.45, 21.65, 22.05, 22.25, 22.5];
const speech = (t) => SYL.reduce((m, s, i) => Math.max(m, Math.exp(-(((t - s) / 0.08) ** 2)) * (0.75 + 0.25 * Math.abs(Math.sin(i * 2.7)))), 0);
// one card, one aspect (0.88) for every state so the flips are clean
const VP2 = [60, 548, 1050, 924];
const SAVED2 = [0, 1463, 1170, 1030];
const VC = { w: 2.1, y: 0.2 };
function act3(t) {
  if (t < E.sheet - 0.001 || t >= E.arus) return;
  // ---------------- 18–30.6: the voice card → (flip) review → (flip) saved → into the phone
  if (t < E.balance + 0.62) {
    const settle = ease.outCubic(prog(t, E.sheet, E.sheet + 0.45));
    const cam = kf(t, [[E.sheet, { dist: 9.4, az: 0, el: 0, ty: 0.2 }], [E.tokens, { dist: 9.0, az: 4, el: 2, ty: 0.22 }, ease.inOutSine], [E.review + 0.3, { dist: 9.5, az: -3, el: 3, ty: 0.15 }], [E.flip, { dist: 9.2, az: 3, el: 2, ty: 0.15 }, ease.inOutSine], [E.balance + 0.6, { dist: 9.4, az: 0, el: 2, ty: 0.0 }, ease.inOutSine]]);
    S.setCamera(orbit({ target: [0, cam.ty, 0], dist: cam.dist, az: cam.az, el: cam.el }));
    const f1 = ep(t, E.review - 0.28, E.review + 0.3, ease.inOutCubic);
    const f2 = ep(t, E.flip - 0.05, E.flip + 0.55, ease.inOutCubic);
    const state = t < E.tapMic + 0.6 ? "voice-1-idle" : t < E.heardB - 0.1 ? "voice-2-listening" : "voice-3-heard";
    const pan = 1100 * ep(t, E.markCategory - 0.25, E.markCategory + 0.3);
    const review = { src: "voice-4-review", rect: R.rev, pan };
    const voice = { src: state, rect: VP2, bg: "#f6e8cb" };
    const saved = { src: "voice-5-saved", rect: SAVED2 };
    let angle = 0;
    let front;
    let back;
    if (f1 < 1) [angle, front, back] = [f1 * Math.PI, voice, review];
    else if (f2 <= 0) [angle, front] = [0, review];
    else if (f2 < 1) [angle, front, back] = [f2 * Math.PI, review, saved];
    else [angle, front] = [0, saved];
    const toPhone = ep(t, E.balance, E.balance + 0.6, ease.inOutCubic);
    // the phone rises underneath to receive the saved sheet
    if (toPhone > 0) {
      placePhone({ pos: [0, lerp(-2.8, -0.16, toPhone), 0], rot: [0.04, 0, 0] });
      phone.set({ a: "voice-5-saved" });
    }
    const pop = 1 + 0.08 * Math.sin(Math.PI * f1) + 0.08 * Math.sin(Math.PI * f2);
    const h0 = VC.w * 0.88;
    let pos = [0, VC.y + (1 - settle) * 0.1, 0];
    let scale = pop * lerp(1.7, 1, settle);
    if (toPhone > 0) {
      // land exactly on the sheet's place on the phone screen
      const slot = onPhone(SHOT.w / 2, SAVED2[1] + SAVED2[3] / 2, 0.058);
      pos = lerpArr(pos, [slot.x, slot.y, slot.z], toPhone);
      scale = lerp(1, 1.0 / VC.w, toPhone);
    }
    const c = setCard(cards.a, { ...front, w: VC.w, h: h0, back: back ? { ...back } : undefined, bg: front.bg ?? "#fffdf8", opacity: 1 - ep(t, E.balance + 0.5, E.balance + 0.6), shadow: 1 - toPhone }, { pos, rot: [0, angle, 0], scale });
    if (back) {
      // the back face shows its own crop at the same plane size
      const bu = c.group.children[2].material.uniforms;
      bu.uPan.value = (back.pan ?? 0) / SHOT.h;
    }
    reg(c.group, "voiceCard", "ui", toPhone > 0 ? "phone3" : "voice", 1, settle < 1);
    if (toPhone > 0) reg(phone.group, "phoneIn", "ui", "phone3", 1, true);
    if (front === voice) {
      c.tap(R.mic, prog(t, E.tapMic, E.tapMic + 0.45));
      c.tap(R.mic, prog(t, E.listenEnd, E.listenEnd + 0.45));
    }
    if (front === review && angle === 0) {
      const target = t < E.markAmount ? R.type : t < E.markCategory ? R.amount : t < E.tapSave - 0.35 ? R.category : R.save;
      c.focus(target, win(t, E.review + 0.3, E.tapSave + 0.3, 0.2, 0.2));
      c.tap(R.save, prog(t, E.tapSave, E.tapSave + 0.45));
    }
    // listening: soft rings radiate from the mic (silent — picture only)
    if (front === voice && t > E.tapMic && t < E.listenEnd + 0.3) {
      const r = c.local(R.mic);
      waves.forEach((m, i) => {
        const ph = ((t - E.tapMic) * 1.6 + i / waves.length) % 1;
        const amp = speech(t) * 0.8 + 0.2;
        show(m);
        m.position.copy(new Vector3(r.x, r.y, 0.01).applyMatrix4(c.group.matrixWorld));
        m.quaternion.copy(c.group.quaternion);
        m.scale.setScalar((0.35 + ph * 1.1) * scale);
        m.material.opacity = (1 - ph) * 0.55 * amp * win(t, E.tapMic, E.listenEnd + 0.3, 0.2, 0.25);
      });
    }
    // celebration: coins burst from the saved card
    if (t > E.flip + 0.25 && t < E.flip + 1.6) {
      const list = [];
      for (let i = 0; i < 26; i++) {
        const k = (t - E.flip - 0.25 - hash(i, 3) * 0.15) / 1.2;
        if (k < 0 || k > 1) continue;
        const a = hash(i, 1) * Math.PI * 2;
        const sp = 1.6 + hash(i, 2) * 1.4;
        list.push({ p: [Math.cos(a) * sp * k * 1.3, 0.3 + Math.sin(a) * sp * k * 1.1 - 2.2 * k * k, 0.6 + k], r: [t * 8 + i, t * 6, 0], s: 0.75 * (1 - k * 0.4) });
      }
      show(coins.mesh);
      coins.set(list);
    }
    // MAUNG listens at the side, hides for the review, cheers on the save
    const listenK = ease.outBack(prog(t, E.sheet + 0.6, E.sheet + 1.2), 1.1) * (1 - ep(t, E.tokens - 0.1, E.tokens + 0.3, ease.inCubic));
    const cheerK = ease.outBack(prog(t, E.flip + 0.1, E.flip + 0.6), 1.3) * (1 - ep(t, E.balance - 0.1, E.balance + 0.3, ease.inCubic));
    if (listenK > 0.01 || cheerK > 0.01) {
      const k = Math.max(listenK, cheerK);
      Object.assign(M, { visible: true, pos: [1.08, lerp(-3.8, -1.98, k), 0.3], height: 0.82, yaw: -0.4, pose: listenK > 0.01 ? { listen: 1 } : { cheer: 1 }, expression: listenK > 0.01 ? "listening" : "happy", look: [-0.3, 0.6, 6], hop: E.flip + 0.35 });
    }
  }
  // ---------------- 30.6–36: the sheet closes, the balance rolls out of the screen, history fans out
  if (t >= E.balance + 0.6) {
    const T0 = E.balance + 0.6; // 30.6
    const closeK = ep(t, T0, T0 + 0.35, ease.inOutCubic);
    const rollT = T0 + 0.45; // 31.05
    const rollK = ep(t, rollT, rollT + 0.55, ease.inOutCubic);
    const cam = kf(t, [[T0, { dist: 9.4, az: 0, el: 2, ty: 0.0 }], [rollT, { dist: 8.6, az: -8, el: 4, ty: 0.1 }], [E.history, { dist: 8.8, az: -4, el: 4, ty: -0.05 }, ease.inOutSine], [E.fan + 0.6, { dist: 9.0, az: 16, el: 6, ty: 0 }], [E.whip, { dist: 9.2, az: 20, el: 6, ty: 0 }, ease.inOutSine], [E.arus, { dist: 9.4, az: 95, el: 6, ty: 0 }, ease.inCubic]]);
    S.setCamera(orbit({ target: [0, cam.ty, 0], dist: cam.dist, az: cam.az, el: cam.el }));
    const out = ep(t, E.whip, E.arus, ease.inCubic);
    placePhone({ pos: [0, -0.16, 0], rot: [0.04, -0.1 + out * 0.8, 0] });
    const nav = ep(t, E.history - 0.2, E.history + 0.3, ease.inOutCubic);
    const roll = { rect: R.balance, a: "dash-1-pre-voice", b: "dash-1-after-voice", k: rollK };
    const lift = ep(t, rollT - 0.25, rollT + 0.1, ease.outCubic) * (1 - ep(t, E.history - 0.45, E.history - 0.15, ease.inCubic));
    if (nav <= 0) phone.set({ a: t < rollT - 0.25 ? "voice-5-saved" : "dash-1-pre-voice", b: "dash-1-pre-voice", wipe: t < rollT - 0.25 ? closeK : undefined, wipeTop: true, roll, holes: lift > 0.01 ? [{ rect: R.balance, k: lift }] : [] });
    else phone.set({ a: "dash-1-pre-voice", b: "history-6-rows", slideA: nav, slideB: -(1 - nav), mix: 1, roll: { ...roll, k: 1 } });
    reg(phone.group, "phone3", "ui", "phone3");
    // the balance lifts off the screen and rolls to the new total (big and readable)
    if (lift > 0.001) {
      const cx = R.balance[0] + R.balance[2] / 2;
      const cy = R.balance[1] + R.balance[3] / 2;
      const p = onPhone(cx, cy, 0.06 + lift * 0.9);
      const c = cards.b;
      setCard(c, { src: "dash-1-pre-voice", rect: R.balance, src2: "dash-1-after-voice", rect2: R.balance, slide: rollK, w: (R.balance[2] / SHOT.w) * (1 + lift * 0.72), radius: 0.03, shadow: lift, bg: "#f3d9a0" }, { pos: [p.x, p.y + lift * 0.15, p.z + lift * 0.4], rot: [0.04, phone.group.rotation.y * (1 - lift), 0] });
      c.focusRect({ x: 0, y: 0, w: c.size.w, h: c.size.h }, lift * win(t, rollT + 0.5, E.history - 0.2, 0.2, 0.2));
      reg(c.group, "balanceLayer", "ui", "phone3");
    }
    // history rows fan out of the phone
    if (t >= E.fan - 0.05) {
      const fan = ep(t, E.fan, E.fan + 0.8, ease.outCubic) * (1 - out);
      R.rows.forEach((rect, i) => {
        const c = [cards.c, cards.d, cards.e, cards.f][i];
        const k = clamp(fan * 1.3 - i * 0.1);
        const to = { pos: [0.06 + i * 0.05, 0.8 - i * 0.62, 0.9 + i * 0.12], rot: [0, -0.18, (i - 1.5) * -0.03], w: 2.0 };
        liftFromPhone(c, "history-6-rows", rect, ease.inOutCubic(k), to);
        reg(c.group, `row${i}`, "ui", "phone3", 1, out > 0);
      });
    }
  }
  if (!dom) return;
  // ---------------- the heard words lift off the transcript and fly into the form
  if (t >= E.tokens - 0.05 && t < E.review + 0.9) {
    const c = cards.a;
    const tr = S.toScreen(new Vector3(0, c.local(R.transcript).y, 0.02).applyMatrix4(c.group.matrixWorld));
    // landing spots: the real fields of the review form on the card (type ← "gajian", amount ← "tiga juta setengah")
    const fieldAt = (rect) => {
      if (t < E.review + 0.3) return null;
      const r = c.local(rect);
      return S.toScreen(new Vector3(r.x, r.y, 0.02).applyMatrix4(c.group.matrixWorld));
    };
    const words = [
      { id: "tok1", text: "gajian", dx: -190, end: fieldAt(R.type) ?? { x: 700, y: 790 } },
      { id: "tok2", text: "tiga juta setengah", dx: 120, end: fieldAt(R.amount) ?? { x: 540, y: 960 } },
    ];
    words.forEach((wd, i) => {
      const lift = ep(t, E.tokens + i * 0.08, E.tokens + 0.4 + i * 0.08, ease.outBack);
      const fly = ep(t, E.review + 0.12 + i * 0.16, E.review + 0.57 + i * 0.16, ease.inOutCubic);
      const start = { x: 540 + wd.dx, y: f1Pos(tr.y) };
      const x = lerp(start.x, wd.end.x, fly);
      const y = lerp(start.y - lift * 70, wd.end.y, fly);
      const node = el(wd.id, L.front, () => h("div", "token", wd.text));
      const morph = fly > 0.55 && i === 1;
      node.textContent = morph ? rp(lerp(0, 3500000, ep(t, E.review + 0.45, E.review + 0.75))) : wd.text;
      node.__w = node.offsetWidth;
      const op = Math.min(1, lift * 2) * (1 - ep(t, E.review + 0.65 + i * 0.1, E.review + 0.85 + i * 0.1));
      place(node, { x, y, w: node.__w, hgt: 74, opacity: op, scale: lerp(1, 1.12, lift) - fly * 0.12 });
      tag(node, "deco", { group: "voice", vis: op });
    });
  }
}
const f1Pos = (y) => y;

/* ================================================================ ACT 4 — dashboard: data becomes 3D (36–52 s) */
function act4(t) {
  if (t < E.arus - 0.001 || t > E.ring + 0.02) return;
  const toDark = ep(t, E.ring - 0.6, E.ring, ease.inCubic);
  // ---------------- 36–40: the Arus card; its two bars become solid 3D bars that grow from the left
  if (t < E.donut + 0.6) {
    const swing = ease.outCubic(prog(t, E.arus, E.arus + 0.7));
    const orbitK = ep(t, E.arus + 0.6, E.donut - 0.3, ease.inOutSine);
    S.setCamera(orbit({ target: [0, 0.3, 0], dist: lerp(11, 8.4, swing), az: lerp(-60, -24, swing) + orbitK * 40, el: lerp(6, 10, swing) - orbitK * 6 }));
    const push = ep(t, E.donut - 0.35, E.donut + 0.35, ease.inOutCubic);
    const out = push;
    const c = setCard(cards.a, { src: "dash-3-arus", rect: R.arus, w: 2.3 }, { pos: [-3.4 * push, 0.5, 0], rot: [0, 0, 0] });
    reg(c.group, "arus", "ui", "dash", 1, push > 0);
    const mk = (rect, fill, color, delay) => {
      const grow = ep(t, E.arus + 0.5 + delay, E.arus + 1.4 + delay, ease.outCubic);
      const full = c.local([rect[0], rect[1], rect[2] * fill, rect[3]]);
      const len = Math.max(0.0001, full.w * grow);
      const left = full.x - full.w / 2;
      const p = new Vector3(left + len / 2, full.y - full.h / 2, 0.012).applyMatrix4(c.group.matrixWorld);
      return { p: [p.x, p.y, p.z + 0.07], size: [len, full.h * 1.05, 0.14], color };
    };
    const list = [mk(R.barIn, 1, C.incomeFill, 0), mk(R.barOut, 387 / 972, C.expenseFill, 0.25)];
    show(bars.mesh);
    bars.set(out < 0.999 ? list : []);
    c.focus(R.selisih, win(t, E.arus + 2.2, E.donut - 0.3, 0.25, 0.2));
  }
  // ---------------- 40–44: category card + 3D donut from the real category shares (carousel push in/out)
  if (t >= E.donut - 0.35 && t < E.chart) {
    const push = ep(t, E.donut - 0.35, E.donut + 0.35, ease.inOutCubic);
    const out = ep(t, E.chart - 0.42, E.chart - 0.02, ease.inCubic);
    const x = 3.4 * (1 - push) - 3.4 * out;
    const cam = kf(t, [[E.donut - 0.35, { dist: 9.0, az: 8, el: 6 }], [E.donut + 0.5, { dist: 9.0, az: 0, el: 6 }], [E.chart, { dist: 8.8, az: -6, el: 8 }, ease.inOutSine]]);
    S.setCamera(orbit({ target: [0, 0.05, 0], ...cam }));
    const c = setCard(cards.b, { src: "dash-4-kategori", rect: R.kat, w: 2.15 }, { pos: [x, -0.66, 0.2], rot: [0, 0, 0] });
    reg(c.group, "kategori", "ui", "dash", 1, push < 1 || out > 0);
    show(donut.group);
    const grow = DATA.categories.slice(0, 6).map((cat, i) => 0.08 + cat.share * 0.9 * ep(t, E.donut + 0.25 + i * 0.12, E.donut + 0.85 + i * 0.12, ease.outBack));
    donut.set({ heights: grow, pop: 0.12 * ep(t, E.donut + 1.4, E.donut + 1.9, ease.outBack) });
    donut.group.position.set(x, 0.5, 0);
    donut.group.rotation.set(-0.95, 0, (t - E.donut) * 0.25);
    donut.group.scale.setScalar(0.48 * (1 - out * 0.85) + 0.0001);
    reg(donut.group, "donut", "ui", "dash", 1, push < 1 || out > 0);
  }
  // ---------------- 44–48: a city of 24 bars from the 12-month series, then they land in the real chart
  if (t >= E.chart && t < E.insight + 0.13) {
    const fly = prog(t, E.chart, E.chart + 2.4);
    const land = ep(t, E.chart + 2.4, E.chart + 3.2, ease.inOutCubic);
    const cam = land > 0 ? orbit({ target: [0, 0.1, 0], dist: lerp(7.2, 9.2, land), az: lerp(28, 0, land), el: lerp(16, 0, land) }) : orbit({ target: [lerp(-0.9, 0.5, ease.inOutSine(fly)), -0.2, 0], dist: lerp(4.2, 7.2, ease.inOutSine(fly)), az: lerp(-55, 28, ease.inOutSine(fly)), el: lerp(6, 16, fly) });
    S.setCamera(cam);
    const cardK = ep(t, E.chart + 2.6, E.chart + 3.2);
    const out = ep(t, E.insight - 0.2, E.insight + 0.12, ease.inCubic);
    const c = setCard(cards.c, { src: "analytics-chart-12", rect: R.chart, w: 2.05, opacity: cardK * (1 - out) + 0.0001, shadow: cardK }, { pos: [0, -0.04, 0], rot: [0, 0, 0], scale: 1 + out * 0.1 });
    if (cardK > 0.01) reg(c.group, "chart", "ui", "chart", cardK * (1 - out), out > 0);
    const list = [];
    const series = DATA.series12;
    const maxV = Math.max(...series.map((s) => Math.max(s.income, s.expense)));
    const rects = IMG.rects["analytics-chart-12"].bars;
    series.forEach((s, m) => {
      ["income", "expense"].forEach((kind, j) => {
        const grow = ep(t, E.chart + m * 0.06 + j * 0.03, E.chart + 0.45 + m * 0.06 + j * 0.03, ease.outBack);
        const hgt3 = (s[kind] / maxV) * 1.6 * grow;
        const x3 = -1.3 + m * 0.235 + j * 0.09;
        // landing spot: the same bar in the real chart card
        const rr = rects[j * 12 + m];
        const lr = c.local(rr);
        const base = new Vector3(lr.x, lr.y - lr.h / 2, 0.02).applyMatrix4(c.group.matrixWorld);
        const p = [lerp(x3, base.x, land), lerp(-1.0, base.y, land), lerp(0, base.z, land)];
        list.push({ p, size: [lerp(0.08, lr.w, land), lerp(hgt3, lr.h, land), lerp(0.08, 0.004, land)], color: kind === "income" ? C.incomeFill : C.expenseFill });
      });
    });
    show(bars.mesh);
    bars.set(cardK > 0.98 ? [] : list);
    if (cardK < 0.98) regBox("city", "deco", S.screenBox(bars.mesh) ? { x: 60, y: 520, w: 960, h: 900 } : { x: 0, y: 0, w: 0, h: 0 }, { group: "chart", vis: 1 - cardK });
  }
  // ---------------- 48–52: insight
  if (t >= E.insight + 0.12) {
    const k = ease.outCubic(prog(t, E.insight + 0.12, E.insight + 0.65));
    S.setCamera(orbit({ target: [0, 0.1, 0], dist: lerp(10, 9.0, k) + toDark * 2, az: lerp(-14, 6, ep(t, E.insight, E.ring)), el: 3 }));
    const c = setCard(cards.d, { src: "dash-4-wawasan", rect: R.insight, w: 2.2, opacity: (1 - toDark) * k + 0.0001 }, { pos: [0, 0.15, 0], rot: [0, lerp(0.6, 0, k), 0], scale: lerp(0.85, 1, k) });
    c.focus(R.insightText, win(t, E.insight + 0.9, E.ring - 0.5, 0.3, 0.3));
    reg(c.group, "insight", "ui", "insight", (1 - toDark) * k);
    if (t > E.insight + 0.6 && t < E.ring - 0.4) {
      const mk = ease.outBack(prog(t, E.insight + 0.6, E.insight + 1.1), 1.2) * (1 - ep(t, E.ring - 1.0, E.ring - 0.5, ease.inCubic));
      Object.assign(M, { visible: mk > 0.01, pos: [1.08, lerp(-3.6, -1.98, mk), 0.3], height: 0.82, yaw: -0.4, pose: { point: 0 }, expression: "thinking", look: [-0.3, 0.6, 6] });
    }
  }
}

/* ================================================================ ACT 5 — savings (52–68 s) */
const GW = 2.3;
const GOAL_H = GW * (631 / 1074);
const DEP_H = GW * (1100 / 1170);
function act5(t) {
  if (t < E.ring - 0.001 || t >= E.recap[0]) return;
  const land = ep(t, E.lift, E.lift + 0.6, ease.inOutCubic);
  const toDep = ep(t, E.deposit - 0.05, E.deposit + 0.55, ease.inOutCubic);
  const fromDep = ep(t, E.setor + 0.3, E.setor + 0.9, ease.inOutCubic);
  const popOut = ep(t, E.after + 0.02, E.after + 0.45, ease.outBack) * (1 - ep(t, E.after + 1.25, E.after + 1.7, ease.inOutCubic));
  const goals = ep(t, E.goals, E.goals + 0.6, ease.inOutCubic);
  const goalOut = ep(t, E.goals - 0.35, E.goals - 0.02, ease.inCubic);
  const cam = kf(t, [[E.ring, { dist: 7.6, az: 0, el: 0, ty: 0.3 }], [E.lift, { dist: 8.0, az: 3, el: 2, ty: 0.25 }, ease.inOutSine], [E.lift + 0.7, { dist: 9.2, az: 0, el: 2, ty: 0.05 }], [E.deposit, { dist: 9.2, az: -4, el: 2, ty: 0.05 }, ease.inOutSine], [E.after + 0.6, { dist: 9.0, az: 3, el: 3, ty: 0.1 }], [E.goals + 0.6, { dist: 9.0, az: -12, el: 6, ty: 0 }], [E.recap[0] - 0.6, { dist: 9.2, az: 10, el: 6, ty: 0 }, ease.inOutSine], [E.recap[0], { dist: 7.0, az: 30, el: 4, ty: 0 }, ease.inCubic]]);
  S.setCamera(orbit({ target: [0, cam.ty, 0], dist: cam.dist, az: cam.az, el: cam.el }));
  // ---------------- the goal card (real) ⇄ the deposit sheet (real) ⇄ the goal after the deposit (real)
  let c = null;
  if (t >= E.lift - 0.05 && goalOut < 1) {
    const inK = ease.outCubic(prog(t, E.lift - 0.05, E.lift + 0.45));
    let o;
    let hh = GOAL_H;
    if (toDep <= 0) o = { src: "savings-1-list", rect: R.goal };
    else if (toDep < 1) [o, hh] = [{ src: "savings-1-list", rect: R.goal, src2: "savings-2-deposit", rect2: R.deposit, slide: toDep }, lerp(GOAL_H, DEP_H, toDep)];
    else if (fromDep <= 0) [o, hh] = [{ src: "savings-2-deposit", rect: R.deposit }, DEP_H];
    else if (fromDep < 1) [o, hh] = [{ src: "savings-2-deposit", rect: R.deposit, src2: "savings-3-after", rect2: R.goal, slide: fromDep }, lerp(DEP_H, GOAL_H, fromDep)];
    else o = { src: "savings-3-after", rect: R.goal };
    const y = lerp(0.15, 0.0, toDep * (1 - fromDep));
    c = setCard(cards.a, { ...o, w: GW, h: hh, opacity: inK * (1 - goalOut) + 0.0001 }, { pos: [0, lerp(-2.6, y, inK) + goalOut * 0.4, 0], rot: [0, lerp(0.4, 0, inK), 0] });
    reg(c.group, "goalCard", "ui", "goal", inK * (1 - goalOut), inK < 1);
    if (toDep <= 0) {
      c.focus(R.setorTarik, win(t, E.lift + 1.3, E.deposit - 0.1, 0.2, 0.2));
      c.tap(R.setorTarik, prog(t, E.deposit - 0.4, E.deposit + 0.05));
    }
    if (toDep >= 1 && fromDep <= 0) {
      c.focus(t < E.setor - 0.6 ? R.depAmount : R.depSubmit, win(t, E.deposit + 0.7, E.setor + 0.2, 0.2, 0.2));
      c.tap(R.depSubmit, prog(t, E.setor, E.setor + 0.45));
    }
    if (fromDep >= 1) c.focus(R.goalAmount, win(t, E.after + 1.4, E.goals - 0.2, 0.25, 0.2));
  }
  // ---------------- the 3D ring: born in the dark, lands on the real ring, pops out again to fill 40 → 45 %
  const slot = c && (toDep <= 0 || fromDep >= 1) ? (() => {
    const r = c.local(R.ring);
    const p = new Vector3(r.x, r.y, 0.03).applyMatrix4(c.group.matrixWorld);
    return { p, s: (r.w / 2 / 1.135) * c.group.scale.x };
  })() : null;
  let ringVis = 0;
  if (t < E.lift + 0.75) ringVis = ep(t, E.ring + 0.1, E.ring + 0.4) * (1 - ep(t, E.lift + 0.6, E.lift + 0.75));
  void popOut;
  if (ringVis > 0.001) {
    show(ring.group);
    const pBreak = ep(t, E.ring + 0.2, E.lift - 0.15, ease.outCubic) * 0.4;
    const pAfter = 0.4 + 0.05 * ep(t, E.after + 0.15, E.after + 0.85, ease.outCubic);
    ring.set({ progress: t < E.after - 0.5 ? pBreak : pAfter, glow: 0.3 + 0.6 * Math.exp(-(((t - E.after - 0.6) / 0.3) ** 2)) });
    const hero = { p: new Vector3(0, 0.12, 0.2), s: 0.78 };
    const out = { p: slot ? slot.p.clone().add(new Vector3(0.18, 0.05, 0.55)) : hero.p, s: slot ? slot.s * 1.9 : 0.5 };
    let p;
    let s;
    if (t < E.lift + 0.75) [p, s] = slot ? [hero.p.clone().lerp(slot.p, land), lerp(hero.s, slot.s, land)] : [hero.p, hero.s];
    else [p, s] = [slot.p.clone().lerp(out.p, Math.min(1, popOut)), lerp(slot.s, out.s, Math.min(1, popOut))];
    ring.group.position.copy(p);
    ring.group.rotation.set(0.08 * Math.sin(t * 0.8), 0.18 * Math.sin(t * 0.6) * (1 - land) , 0);
    ring.group.scale.setScalar(s);
    reg(ring.group, "ring", "ui", "goal", ringVis);
  }
  // celebration on the real ring when the deposit lands
  if (slot && t > E.after && t < E.after + 1.4) {
    waves.forEach((m, i) => {
      const ph = (t - E.after) * 1.3 - i * 0.18;
      if (ph < 0 || ph > 1) return;
      show(m);
      m.position.copy(slot.p);
      m.quaternion.copy(c.group.quaternion);
      m.scale.setScalar(slot.s * 2.6 * (1 + ph * 1.6));
      m.material.opacity = (1 - ph) * 0.8;
    });
  }
  if (false) {
    const r = c.local(R.ring);
    const patch = cards.j;
    setCard(patch, { src: "savings-3-after", rect: R.ring, w: r.w * 1.1, radius: r.w * 0.55, shadow: 0, solid: true, bg: "#fffdf8" }, { pos: new Vector3(r.x, r.y, 0.004).applyMatrix4(c.group.matrixWorld).toArray(), rot: [0, c.group.rotation.y, 0] });
  }
  // ---------------- MAUNG: holds a coin, tosses it into the ring; cheers when it fills
  const holdK = ease.outBack(prog(t, E.lift + 0.5, E.lift + 1.0), 1.2) * (1 - ep(t, E.deposit - 0.45, E.deposit - 0.05, ease.inCubic));
  const cheerK = ease.outBack(prog(t, E.after, E.after + 0.5), 1.3) * (1 - ep(t, E.goals - 0.5, E.goals - 0.1, ease.inCubic));
  if (holdK > 0.01 || cheerK > 0.01) {
    const k = Math.max(holdK, cheerK);
    Object.assign(M, { visible: true, pos: [-1.0, lerp(-3.8, -1.78, k), 0.6], height: 1.0, yaw: 0.45, pose: holdK > 0.01 ? (t < E.coinDrop + 0.2 ? { coin: 1 } : { cheer: 1 }) : { cheer: 1 }, expression: "happy", look: [0.3, 0.6, 6], hop: holdK > 0.01 ? E.coinDrop + 0.25 : E.after + 0.3 });
  }
  const list = [];
  if (slot && t >= E.coinDrop + 0.2 && t < E.coinDrop + 0.9) {
    const k = prog(t, E.coinDrop + 0.2, E.coinDrop + 0.85);
    const from = new Vector3(-0.85, -1.15, 0.7);
    list.push({ p: from.clone().lerp(slot.p, ease.inOutSine(k)).add(new Vector3(0, Math.sin(k * Math.PI) * 0.9, 0.2)).toArray(), r: [t * 12, 0, 0], s: lerp(0.8, 0.35, k) });
  }
  if (slot && t >= E.after - 0.6 && t < E.after + 0.2) {
    const target = slot.p;
    for (let i = 0; i < 12; i++) {
      const k = (t - E.after + 0.6 - i * 0.05) / 0.55;
      if (k < 0 || k > 1) continue;
      list.push({ p: [target.x + (hash(i, 3) - 0.5) * 0.35, lerp(target.y + 1.05, target.y, ease.inQuad(k)), target.z + 0.1], r: [t * 10 + i, i, 0], s: 0.4 * (1 - k * 0.6) });
    }
  }
  if (list.length) {
    show(coins.mesh);
    coins.set(list);
  }
  // ---------------- all goals: the phone, with the goal cards lifting off its screen
  if (goals > 0) {
    placePhone({ pos: [0, lerp(-2.8, -0.16, goals), 0], rot: [0.04, -0.18 + (t - E.goals) * 0.04, 0] });
    phone.set({ a: "savings-3-after", holes: [{ rect: R.goal, k: ep(t, E.goals + 0.7, E.goals + 1.2) }, { rect: R.goal2, k: ep(t, E.goals + 0.85, E.goals + 1.35) }] });
    reg(phone.group, "goalsPhone", "ui", "goals", 1, goals < 1);
    [R.goal, R.goal2].forEach((rect, i) => {
      const k = ep(t, E.goals + 0.7 + i * 0.15, E.goals + 1.3 + i * 0.15, ease.outCubic);
      const cc = [cards.b, cards.c][i];
      const cx = rect[0] + rect[2] / 2;
      const cy = rect[1] + rect[3] / 2;
      const p = onPhone(cx, cy, 0.056 + k * (0.5 + i * 0.25));
      setCard(cc, { src: "savings-3-after", rect, w: (rect[2] / SHOT.w) * (1 + k * 0.25), radius: 0.03, shadow: k }, { pos: [p.x + k * (i ? 0.25 : -0.1), p.y, p.z], rot: [0.04, phone.group.rotation.y + k * (i ? -0.15 : 0.1), 0] });
      reg(cc.group, `goal${i}`, "ui", "goals", 1, goals < 1);
    });
  }
  if (!dom) return;
  // the ring's percentage (DOM, crisp) whenever the 3D ring is the hero
  const heroPct = t < E.lift + 0.3 ? 1 - ep(t, E.lift, E.lift + 0.3) : 0;
  if (heroPct > 0.01) {
    const pct = t < E.after - 0.5 ? ep(t, E.ring + 0.2, E.lift - 0.15, ease.outCubic) * 40 : 40 + 5 * ep(t, E.after + 0.15, E.after + 0.85, ease.outCubic);
    const sc = S.toScreen(ring.group.position);
    const node = el("ringPct", L.top, () => h("div", "ring-pct"));
    node.textContent = `${Math.round(pct)}%`;
    place(node, { x: sc.x, y: sc.y, w: 300, hgt: 120, opacity: heroPct * ep(t, E.ring + 0.3, E.ring + 0.6), scale: ring.group.scale.x / 0.95 });
    tag(node, "text", { group: "goal", vis: heroPct });
  }
}

/* ================================================================ ACT 6 — recap (68–78 s) */
const RECAP_WORDS = [
  ["Catat.", "transaksi cukup lewat suara"],
  ["Pantau.", "ke mana uangmu pergi"],
  ["Atur.", "tujuan tabunganmu"],
  ["Semua di", "*SI-MAUNG.*"],
];
function act6(t) {
  if (t < E.recap[0] - 0.001 || t > E.cta + 0.02) return;
  const i = t < E.recap[1] ? 0 : t < E.recap[2] ? 1 : t < E.recap[3] ? 2 : 3;
  const local = t - E.recap[i];
  const whipIn = ease.outExpo(prog(local, 0, 0.45));
  const az = (1 - whipIn) * 50 * (i % 2 ? -1 : 1) + local * 3;
  S.setCamera(orbit({ target: [0, -0.05, 0], dist: 8.8, az, el: 4, roll: (1 - whipIn) * 6 }));
  const toCta = ep(t, E.toCta, E.cta, ease.inCubic);
  if (i === 0) {
    const c = setCard(cards.a, { src: "voice-3-heard", rect: R.vp, w: 2.3, bg: "#f6e8cb" }, { pos: [0, -0.05, 0], rot: [0, 0, 0] });
    reg(c.group, "recapVoice", "ui", "recap");
    const r = c.local(R.mic);
    waves.forEach((m, j) => {
      const ph = (local * 1.2 + j / waves.length) % 1;
      show(m);
      m.position.copy(new Vector3(r.x, r.y, 0.01).applyMatrix4(c.group.matrixWorld));
      m.scale.setScalar(0.35 + ph * 1.1);
      m.material.opacity = (1 - ph) * 0.5;
    });
  } else if (i === 1) {
    show(donut.group);
    donut.set({ heights: DATA.categories.slice(0, 6).map((cat) => 0.08 + cat.share * 0.9), pop: 0.12 });
    donut.group.position.set(0, -0.25, 0);
    donut.group.rotation.set(-0.9, 0, local * 0.8);
    donut.group.scale.setScalar(0.78);
    reg(donut.group, "recapDonut", "ui", "recap");
  } else if (i === 2) {
    show(ring.group);
    ring.set({ progress: 0.45 * ep(local, 0.1, 0.9, ease.outCubic), glow: 0.4 });
    ring.group.position.set(0, -0.18, 0);
    ring.group.rotation.set(0.15, local * 0.5, 0);
    ring.group.scale.setScalar(0.8);
    reg(ring.group, "recapRing", "ui", "recap");
  } else {
    // the phone at the centre, the three ideas orbiting it
    placePhone({ pos: [0, -0.16 + toCta * 0.1, toCta * 6], rot: [0.05, -0.15 + local * 0.6 + toCta * Math.PI * 2, 0] });
    phone.set({ a: "dash-1-after-voice" });
    reg(phone.group, "recapPhone", "ui", "recap", 1, toCta > 0);
    const ang = local * 1.4;
    const R0 = 1.25 * (1 - toCta);
    show(ring.group);
    ring.set({ progress: 0.45, glow: 0.4 });
    ring.group.position.set(Math.cos(ang) * R0, 0.35 + Math.sin(ang) * 0.3, Math.sin(ang) * R0 * 0.6);
    ring.group.scale.setScalar(0.28 * (1 - toCta));
    show(donut.group);
    donut.set({ heights: DATA.categories.slice(0, 6).map((cat) => 0.08 + cat.share * 0.9), pop: 0.1 });
    donut.group.position.set(Math.cos(ang + 2.1) * R0, -0.4 + Math.sin(ang + 2.1) * 0.3, Math.sin(ang + 2.1) * R0 * 0.6);
    donut.group.rotation.set(-0.9, 0, ang);
    donut.group.scale.setScalar(0.3 * (1 - toCta));
    reg(ring.group, "orbitRing", "deco", "recap");
    reg(donut.group, "orbitDonut", "deco", "recap");
  }
  if (!dom) return;
  const [big, small] = RECAP_WORDS[i];
  const t0 = E.recap[i];
  const t1 = i < 3 ? E.recap[i + 1] - 0.12 : E.toCta;
  headline(L.top, `recap${i}`, i < 3 ? [big] : [big, small], t, { t0, t1, size: i < 3 ? 140 : 110, theme: "night", fx: "pop", cls: "hl-pop", dur: 0.4 });
  if (i < 3) {
    const k = ep(t, t0 + 0.15, t0 + 0.5, ease.outCubic) * (1 - ep(t, t1 - 0.05, t1 + 0.1));
    text(L.top, `recapSub${i}`, small, "sub-line", { x: 540, y: 446 + (1 - k) * 20, w: 980, opacity: k });
  }
}

/* ================================================================ ACT 7 — brand & call to action (78–90 s) */
function act7(t) {
  if (t < E.cta) return;
  S.setCamera(orbit({ target: [0, 0, 0], dist: 9.4 }));
  const rise = ep(t, E.qrStatic + 0.2, E.qrStatic + 0.9, ease.outBack);
  if (rise > 0) Object.assign(M, { visible: true, pos: [0, lerp(-6, -2.95, rise), 0.3], height: 1.7, yaw: 0, pose: t >= E.finalHit - 0.1 ? { cheer: 1 } : { wave: 1 }, expression: "happy", look: [0, 0.6, 9], hop: E.finalHit });
  if (!dom) return;
  const lock = ep(t, E.cta + 0.15, E.cta + 0.7, ease.outCubic);
  const lk = el("ctaLockup", L.top, () => {
    const d = h("div", "lockup");
    d.innerHTML = `<img alt="" width="150" height="124"><div class="wordmark wordmark--night" style="font-size:108px"><span class="si">SI</span> <span class="maung">MAUNG</span></div>`;
    d.firstChild.src = IMG.logo.src;
    return d;
  });
  place(lk, { x: 540, y: 350 + (1 - lock) * 30, w: 900, hgt: 140, opacity: lock, scale: lerp(0.94, 1, lock) });
  tag(lk, "brand", { vis: lock });
  const line = ep(t, E.cta + 0.6, E.cta + 1.1, ease.outCubic);
  text(L.top, "cta-line", "Scan QR untuk mencoba", "cta-line", { x: 540, y: 490 + (1 - line) * 24, w: 900, opacity: line });
  const q = ep(t, E.qrIn, E.qrIn + 0.45, ease.outCubic);
  const qr = el("qr", L.top, () => {
    const d = h("div", "qr-card");
    d.innerHTML = `<img alt="" width="481" height="481" style="left:30px;top:30px">`;
    d.firstChild.src = IMG.qr.src;
    return d;
  });
  place(qr, { x: 540.5, y: 860.5, w: 541, hgt: 541, opacity: q, scale: q >= 1 ? 1 : lerp(0.94, 1, q) });
  tag(qr, "qr", { vis: q });
  const u = ep(t, E.qrIn + 0.45, E.qrIn + 0.95, ease.outCubic);
  text(L.top, "cta-url", "si-maung.vercel.app", "url", { x: 540, y: 1172 + (1 - u) * 24, w: 900, opacity: u });
}

/* ================================================================ titles in the title zone */
function headlines(t) {
  HEADLINES.forEach((hl, i) => {
    const prev = HEADLINES[i - 1];
    const t0 = prev && Math.abs(prev.t1 - hl.t0) < 0.01 ? hl.t0 + 0.26 : hl.t0;
    if (t < t0 - 0.05 || t > hl.t1 + 0.5) return;
    headline(L.top, hl.id, hl.lines, t, { t0, t1: hl.t1, size: 86, theme: "night" });
  });
}

/* ================================================================ motion blur windows (fast moves) */
const BLUR = [
  [0, 0.55, 6],
  [E.drainHits[0] - 0.2, E.drop + 0.1, 6],
  [E.dive, E.phoneIn + 0.7, 8],
  [E.collapse - 0.05, E.collapse + 0.5, 5],
  [E.tapRecord + 0.3, E.sheet + 0.4, 8],
  [E.review - 0.3, E.review + 0.35, 6],
  [E.flip - 0.05, E.flip + 0.6, 6],
  [E.whip, E.arus + 0.7, 8],
  [E.donut - 0.3, E.donut + 0.4, 5],
  [E.chart, E.chart + 2.4, 4],
  [E.recapOut ?? E.recap[0] - 0.6, E.recap[0] + 0.45, 8],
  [E.recap[1] - 0.05, E.recap[1] + 0.45, 8],
  [E.recap[2] - 0.05, E.recap[2] + 0.45, 8],
  [E.recap[3] - 0.05, E.recap[3] + 0.45, 8],
  [E.toCta, E.cta + 0.05, 8],
];
export const subframes = (t) => BLUR.reduce((n, [a, b, k]) => (t >= a && t <= b ? Math.max(n, k) : n), 1);

/* ================================================================ frame */
export function poseScene(t, isDom, Mref) {
  dom = isDom;
  M = Mref;
  boxes = [];
  for (const o of pool) o.visible = false;
  act1(t);
  act2(t);
  act3(t);
  act4(t);
  act5(t);
  act6(t);
  act7(t);
  if (isDom) {
    headlines(t);
    for (const b of boxes) {
      const r = S.screenBox(b.obj);
      if (r) regBox(b.id, b.role, r, { group: b.group, vis: b.vis, bleed: b.bleed });
    }
  }
}
/** background flash/rays for the frame */
export function stageLook(t) {
  return {
    rays: win(t, E.drop, E.dive + 0.3, 0.1, 0.4) + win(t, E.cta, 90.1, 0.6, 0.01) * 0.6,
    flash: Math.max(0.9 * Math.exp(-(((t - E.drop) / 0.09) ** 2)) * (t >= E.drop - 0.05 ? 1 : 0), 0.7 * Math.exp(-(((t - E.cta) / 0.1) ** 2)), 0.5 * Math.exp(-(((t - E.lift) / 0.08) ** 2)), 0.45 * Math.exp(-(((t - E.review) / 0.08) ** 2)), 0.45 * Math.exp(-(((t - E.arus) / 0.08) ** 2))),
  };
}

/* ================================================================ cover still */
export function poseCover() {
  for (const o of pool) o.visible = false;
  S.setCamera(orbit({ target: [0, 0, 0], dist: 9.4 }));
  placePhone({ pos: [-0.45, -0.45, 0], rot: [0.06, 0.4, -0.05], scale: 0.9 });
  phone.set({ a: "dash-1-after-voice", sweep: 0.62 });
  show(coins.mesh);
  coins.set([
    { p: [0.55, 0.62, -0.4], r: [0.4, 0.6, 0.2], s: 0.9 },
    { p: [-1.05, -1.75, 0.3], r: [1.0, -0.4, 0.3], s: 0.85 },
  ]);
}
