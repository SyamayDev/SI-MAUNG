/**
 * The twelve scenes of the SI-MAUNG reel. Every function is a pure function
 * of `t` (seconds). Real UI = phone/crop components showing captured screens;
 * charts are drawn from the same demo data (data.js); MAUNG is the app's
 * procedural 3D model (maung3d.js).
 */
import { C, H, IMG, PHONE, W, crop, ease, el, ep, h, kinetic, lerp, phone, phoneGeom, place, prog, set, shotToStage, text, win, clamp } from "./core.js";
import { EVENTS as E } from "../timeline.js";
import { DATA, rp } from "./data.js";
import { rng } from "../audio/dsp.js";

/* ============================================================ shared assets */
export const TIGER_SVG = `<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="62" r="56" fill="#fdecc8"/><path fill="#f39417" d="M24 38c-6-14 4-26 18-20l6 10zM96 38c6-14-4-26-18-20l-6 10z"/><path fill="#ffd9a3" d="M28 34c-2-8 4-13 11-10l3 6zM92 34c2-8-4-13-11-10l-3 6z"/><path fill="#f39417" d="M60 22c26 0 42 17 42 38 0 6-1 11-4 16l8 4-10 2 6 6-11-1c-8 9-19 14-31 14s-23-5-31-14l-11 1 6-6-10-2 8-4c-3-5-4-10-4-16 0-21 16-38 42-38z"/><path fill="#fff4e2" d="M60 64c-6-10-26-14-30 2-3 13 9 28 30 28s33-15 30-28c-4-16-24-12-30-2z"/><ellipse fill="#fff4e2" cx="44" cy="58" rx="11" ry="12"/><ellipse fill="#fff4e2" cx="76" cy="58" rx="11" ry="12"/><circle fill="#3b1d09" cx="45" cy="59" r="7.5"/><circle fill="#3b1d09" cx="75" cy="59" r="7.5"/><circle fill="#fff" cx="42.5" cy="56" r="2.6"/><circle fill="#fff" cx="72.5" cy="56" r="2.6"/><path fill="#3a1f14" d="M53 70h14c1 0 2 1 1 2l-6 6c-1 1-3 1-4 0l-6-6c-1-1 0-2 1-2z"/><path fill="none" stroke="#3a1f14" stroke-width="2.6" stroke-linecap="round" d="M50 82c4 5 16 5 20 0"/><path fill="none" stroke="#1d140f" stroke-width="5" stroke-linecap="round" d="M60 25v16M49 28l3 12M71 28l-3 12M21 58l10 2M99 58l-10 2M23 70l9 1M97 70l-9 1"/></svg>`;
const MIC_SVG = `<svg viewBox="0 0 24 24" width="46%" height="46%" fill="none" stroke="#1a1408" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M19 10v1a7 7 0 0 1-14 0v-1"/><line x1="12" y1="18" x2="12" y2="22"/></svg>`;

/* ============================================================ background */
let grain = null;
function makeGrain() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d");
  const d = x.createImageData(256, 256);
  const r = rng(4242);
  for (let i = 0; i < d.data.length; i += 4) {
    const v = 110 + r() * 145;
    d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
    d.data[i + 3] = 255;
  }
  x.putImageData(d, 0, 0);
  return c;
}

/** 0 = dawn (light app), 1 = night stage. */
export function nightAt(t) {
  if (t < E.dawn - 0.4) return 1;
  if (t < E.themeFlip) return 1 - ep(t, E.dawn - 0.4, E.dawn + 0.8, ease.inOutSine);
  return 1;
}

function sky(ctx, t, night) {
  const mc = (a, b) => mixHex(a, b, night);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, mc(C.dawn1, C.night0));
  g.addColorStop(0.55, mc(C.dawn2, C.night1));
  g.addColorStop(1, mc(C.dawn0, C.night2));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // drifting glows (warm amber + a cool/peach tint)
  const glows = [
    [540 + Math.sin(t * 0.21) * 140, 760 + Math.cos(t * 0.17) * 120, 760, night ? `rgba(242,165,22,${0.17 + 0.05 * night})` : "rgba(242,165,22,0.2)"],
    [140 + Math.cos(t * 0.13) * 90, 1450 + Math.sin(t * 0.19) * 120, 700, night ? `rgba(59,92,214,${0.3 * night})` : "rgba(255,190,120,0.22)"],
    [940 + Math.sin(t * 0.15) * 80, 330 + Math.cos(t * 0.11) * 90, 620, night ? `rgba(255,122,69,${0.12 * night})` : "rgba(255,214,150,0.35)"],
  ];
  for (const [x, y, r, col] of glows) {
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, col);
    rg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, W, H);
  }
  // faint tiger-stripe sweep (brand texture), slowly drifting
  ctx.save();
  ctx.globalAlpha = night ? 0.045 : 0.032;
  ctx.fillStyle = night ? "#ffffff" : "#2e1d12";
  ctx.translate(W / 2, H / 2);
  ctx.rotate((-58 * Math.PI) / 180);
  const off = (t * 18) % 150;
  for (let k = -16; k < 16; k++) ctx.fillRect(k * 150 + off, -1400, 30, 2800);
  ctx.restore();
}
function mixHex(a, b, k) {
  const p = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * k)).join(",")})`;
}

export function background(ctx, t) {
  if (!grain) grain = makeGrain();
  // dawn (S02): the light theme spreads from the phone as a circle — the same
  // gesture as the dark-theme flip in S11, so the two read as one language
  if (t >= E.dawn - 0.45 && t < E.dawn + 1.0) {
    const k = ep(t, E.dawn - 0.45, E.dawn + 0.75, ease.inOutCubic);
    sky(ctx, t, 1);
    ctx.save();
    ctx.beginPath();
    ctx.arc(700, 860, k * 2200, 0, Math.PI * 2);
    ctx.clip();
    sky(ctx, t, 0);
    ctx.restore();
  } else sky(ctx, t, nightAt(t) > 0.5 ? 1 : 0);
  // theme flip (S11): night spreads from the tapped "Gelap" button as a circle
  if (t >= E.themeFlip - 0.02 && t < E.cta) {
    const k = ep(t, E.themeFlip, E.themeFlip + 0.85, ease.inOutCubic);
    ctx.save();
    sky(ctx, t, 0);
    ctx.beginPath();
    ctx.arc(themeTap.x, themeTap.y, k * 2300, 0, Math.PI * 2);
    ctx.clip();
    sky(ctx, t, 1);
    ctx.restore();
  }
  // film grain, very low
  ctx.save();
  ctx.globalAlpha = 0.035;
  ctx.globalCompositeOperation = "overlay";
  const ox = Math.floor((t * 30 * 37) % 256);
  const oy = Math.floor((t * 30 * 61) % 256);
  for (let x = -ox; x < W; x += 256) for (let y = -oy; y < H; y += 256) ctx.drawImage(grain, x, y);
  ctx.restore();
}
const themeTap = { x: 760, y: 420 };

/* ============================================================ helpers */
const L = {}; // layers, set in init
export function bindLayers(layers) {
  Object.assign(L, layers);
}
function micDisc(id, layer, x, y, size, opacity = 1, glow = 0) {
  const n = el(id, layer, () => {
    const d = h("div", "mic-disc");
    d.innerHTML = MIC_SVG;
    return d;
  });
  place(n, { x, y, w: size, hgt: size, opacity });
  set(n, {
    borderRadius: "50%",
    background: "radial-gradient(circle at 35% 30%, #ffc24d, #f2a516 60%, #dd8b00)",
    display: "grid",
    placeItems: "center",
    boxShadow: `0 ${size * 0.12}px ${size * 0.3}px -${size * 0.08}px rgba(221,139,0,.55), 0 0 0 ${glow * size * 0.18}px rgba(242,165,22,${0.25 * glow})`,
  });
}
function pill(id, layer, html, cls, x, y, opacity = 1, scale = 1) {
  const n = el(id, layer, () => h("div", `pill ${cls}`));
  if (n.__html !== html) {
    n.innerHTML = html;
    n.__html = html;
  }
  // centre by measuring once per content change (element must be displayed to measure)
  if (n.__measured !== html) {
    n.style.display = "";
    n.__shown = true;
    n.style.transform = "none";
    n.__w = n.offsetWidth;
    n.__h = n.offsetHeight;
    n.__measured = html;
    n.__last = {};
  }
  place(n, { x: x - n.__w / 2, y: y - n.__h / 2, opacity, scale });
  return n;
}
/** text node centred horizontally at x with top at y */
function label(id, layer, html, cls, x, y, w, opacity = 1, extra = {}) {
  return text(layer, id, html, cls, { x, y, w, opacity, ...extra });
}

/* particles from text: sample filled pixels of a text string */
const textPointsCache = new Map();
function textPoints(str, font, step = 7) {
  const key = `${str}|${font}|${step}`;
  if (textPointsCache.has(key)) return textPointsCache.get(key);
  const c = document.createElement("canvas");
  c.width = 1080;
  c.height = 260;
  const x = c.getContext("2d");
  x.font = font;
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillStyle = "#000";
  x.fillText(str, 540, 130);
  const d = x.getImageData(0, 0, 1080, 260).data;
  const pts = [];
  for (let yy = 0; yy < 260; yy += step) for (let xx = 0; xx < 1080; xx += step) if (d[(yy * 1080 + xx) * 4 + 3] > 140) pts.push([xx - 540, yy - 130]);
  textPointsCache.set(key, pts);
  return pts;
}

/* ============================================================ S01 hook */
const CHIP_HOME = [[190, 430], [880, 560], [160, 1330], [905, 1210], [300, 1640], [800, 1600], [560, 300], [640, 1760]];
function sceneHook(t, fx) {
  if (t > E.burst + 1.6) return;
  const center = { x: 540, y: 860 };
  DATA.chips.forEach((txt, i) => {
    const enter = 0.08 + i * 0.25;
    const a = ease.outQuint(prog(t, enter, enter + 0.9));
    const [hx, hy] = CHIP_HOME[i];
    const side = i % 2 ? 1 : -1;
    let x = lerp(hx + side * 520, hx, a) + Math.sin(t * 0.9 + i * 1.7) * 18;
    let y = hy + Math.cos(t * 0.7 + i) * 14 - t * 6;
    let sc = 0.82 + (i % 3) * 0.12;
    // gather into an orbit, then collapse into the logo
    const g = ep(t, E.ringGather + i * 0.03, E.ringGather + 0.85 + i * 0.03, ease.inOutCubic);
    const ang = (i / DATA.chips.length) * Math.PI * 2 + t * 1.4;
    const rad = lerp(330, 0, ep(t, E.logoReveal - 0.25, E.logoReveal + 0.05, ease.inCubic));
    x = lerp(x, center.x + Math.cos(ang) * rad, g);
    y = lerp(y, center.y + Math.sin(ang) * rad * 0.92, g);
    sc = lerp(sc, 0.72, g) * (1 - 0.6 * ep(t, E.logoReveal - 0.2, E.logoReveal + 0.05));
    const op = a * (1 - ep(t, E.logoReveal - 0.12, E.logoReveal + 0.05));
    const cls = txt.startsWith("+") ? "pill--glass pill--in" : txt.startsWith("−") ? "pill--glass pill--out" : "pill--glass";
    pill(`chip${i}`, L.mid, txt, cls, x, y, op, sc);
  });
  // hook line — three lines, word by word, on the narration
  const lines = [["Catat", "uang"], ["nggak", "harus"], ['<span class="accent accent--night">ribet.</span>']];
  lines.forEach((wds, i) => kinetic(L.front, `hook${i}`, wds, t, { x: 540, y: 640 + i * 168, t0: E.hookWords[i], t1: E.ringGather + 0.05 + i * 0.06, cls: "kin kin--hero", stagger: 0.12 }));
  // logo + glow ring
  if (t >= E.logoReveal - 0.2) {
    const s = ease.spring(prog(t, E.logoReveal - 0.05, E.logoReveal + 0.75));
    const up = ep(t, E.burst - 0.05, E.burst + 0.6, ease.inOutCubic);
    const logo = el("logo", L.front, () => {
      const d = h("div", "logo-mark");
      d.innerHTML = TIGER_SVG;
      return d;
    });
    place(logo, { x: 540, y: lerp(center.y, 520, up), w: 300, hgt: 300, scale: s * lerp(1, 0.5, up), opacity: 1 - up });
    // ring pulse
    const k = prog(t, E.logoReveal - 0.05, E.logoReveal + 0.9);
    if (k > 0 && k < 1) {
      fx.save();
      fx.strokeStyle = `rgba(242,165,22,${(1 - k) * 0.85})`;
      fx.lineWidth = 6 * (1 - k) + 1;
      fx.beginPath();
      fx.arc(center.x, center.y, 170 + ease.outCubic(k) * 260, 0, Math.PI * 2);
      fx.stroke();
      fx.restore();
    }
  }
  // wordmark "SI MAUNG": reveals under the logo, then becomes the S02 header
  if (t >= E.wordmark) {
    const a = ep(t, E.wordmark, E.wordmark + 0.45, ease.outQuint);
    const mv = ep(t, E.burst - 0.05, E.burst + 0.6, ease.inOutCubic);
    const fade = 1 - ep(t, E.micEmerge, E.micEmerge + 0.45);
    const wm = text(L.front, "wordmark", 'SI<b>MAUNG</b>', "wordmark", { x: 540, y: lerp(1060, 175, mv), w: 1000, opacity: a * fade, scale: lerp(1, 0.72, mv) });
    set(wm, { fontSize: "150px", textAlign: "center", clipPath: `inset(0 ${(1 - a) * 50}% 0 ${(1 - a) * 50}%)` });
  }
  // burst into a particle field that MAUNG rises from
  if (t >= E.burst - 0.1) {
    const r = rng(9);
    const k = prog(t, E.burst - 0.1, E.burst + 2.2);
    for (let i = 0; i < 150; i++) {
      const ang = r() * Math.PI * 2;
      const sp = 300 + r() * 650;
      const life = clamp(1 - k * (0.8 + r() * 0.5));
      if (life <= 0) continue;
      const d = ease.outCubic(k) * sp;
      const x = center.x + Math.cos(ang) * d;
      const y = center.y + Math.sin(ang) * d * 0.85 - k * 120;
      fx.fillStyle = i % 3 ? `rgba(242,165,22,${life * 0.85})` : `rgba(255,248,234,${life * 0.7})`;
      fx.beginPath();
      fx.arc(x, y, 2 + r() * 4, 0, Math.PI * 2);
      fx.fill();
    }
  }
}

/* ============================================================ S02 meet */
function sceneMeet(t, M) {
  if (t < E.maungRise - 0.2 || t > E.sheetIn + 0.4) return;
  // tagline under the wordmark
  const tg = win(t, E.tagline, E.micEmerge + 0.4, 0.5, 0.4);
  label("tagline", L.front, 'Catat uang, <span class="accent accent--night">cukup ngomong.</span>', "display", 540, 300 - (1 - ep(t, E.tagline, E.tagline + 0.6)) * 30, 1000, tg, { scale: 1 });
  set(el("tagline", L.front, () => h("div")), { fontSize: "66px", textAlign: "center", color: mixHex(C.ivory, C.ink, 1 - nightAt(t)) });
  // MAUNG rises, waves, then points at the phone
  const rise = ease.outBack(prog(t, E.maungRise, E.maungRise + 0.9), 1.1);
  const side = ep(t, E.phoneIn, E.phoneIn + 0.85, ease.inOutCubic);
  const exit = ep(t, E.micEmerge + 0.2, E.sheetIn + 0.3, ease.inCubic);
  Object.assign(M, {
    visible: true,
    opacity: clamp(prog(t, E.maungRise, E.maungRise + 0.35)) * (1 - exit),
    x: lerp(540, 285, side) - exit * 420,
    feetY: lerp(1720, 1390, rise) + side * -20,
    height: lerp(800, 650, side),
    yaw: lerp(0, 0.28, side),
    pose: t < E.phoneIn + 0.5 ? { wave: 1 } : { point: 1 },
    expression: "happy",
    lookX: lerp(540, 760, side),
    lookY: 760,
    hop: E.maungRise + 0.35,
  });
  // the real app arrives: night dashboard, then the light theme as dawn breaks
  if (t >= E.phoneIn - 0.1) {
    const a = ease.outQuint(prog(t, E.phoneIn, E.phoneIn + 0.9));
    const toCenter = ep(t, E.micEmerge + 0.15, E.sheetIn + 0.1, ease.inOutCubic);
    const g = phone(L.back, "phoneMeet", {
      src: "dash-1-ringkasan-dark",
      src2: "dash-1-pre-voice",
      mix: ep(t, E.dawn - 0.3, E.dawn + 0.25, ease.inOutSine),
      cx: lerp(lerp(1420, 700, a), PHONE.cx, toCenter),
      cy: lerp(860, PHONE.cy, toCenter),
      w: lerp(400, PHONE.w, toCenter),
      rotY: lerp(lerp(-28, -9, a), 0, toCenter),
      opacity: a * (1 - ep(t, E.sheetIn - 0.05, E.sheetIn + 0.25)),
      marks: [{ type: "hl", rect: IMG.rects["dash-1-pre-voice"].record, alpha: win(t, E.micEmerge - 0.6, E.micEmerge + 0.5, 0.25, 0.3) }],
    });
    // the microphone leaves the "Catat dengan suara" button and flies to the sheet's mic
    if (t >= E.micEmerge) {
      const from = shotToStage(g, IMG.rects["dash-1-pre-voice"].record);
      const dest = shotToStage(phoneGeom(PHONE), IMG.rects["voice-1-idle"].mic);
      const k = ep(t, E.micEmerge + 0.05, E.sheetIn + 0.05, ease.inOutCubic);
      const pop = ease.outBack(prog(t, E.micEmerge, E.micEmerge + 0.35), 2);
      const arc = Math.sin(k * Math.PI) * -160;
      micDisc("micFly", L.front, lerp(from.x + 70, dest.cx, k), lerp(from.cy, dest.cy, k) + arc, lerp(70 * pop, dest.w, k), 1 - ep(t, E.sheetIn + 0.05, E.sheetIn + 0.3), 1 - k);
    }
  }
}

/* ============================================================ S03 voice */
const ENV = { values: [] };
export function setEnvelope(env) {
  ENV.values = env.values;
}
const lvl = (t) => ENV.values[Math.min(ENV.values.length - 1, Math.max(0, Math.round(t * 30)))] || 0;

function waveform(ctx, t, cy, alpha) {
  if (alpha <= 0) return;
  const n = 46;
  const gap = W / n;
  ctx.save();
  for (let i = 0; i < n; i++) {
    const x = gap * (i + 0.5);
    const center = 1 - Math.abs(i - (n - 1) / 2) / (n / 2);
    const lv = lvl(t - Math.abs(i - n / 2) * 0.012);
    const wob = 0.55 + 0.45 * Math.sin(t * 9 + i * 0.9) * Math.sin(t * 3.3 + i * 0.37);
    const hh = 18 + (60 + lv * 520) * center * (0.45 + 0.55 * Math.abs(wob));
    const g = ctx.createLinearGradient(0, cy - hh / 2, 0, cy + hh / 2);
    g.addColorStop(0, `rgba(242,165,22,${0.85 * alpha})`);
    g.addColorStop(1, `rgba(221,139,0,${0.55 * alpha})`);
    ctx.fillStyle = g;
    const bw = gap * 0.46;
    roundRect(ctx, x - bw / 2, cy - hh / 2, bw, hh, bw / 2);
    ctx.fill();
  }
  ctx.restore();
}
function roundRect(ctx, x, y, w, hh, r) {
  r = Math.min(r, w / 2, hh / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + hh, r);
  ctx.arcTo(x + w, y + hh, x, y + hh, r);
  ctx.arcTo(x, y + hh, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

const DIGIT_FONT = '820 136px "Fraunces Variable"';
const VOICE_LOW = { cx: 540, cy: 960, w: 410 };
function sceneVoice(t, M, bg, fx) {
  if (t < E.sheetIn - 0.2 || t > E.review + 0.5) return;
  const down = ep(t, E.heardFull - 0.2, E.heardFull + 0.5, ease.inOutCubic);
  const geo = { cx: 540, cy: lerp(PHONE.cy, VOICE_LOW.cy, down), w: lerp(PHONE.w, VOICE_LOW.w, down) };
  const srcs = t < E.listening ? ["voice-1-idle", "voice-2-listening", prog(t, E.listening - 0.15, E.listening)] : t < E.heardFull ? ["voice-2-listening", "voice-3-heard", 0] : t < E.toCard + 0.4 ? ["voice-3-heard", "voice-4-review", 0] : ["voice-3-heard", "voice-4-review", ep(t, E.toCard + 0.4, E.toCard + 0.75)];
  const g = phone(L.back, "phoneVoice", {
    src: srcs[0],
    src2: srcs[1],
    mix: srcs[2],
    ...geo,
    opacity: ep(t, E.sheetIn - 0.1, E.sheetIn + 0.2),
    marks: [{ type: "tap", rect: IMG.rects["voice-1-idle"].mic, alpha: win(t, E.micTap, E.micTap + 0.6, 0.05, 0.2), k: prog(t, E.micTap, E.micTap + 0.6) }],
  });
  // header
  kinetic(L.front, "cukup", ["Cukup", '<span class="accent">bicara.</span>'], t, { x: 540, y: 160, t0: E.sheetIn + 0.15, t1: E.heardFull - 0.4, cls: "kin kin--word" });
  // waveform behind the phone, driven by the narration's real level
  waveform(bg, t, geo.cy - 40, win(t, E.listening - 0.3, E.toCard, 0.5, 0.5));
  // MAUNG listens beside the phone
  const inM = ep(t, E.micTap - 0.2, E.micTap + 0.5, ease.outCubic);
  const outM = ep(t, E.toCard - 0.4, E.toCard + 0.2, ease.inCubic);
  if (inM > 0 && outM < 1) {
    Object.assign(M, {
      visible: true,
      opacity: inM * (1 - outM),
      x: lerp(-120, 168, inM) - outM * 300,
      feetY: 1335,
      height: 440,
      yaw: 0.5,
      pose: t < E.digits ? { listen: 1 } : {},
      expression: t < E.digits + 0.4 ? "listening" : "happy",
      lookX: 540,
      lookY: 600,
      hop: E.digits + 0.9,
    });
  }
  // the spoken phrase (two lines, word by word on the narration)…
  const morph = prog(t, E.digits, E.digits + 0.9);
  const PHRASE_FONT = 'italic 760 92px "Fraunces Variable"';
  if (t < E.digits + 0.05) {
    kinetic(L.front, "ph0", ['<span class="accent">“gajian</span>', '<span class="accent">tiga juta</span>'], t, { x: 540, y: 190, w: 1000, t0: E.phraseWords[0], stagger: E.phraseWords[1] - E.phraseWords[0], t1: E.digits - 0.05, cls: "kin kin--word", exitDur: 0.12 });
    kinetic(L.front, "ph1", ['<span class="accent">setengah”</span>'], t, { x: 540, y: 300, w: 1000, t0: E.phraseWords[2], t1: E.digits - 0.05, cls: "kin kin--word", exitDur: 0.12 });
    for (const id of ["ph0", "ph1"]) set(el(id, L.front, () => h("div")), { fontSize: "92px" });
  }
  // …dissolves into particles that re-form as the amount the parser reads
  if (morph > 0 && morph < 1) {
    const src = [
      ...textPoints("“gajian tiga juta", PHRASE_FONT, 6).map(([x, y]) => [x, y - 15]),
      ...textPoints("setengah”", PHRASE_FONT, 6).map(([x, y]) => [x, y + 95]),
    ];
    const dst = textPoints(rp(3_500_000), DIGIT_FONT, 6);
    const n = Math.max(src.length, dst.length);
    const sx = [...src].sort((a, b) => a[0] - b[0]);
    const dx = [...dst].sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < n; i++) {
      const a = sx[Math.floor((i * sx.length) / n)];
      const b = dx[Math.floor((i * dx.length) / n)];
      const delay = (i / n) * 0.35;
      const k = ease.inOutCubic(clamp((morph - delay) / 0.65));
      const x = lerp(540 + a[0], 540 + b[0], k);
      const y = lerp(258 + a[1], 334 + b[1], k) - Math.sin(k * Math.PI) * 70;
      fx.fillStyle = k < 0.5 ? "rgba(163,94,0,0.92)" : "rgba(221,139,0,0.95)";
      fx.beginPath();
      fx.arc(x, y, 2.6, 0, Math.PI * 2);
      fx.fill();
    }
  }
  // crisp amount, then it flies into the Nominal field of the review card
  if (t >= E.digits + 0.8) {
    const appear = ep(t, E.digits + 0.8, E.digits + 1.05);
    const fly = ep(t, E.toCard, E.toCard + 0.75, ease.inOutCubic);
    const target = shotToStage(phoneGeom(VOICE_LOW), IMG.rects["voice-4-review"].amount);
    const s = lerp(1, 0.2, fly);
    const n = text(L.front, "amount", rp(3_500_000), "big-num", { x: lerp(540, target.x + 150, fly), y: lerp(262, target.cy - 44, fly), w: 1000, opacity: appear * (1 - ep(t, E.toCard + 0.7, E.toCard + 0.95)), scale: s });
    set(n, { fontSize: "136px", textAlign: "center", color: mixHex(C.amberDeep, C.ink, fly) });
    // what the parser understood (real parser output)
    const chipsIn = ep(t, E.parsed, E.parsed + 0.5, ease.outQuint);
    const low = phoneGeom(VOICE_LOW);
    const tg = shotToStage(low, IMG.rects["voice-4-review"].type);
    const tc = shotToStage(low, IMG.rects["voice-4-review"].category);
    const td = shotToStage(low, IMG.rects["voice-4-review"].date);
    [
      ["Pemasukan", "pill--income", 205, tg],
      ["Gaji &amp; Honor", "pill--amber", 520, tc],
      ["28 Okt 2026", "pill--paper", 850, td],
    ].forEach(([lbl, cls, x0, to], i) => {
      const f = ep(t, E.toCard + 0.1 + i * 0.07, E.toCard + 0.85 + i * 0.07, ease.inOutCubic);
      const p = pill(`parsed${i}`, L.front, lbl, cls, lerp(x0, to.cx, f), lerp(440, to.cy, f) + (1 - chipsIn) * 30, chipsIn * (1 - ep(t, E.toCard + 0.75, E.toCard + 1.0)), lerp(1, 0.55, f));
      set(p, { fontSize: "34px", padding: "16px 24px" });
    });
  }
  void g;
}

/* ============================================================ S04 review & save */
function sceneReview(t, fx) {
  if (t < E.review - 0.1 || t > E.dash + 0.6) return;
  const R = IMG.rects["voice-4-review"];
  const settle = ep(t, E.review, E.review + 0.6, ease.inOutCubic);
  const aside = ep(t, E.ambigIn, E.ambigIn + 0.6, ease.inOutCubic) * (1 - ep(t, E.ambigPick + 0.75, E.saveTap - 0.05, ease.inOutCubic));
  const geo = { cx: lerp(540, 300, aside), cy: lerp(VOICE_LOW.cy, PHONE.cy, settle), w: lerp(VOICE_LOW.w, PHONE.w, settle) * lerp(1, 0.82, aside), rotY: aside * 10 };
  const saved = t >= E.saved;
  if (t >= E.dash + 0.2) return; // handed over to the dashboard phone (identical frame)
  // match cut on money: zoom into "+Rp 3.500.000", cut to the balance, zoom out
  const SA = IMG.rects["voice-5-saved"].amount;
  const BA = IMG.rects["dash-1-after-voice"].balance;
  const zin = ep(t, E.toDash, E.toDash + 0.45, ease.inCubic);
  const zout = ep(t, E.toDash + 0.5, E.dash + 0.2, ease.outCubic);
  const cut = ep(t, E.toDash + 0.42, E.toDash + 0.55);
  const g = phone(L.back, "phoneReview", {
    src: saved ? "voice-5-saved" : "voice-4-review",
    src2: saved ? "dash-1-after-voice" : "voice-5-saved",
    mix: saved ? cut : ep(t, E.saved - 0.15, E.saved),
    zoom: saved ? 1 + 1.4 * zin : 1,
    fx: (SA[0] + SA[2] / 2) / 1170,
    fy: (SA[1] + SA[3] / 2) / 2532,
    zoomB: saved ? 1 + 1.4 * (1 - zout) : 1,
    fxB: (BA[0] + BA[2] / 2) / 1170,
    fyB: (BA[1] + BA[3] / 2) / 2532,
    ...geo,
    marks: [
      ...["amount", "type", "category", "date"].map((key, i) => ({ type: "hl", rect: R[key], alpha: win(t, E.fields[i], E.fields[i] + 0.95, 0.2, 0.3) })),
      { type: "tap", rect: R.save, alpha: win(t, E.saveTap - 0.05, E.saveTap + 0.5, 0.05, 0.2), k: prog(t, E.saveTap - 0.05, E.saveTap + 0.5) },
    ],
  });
  kinetic(L.front, "periksa", ["Periksa", '<span class="accent">dulu.</span>'], t, { x: 540, y: 160, t0: E.review + 0.1, t1: E.ambigIn - 0.2, cls: "kin kin--word", stagger: 0.12 });
  // ambiguity: the real "pilih nominal" card
  const card = win(t, E.ambigIn, E.ambigPick + 0.85, 0.55, 0.45);
  if (card > 0) {
    const A = IMG.rects["ambig-1-choices"];
    const rect = [60, A.heard[1], 1050, A.choices[1] + A.choices[3] - A.heard[1] + 20];
    const x = lerp(1250, 760, ease.outQuint(prog(t, E.ambigIn, E.ambigIn + 0.6))) + ep(t, E.ambigPick + 0.4, E.ambigPick + 0.85, ease.inCubic) * 600;
    const c = crop(L.mid, "ambigCard", t >= E.ambigPick + 0.05 ? "ambig-2-picked" : "ambig-1-choices", rect, { x, y: 720, width: 520, opacity: card, rotY: -6 });
    label("ambigTitle", L.front, 'Nominal ambigu?<br><span class="accent">Pilih dulu.</span>', "display", x, 300, 560, card);
    set(el("ambigTitle", L.front, () => h("div")), { fontSize: "62px", textAlign: "center" });
    // tap on "Rp 2.500.000"
    const k = 520 / rect[2];
    const tx = x - 260 + (A.first[0] - rect[0] + A.first[2] / 2) * k;
    const ty = 720 - c.h / 2 + (A.first[1] - rect[1] + A.first[3] / 2) * k;
    const tk = prog(t, E.ambigPick - 0.05, E.ambigPick + 0.55);
    if (tk > 0 && tk < 1) {
      fx.save();
      fx.strokeStyle = `rgba(242,165,22,${1 - tk})`;
      fx.lineWidth = 5;
      fx.beginPath();
      fx.arc(tx, ty, 14 + tk * 60, 0, Math.PI * 2);
      fx.stroke();
      fx.fillStyle = `rgba(14,21,51,${0.18 * (1 - tk)})`;
      fx.fill();
      fx.restore();
    }
  }
  // saved: a small, restrained burst of amber sparks from the amount
  if (saved && t < E.saved + 1.1) {
    const S = shotToStage(g, IMG.rects["voice-5-saved"].amount);
    const r = rng(3);
    const k = prog(t, E.saved, E.saved + 1.0);
    for (let i = 0; i < 36; i++) {
      const ang = -Math.PI / 2 + (r() - 0.5) * Math.PI * 1.6;
      const d = ease.outCubic(k) * (80 + r() * 160);
      fx.fillStyle = i % 2 ? `rgba(242,165,22,${1 - k})` : `rgba(20,160,124,${1 - k})`;
      fx.beginPath();
      fx.arc(S.cx + Math.cos(ang) * d, S.cy + Math.sin(ang) * d + k * k * 40, 3 + r() * 3, 0, Math.PI * 2);
      fx.fill();
    }
  }
}

/* ============================================================ S05 dashboard (six chapters) */
const CHAPTER_SHOTS = ["dash-1-after-voice", "dash-2-suara", "dash-3-arus", "dash-4-kategori", "dash-5-tabungan", "dash-6-menu"];
const CHAPTER_LABELS = ["Ringkasan", "Suara", "Arus", "Analitik", "Tabungan", "Menu"];
function sceneDash(t) {
  if (t < E.dash + 0.2 || t > E.bars + 0.3) return;
  let idx = 0;
  E.chapters.forEach((c, i) => {
    if (t >= c - 0.25) idx = i;
  });
  const c = E.chapters[idx];
  const k = idx === 0 ? 1 : ep(t, c - 0.25, c + 0.3, ease.inOutCubic);
  const prev = CHAPTER_SHOTS[Math.max(0, idx - 1)];
  const cur = CHAPTER_SHOTS[idx];
  const sh = phoneGeom(PHONE).sh;
  const out = ep(t, E.toFlow, E.toFlow + 0.8, ease.inOutCubic);
  phone(L.back, "phoneDash", {
    src: idx === 0 ? cur : prev,
    src2: idx === 0 ? undefined : cur,
    mix: k,
    slideA: idx === 0 ? 0 : -k * sh * 0.28,
    slideB: idx === 0 ? 0 : (1 - k) * sh * 0.28,
    cx: 540,
    cy: lerp(PHONE.cy, 760, out),
    w: PHONE.w,
    scale: lerp(1, 0.32, out),
    opacity: 1 - ep(t, E.toFlow + 0.45, E.toFlow + 0.85),
    marks: [{ type: "hl", rect: IMG.rects["dash-1-after-voice"].balance, alpha: idx === 0 ? win(t, E.dash, E.dash + 1.4, 0.2, 0.35) : 0 }],
  });
  // +3.500.000 lands in the balance
  const land = ep(t, E.dash + 0.25, E.dash + 0.95, ease.inOutCubic);
  if (t < E.dash + 1.3) {
    const bal = shotToStage(phoneGeom(PHONE), IMG.rects["dash-1-after-voice"].balance);
    pill("plusIn", L.front, "+Rp3.500.000", "pill--income", lerp(540, bal.cx, land), lerp(250, bal.cy - 70, land), (1 - ep(t, E.dash + 0.85, E.dash + 1.25)) * ep(t, E.dash, E.dash + 0.2), lerp(1.2, 0.85, land));
  }
  kinetic(L.front, "pahami", ["Pahami", '<span class="accent">uangmu.</span>'], t, { x: 540, y: 160, t0: E.dash + 0.1, t1: E.chapters[1] - 0.45, cls: "kin kin--word", stagger: 0.12 });
  // chapter rail: the six real chapter names, active one follows the story
  const railIn = ep(t, E.chapters[1] - 0.35, E.chapters[1] + 0.2, ease.outQuint) * (1 - out);
  const rail = el("rail", L.front, () => {
    const d = h("div", "chip-rail");
    d.innerHTML = CHAPTER_LABELS.map((l) => `<span>${l}</span>`).join("");
    return d;
  });
  place(rail, { x: 540, y: 200 + (1 - railIn) * 30, w: 1040, hgt: 60, opacity: railIn });
  rail.querySelectorAll("span").forEach((s, i) => s.classList.toggle("on", i === idx));
}

/* ============================================================ S06 flow & categories (charts from data) */
const CAT_ROWS = () => DATA.categories.slice(0, 6);
function sceneFlow(t, fx) {
  if (t < E.toFlow + 0.2 || t > E.history + 0.4) return;
  const { income, expense } = DATA.october;
  const head = win(t, E.toFlow + 0.5, E.toCategories + 0.1, 0.5, 0.35);
  label("flowK", L.front, "Arus Oktober 2026", "kicker", 540, 190, 1000, head, {});
  set(el("flowK", L.front, () => h("div")), { textAlign: "center" });
  label("flowT", L.front, 'Masuk dan <span class="accent">keluar</span><br>bulan ini.', "display", 540, 250, 1000, head);
  set(el("flowT", L.front, () => h("div")), { fontSize: "86px", textAlign: "center" });
  const head2 = win(t, E.toCategories, E.toSearch + 0.2, 0.5, 0.35);
  label("catK", L.front, "Pengeluaran Oktober", "kicker", 540, 190, 1000, head2);
  set(el("catK", L.front, () => h("div")), { textAlign: "center" });
  label("catT", L.front, 'Ke mana <span class="accent">uangmu pergi?</span>', "display", 540, 250, 1000, head2);
  set(el("catT", L.front, () => h("div")), { fontSize: "80px", textAlign: "center" });

  const base = 1190;
  const maxH = 560;
  const grow = ease.outQuint(prog(t, E.bars, E.bars + 1.3));
  const split = ep(t, E.toCategories, E.toCategories + 0.7, ease.inOutCubic);
  const toRows = ep(t, E.toCategories + 0.55, E.donut - 0.1, ease.inOutCubic);
  const toDonut = ep(t, E.donut, E.donut + 0.85, ease.inOutCubic);
  const toPill = ep(t, E.toSearch, E.toSearch + 0.7, ease.inOutCubic);
  const hIn = (income / income) * maxH * grow;
  const hOut = (expense / income) * maxH * grow;
  const fade = (1 - split) * ep(t, E.bars, E.bars + 0.35);
  // income bar
  if (fade > 0) {
    fx.save();
    fx.globalAlpha = fade;
    const gi = fx.createLinearGradient(0, base - hIn, 0, base);
    gi.addColorStop(0, "#2cc79a");
    gi.addColorStop(1, C.income);
    fx.fillStyle = gi;
    fx.shadowColor = "rgba(10,117,89,0.35)";
    fx.shadowBlur = 40;
    fx.shadowOffsetY = 18;
    roundRect(fx, 250, base - hIn, 200, hIn, 26);
    fx.fill();
    fx.restore();
    labelFlow("inL", "Pemasukan", rp(Math.round((income * grow) / 1000) * 1000), C.income, 350, base + 26, fade);
  }
  labelFlow("outL", "Pengeluaran", rp(Math.round((expense * grow) / 1000) * 1000), C.expense, 730, base + 26, fade);
  if (fade > 0) {
    fx.save();
    fx.globalAlpha = fade;
    fx.strokeStyle = "rgba(14,21,51,0.18)";
    fx.lineWidth = 3;
    fx.beginPath();
    fx.moveTo(180, base + 1.5);
    fx.lineTo(900, base + 1.5);
    fx.stroke();
    fx.restore();
  }
  // money moves: green flows in, coral flows out
  const flowA = win(t, E.bars + 0.4, E.toCategories + 0.2, 0.4, 0.4);
  if (flowA > 0) {
    for (let i = 0; i < 26; i++) {
      const ph = (t * 0.55 + i / 26) % 1;
      fx.fillStyle = `rgba(20,160,124,${flowA * Math.sin(ph * Math.PI)})`;
      fx.beginPath();
      fx.arc(lerp(-20, 350, ph), base - hIn * 0.5 + Math.sin(ph * 6 + i) * 90 * (1 - ph), 6, 0, Math.PI * 2);
      fx.fill();
      fx.fillStyle = `rgba(226,86,75,${flowA * Math.sin(ph * Math.PI)})`;
      fx.beginPath();
      fx.arc(lerp(730, 1100, ph), base - hOut * 0.5 + Math.sin(ph * 6 + i * 1.3) * 70 * ph, 6, 0, Math.PI * 2);
      fx.fill();
    }
  }
  const net = win(t, E.bars + 1.4, E.toCategories + 0.1, 0.4, 0.3);
  pill("netPill", L.front, `Selisih Oktober&nbsp;&nbsp;<b>${rp(income - expense)}</b>`, "pill--paper", 540, 1338, net);
  // expense bar → category segments → ranked rows → donut → search pill
  const rows = CAT_ROWS();
  const totalOut = rows.reduce((s, r) => s + r.amount, 0) + DATA.categories.slice(6).reduce((s, r) => s + r.amount, 0);
  let acc = 0;
  let angAcc = -Math.PI / 2;
  const donut = { x: 540, y: 690, r: 215, w: 66 };
  rows.forEach((row, i) => {
    const share = row.amount / totalOut;
    // stacked segment inside the expense bar
    const segH = hOut * share;
    const segY = base - acc - segH;
    acc += segH;
    // ranked row
    const rowY = 520 + i * 100;
    const rowW = 760 * (row.amount / rows[0].amount);
    // donut arc
    const a0 = angAcc;
    const a1 = angAcc + share * Math.PI * 2;
    angAcc = a1;
    const N = 28;
    const pts = [];
    for (let j = 0; j <= N; j++) {
      const u = j / N;
      // A: vertical segment (bar) centre line, B: horizontal row, C: arc, D: collapsed to the search pill
      const ax = 730;
      const ay = lerp(segY + segH, segY, u);
      const bx = 160 + rowW * u;
      const by = rowY;
      const ang = lerp(a0, a1, u);
      const cx2 = donut.x + Math.cos(ang) * donut.r;
      const cy2 = donut.y + Math.sin(ang) * donut.r;
      const dx = 345 + 390 * ((i + u) / rows.length);
      const dy = 681 + 30;
      let x = lerp(ax, bx, toRows);
      let y = lerp(ay, by, toRows);
      x = lerp(x, cx2, toDonut);
      y = lerp(y, cy2, toDonut);
      x = lerp(x, dx, toPill);
      y = lerp(y, dy, toPill);
      pts.push([x, y]);
    }
    const lw = lerp(lerp(200, 44, toRows), donut.w, toDonut) * lerp(1, 0.6, toPill);
    if (split > 0 || toRows > 0) {
      fx.save();
      fx.globalAlpha = (split > 0 ? 1 : 0) * (1 - ep(t, E.toSearch + 0.45, E.toSearch + 0.75));
      fx.strokeStyle = row.color;
      fx.lineWidth = lw;
      fx.lineCap = toRows > 0.5 && toDonut < 0.5 ? "round" : "butt";
      fx.beginPath();
      pts.forEach(([x, y], j) => (j ? fx.lineTo(x, y) : fx.moveTo(x, y)));
      fx.stroke();
      fx.restore();
    } else {
      const ge = fx.createLinearGradient(0, base - hOut, 0, base);
      ge.addColorStop(0, "#f07a6f");
      ge.addColorStop(1, C.expense);
      fx.save();
      fx.globalAlpha = ep(t, E.bars, E.bars + 0.35);
      fx.fillStyle = ge;
      fx.shadowColor = "rgba(190,52,58,0.3)";
      fx.shadowBlur = 40;
      fx.shadowOffsetY = 18;
      roundRect(fx, 630, base - hOut, 200, hOut, 26);
      fx.fill();
      fx.restore();
    }
    // row labels
    const lbA = win(t, E.toCategories + 0.9, E.donut + 0.2, 0.35, 0.3);
    label(`row${i}`, L.front, `<b>${row.label}</b><span style="float:right">${rp(row.amount)} · ${Math.round(row.share * 100)}%</span>`, "label", 540, rowY - 66, 760, lbA);
    set(el(`row${i}`, L.front, () => h("div")), { color: C.ink, fontSize: "30px" });
  });
  // donut centre
  const dc = win(t, E.donut + 0.5, E.toSearch + 0.1, 0.35, 0.3);
  label("donutC", L.front, `<div class="big-num" style="font-size:52px;color:${C.expense}">−${rp(totalOut)}</div><div class="label" style="margin-top:8px">pengeluaran Oktober</div>`, "", 540, donut.y - 60, 600, dc);
  set(el("donutC", L.front, () => h("div")), { textAlign: "center" });
  // the real insight card from the dashboard
  const ins = win(t, E.insight, E.toSearch + 0.15, 0.55, 0.35);
  if (ins > 0) crop(L.mid, "insight", "dash-4-wawasan", IMG.rects["dash-4-wawasan"].card, { x: 540, y: 1180 + (1 - ease.outQuint(prog(t, E.insight, E.insight + 0.6))) * 80, width: 600, opacity: ins });
}
function labelFlow(id, name, value, color, x, y, opacity) {
  label(id, L.front, `<div class="label">${name}</div><div class="big-num" style="font-size:54px;color:${color};margin-top:6px">${value}</div>`, "", x, y, 420, opacity);
  set(el(id, L.front, () => h("div")), { textAlign: "center" });
}

/* ============================================================ S07 history */
function sceneHistory(t) {
  if (t < E.history - 0.15 || t > E.analytics + 0.5) return;
  const seq = [
    [E.history, "history-1-list"],
    [E.searched, "history-2-search"],
    [E.filtered, "history-3-filter"],
    [E.edit, "history-4-edit"],
    [E.del, "history-5-delete"],
  ];
  let i = 0;
  seq.forEach(([at], j) => {
    if (t >= at - 0.2) i = j;
  });
  const k = i === 0 ? 1 : ep(t, seq[i][0] - 0.2, seq[i][0] + 0.15);
  const sheet = i >= 3 && i === 3;
  const sh = phoneGeom(PHONE).sh;
  const zoom = 1 + 0.32 * win(t, E.typing - 0.4, E.chips + 0.3, 0.45, 0.45);
  const out = ep(t, E.toChart, E.toChart + 0.7, ease.inOutCubic);
  const geo = { cx: 540, cy: lerp(PHONE.cy, 640, out), w: lerp(PHONE.w, 380, out) };
  const g = phone(L.back, "phoneHistory", {
    src: seq[Math.max(0, i - 1)][1],
    src2: i === 0 ? undefined : seq[i][1],
    mix: k,
    slideB: sheet ? (1 - k) * sh * 0.25 : 0,
    zoom,
    fx: 0.5,
    fy: 0.3,
    ...geo,
    opacity: ep(t, E.history - 0.15, E.history + 0.2) * (1 - ep(t, E.toChart + 0.45, E.toChart + 0.75)),
    marks: [{ type: "hl", rect: IMG.rects["history-1-list"].search, alpha: win(t, E.history - 0.05, E.searched + 0.4, 0.2, 0.3) }],
  });
  // header builds word by word with each action
  kinetic(L.front, "csu", ["Cari ·", "saring ·", '<span class="accent">ubah.</span>'], t, { x: 540, y: 165, t0: E.typing - 0.2, t1: E.toChart - 0.3, cls: "kin kin--word", stagger: 0.9, dur: 0.5 });
  set(el("csu", L.front, () => h("div")), { fontSize: "84px" });
  // search field → filter chips that land on the real Kategori / Periode fields
  if (t > E.chips - 0.1 && t < E.filtered + 0.5) {
    const from = shotToStage(phoneGeom(PHONE), IMG.rects["history-1-list"].search, { zoom: 1.32, fx: 0.5, fy: 0.3 });
    const R3 = IMG.rects["history-3-filter"];
    [["Makanan &amp; Minuman", R3.cat], ["Bulan ini", R3.period]].forEach(([lbl, rect], j) => {
      const to = shotToStage(phoneGeom(PHONE), rect);
      const f = ep(t, E.chips + j * 0.1, E.filtered + j * 0.1, ease.inOutCubic);
      const pop = ease.outBack(prog(t, E.chips + j * 0.1, E.chips + 0.35 + j * 0.1), 2);
      pill(`fchip${j}`, L.front, lbl, "pill--amber", lerp(from.cx + (j ? 230 : -170), to.cx, f), lerp(from.cy - (j ? 40 : 110), to.cy, f), pop * (1 - ep(t, E.filtered + 0.1, E.filtered + 0.45)), lerp(1, 0.62, f));
    });
  }
  void g;
}

/* ============================================================ S08 analytics */
function monthly(n) {
  return DATA.series12.slice(-n);
}
function sceneAnalytics(t, fx) {
  if (t < E.toChart + 0.2 || t > E.ring + 0.5) return;
  const rIdx = t < E.ranges[1] - 0.15 ? 0 : t < E.ranges[2] - 0.15 ? 1 : 2;
  const shots = ["analytics-3", "analytics-6", "analytics-12"];
  const cats = t >= E.cats - 0.2;
  const prevShot = cats ? shots[2] : shots[Math.max(0, rIdx - 1)];
  const curShot = cats ? "analytics-cats" : shots[rIdx];
  const at = cats ? E.cats : E.ranges[rIdx];
  const k = rIdx === 0 && !cats ? 1 : ep(t, at - 0.15, at + 0.15);
  const geo = { cx: 540, cy: 625, w: 360 };
  const toRing = ep(t, E.toRing, E.toRing + 0.65, ease.inOutCubic);
  const R = IMG.rects["analytics-3"];
  const g = phone(L.back, "phoneAnalytics", {
    src: rIdx === 0 && !cats ? curShot : prevShot,
    src2: rIdx === 0 && !cats ? undefined : curShot,
    mix: k,
    ...geo,
    opacity: ep(t, E.analytics - 0.2, E.analytics + 0.25) * (1 - toRing),
    marks: [
      { type: "hl", rect: R.range, alpha: win(t, E.ranges[0] - 0.1, E.cats - 0.3, 0.25, 0.3) },
      ...E.ranges.map((r, i) => {
        const [x, y, w, hh] = R.range;
        return { type: "tap", rect: [x + (w * (2 * i + 1)) / 6 - 40, y + hh / 2 - 40, 80, 80], alpha: win(t, r - 0.05, r + 0.5, 0.05, 0.2), k: prog(t, r - 0.05, r + 0.5) };
      }),
    ],
  });
  kinetic(L.front, "range", ["3 ·", "6 ·", '<span class="accent">12 bulan</span>'], t, { x: 540, y: 125, t0: E.ranges[0], t1: E.toRing - 0.2, cls: "kin kin--word", stagger: 2.0, dur: 0.5 });
  set(el("range", L.front, () => h("div")), { fontSize: "92px" });
  // monthly chart from the same data: 3 → 6 → 12 months
  const nTarget = [3, 6, 12][rIdx];
  const nPrev = [3, 3, 6][rIdx];
  const kk = rIdx === 0 ? 1 : ep(t, E.ranges[rIdx] - 0.05, E.ranges[rIdx] + 0.7, ease.inOutCubic);
  const n = lerp(nPrev, nTarget, kk);
  const series = monthly(12);
  const max = Math.max(...series.map((m) => Math.max(m.income, m.expense)));
  const left = 110;
  const right = 970;
  const base = 1310;
  const top = 1090;
  const vis = ep(t, E.analytics, E.analytics + 0.6) * (1 - ep(t, E.toRing + 0.2, E.toRing + 0.6));
  if (vis <= 0) return;
  fx.save();
  fx.globalAlpha = vis;
  fx.fillStyle = "rgba(255,253,248,0.82)";
  roundRect(fx, left - 40, top - 40, right - left + 80, base - top + 100, 34);
  fx.fill();
  fx.strokeStyle = "#e6dbc6";
  fx.lineWidth = 2;
  fx.stroke();
  const slot = (right - left) / n;
  series.forEach((m, i) => {
    const pos = i - (12 - n); // position from the left within the visible window
    if (pos < -1) return;
    const alpha = clamp(pos + 1);
    const x = left + slot * (pos + 0.5);
    const bw = Math.min(46, slot * 0.32);
    const hi = ((base - top) * m.income) / max;
    const he = ((base - top) * m.expense) / max;
    fx.globalAlpha = vis * alpha;
    fx.fillStyle = C.incomeFill;
    roundRect(fx, x - bw - 3, base - hi, bw, hi, Math.min(10, bw / 2));
    fx.fill();
    fx.fillStyle = C.expenseFill;
    roundRect(fx, x + 3, base - he, bw, he, Math.min(10, bw / 2));
    fx.fill();
    fx.fillStyle = "#5f6686";
    fx.font = '800 22px "Manrope Variable"';
    fx.textAlign = "center";
    fx.fillText(m.label.split(" ")[0], x, base + 34);
  });
  fx.restore();
  void g;
}

/* ============================================================ S09 savings */
function ringDraw(ctx, x, y, r, w, p, alpha, track = "rgba(14,21,51,0.1)") {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = "round";
  ctx.lineWidth = w;
  ctx.strokeStyle = track;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  if (p > 0.001) {
    const g = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
    g.addColorStop(0, "#f7b336");
    g.addColorStop(1, "#dd8b00");
    ctx.strokeStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}
function sceneSavings(t, M, fx) {
  if (t < E.toRing || t > E.chat + 0.6) return;
  const goal = DATA.laptop;
  const p0 = goal.current_amount / goal.target_amount;
  const p1 = (goal.current_amount + DATA.deposit) / goal.target_amount;
  // the October bar curls into the progress ring
  const form = ep(t, E.toRing + 0.1, E.ring + 0.3, ease.inOutCubic);
  const fill = ease.outCubic(prog(t, E.ring + 0.1, E.ring + 1.3));
  const toCard = ep(t, E.savingsPhone, E.savingsPhone + 0.85, ease.inOutCubic);
  const target = shotToStage(phoneGeom(PHONE), IMG.rects["savings-1-list"].ring);
  const cx = lerp(lerp(930, 540, form), target.cx, toCard);
  const cy = lerp(lerp(1220, 640, form), target.cy, toCard);
  const r = lerp(lerp(40, 210, form), target.w * 0.42, toCard);
  const ringA = (1 - ep(t, E.savingsPhone + 0.95, E.savingsPhone + 1.2)) * ep(t, E.toRing, E.toRing + 0.3);
  ringDraw(fx, cx, cy, r, lerp(lerp(12, 44, form), 8, toCard), p0 * fill, ringA);
  const lab = ringA * (1 - ep(t, E.savingsPhone - 0.15, E.savingsPhone + 0.25));
  label("ringPct", L.front, `${Math.round(p0 * fill * 100)}%`, "big-num", cx, cy - 78, 400, lab * ep(t, E.ring, E.ring + 0.3));
  set(el("ringPct", L.front, () => h("div")), { fontSize: "132px", textAlign: "center", color: C.ink });
  label("ringName", L.front, goal.name, "display", 540, 330, 900, lab * ep(t, E.ring, E.ring + 0.4));
  set(el("ringName", L.front, () => h("div")), { fontSize: "70px", textAlign: "center" });
  label("ringAmt", L.front, `${rp(Math.round((goal.current_amount * fill) / 1000) * 1000)} <span style="color:#5f6686">/ ${rp(goal.target_amount)}</span>`, "label", 540, 880, 900, lab * ep(t, E.ring + 0.2, E.ring + 0.6));
  set(el("ringAmt", L.front, () => h("div")), { fontSize: "44px", textAlign: "center", color: C.ink });
  kinetic(L.front, "tabung", ["Sedikit", "demi", '<span class="accent">sedikit.</span>'], t, { x: 540, y: 165, t0: E.ring + 0.2, t1: E.savingsPhone + 0.1, cls: "kin kin--word", stagger: 0.14 });
  set(el("tabung", L.front, () => h("div")), { fontSize: "84px" });
  // the real savings screen
  if (t >= E.savingsPhone) {
    const up = ease.outQuint(prog(t, E.savingsPhone, E.savingsPhone + 0.9));
    const dep = t >= E.deposit - 0.15;
    const sh = phoneGeom(PHONE).sh;
    const out = ep(t, E.toChat, E.toChat + 0.7, ease.inOutCubic);
    phone(L.back, "phoneSavings", {
      src: "savings-1-list",
      src2: dep ? "savings-2-deposit" : undefined,
      mix: ep(t, E.deposit - 0.15, E.deposit + 0.2),
      slideB: (1 - ep(t, E.deposit - 0.15, E.deposit + 0.35, ease.outCubic)) * sh * 0.3,
      cx: 540,
      cy: lerp(1900, PHONE.cy, up),
      w: PHONE.w,
      scale: lerp(1, 0.4, out),
      opacity: 1 - ep(t, E.toChat + 0.35, E.toChat + 0.7),
      marks: [{ type: "hl", rect: IMG.rects["savings-1-list"].card, alpha: win(t, E.savingsPhone + 1.0, E.deposit - 0.2, 0.3, 0.3) }],
    });
    // after the deposit: 40% → 45% (same arithmetic the app uses)
    const grow = ep(t, E.ringGrow, E.ringGrow + 1.1, ease.inOutCubic);
    const gA = win(t, E.ringGrow - 0.3, E.toChat + 0.2, 0.35, 0.35);
    if (gA > 0) {
      ringDraw(fx, 205, 222, 52, 15, lerp(p0, p1, grow), gA);
      const amt = Math.round(lerp(goal.current_amount, goal.current_amount + DATA.deposit, grow) / 1000) * 1000;
      label("growTxt", L.front, `<div class="label">${goal.name} · setor ${rp(DATA.deposit)}</div><div class="big-num" style="font-size:56px;color:${C.ink}">${Math.round(lerp(p0, p1, grow) * 100)}% · ${rp(amt)}</div>`, "", 655, 170, 730, gA);
      set(el("growTxt", L.front, () => h("div")), { textAlign: "left" });
    }
    // MAUNG cheers
    const mi = ep(t, E.cheer - 0.35, E.cheer + 0.25, ease.outCubic);
    const mo = ep(t, E.toChat - 0.2, E.toChat + 0.35, ease.inCubic);
    if (mi > 0 && mo < 1) {
      Object.assign(M, {
        visible: true,
        opacity: mi * (1 - mo),
        x: lerp(1250, 905, mi) + mo * 340,
        feetY: 1345,
        height: 460,
        yaw: -0.45,
        pose: { cheer: 1 },
        expression: "happy",
        lookX: 540,
        lookY: 700,
        hop: E.cheer + 0.15,
      });
    }
  }
}

/* ============================================================ S10 assistant */
function sceneChat(t) {
  if (t < E.toChat + 0.2 || t > E.settings + 0.5) return;
  const R = IMG.rects["assistant-1-answer"];
  const two = t >= E.balanceQ - 0.15;
  const sh = phoneGeom(PHONE).sh;
  const out = ep(t, E.toSettings, E.toSettings + 0.7, ease.inOutCubic);
  const g = phone(L.back, "phoneChat", {
    src: "assistant-1-answer",
    src2: two ? "assistant-2-balance" : undefined,
    mix: ep(t, E.balanceQ - 0.15, E.balanceQ + 0.25),
    slideB: (1 - ep(t, E.balanceQ - 0.15, E.balanceQ + 0.3, ease.outCubic)) * sh * 0.08,
    cx: 540,
    cy: PHONE.cy,
    w: PHONE.w,
    scale: lerp(1, 0.94, out),
    opacity: ep(t, E.chat - 0.2, E.chat + 0.25) * (1 - ep(t, E.toSettings + 0.2, E.toSettings + 0.7)),
    marks: [
      { type: "hl", rect: R.question, alpha: win(t, E.question + 0.55, E.answer + 0.2, 0.2, 0.3) },
      { type: "hl", rect: R.answer, alpha: win(t, E.answer, E.balanceQ - 0.3, 0.25, 0.3) },
    ],
  });
  // the question flies from the top into the real chat
  const qIn = ease.outBack(prog(t, E.question - 0.15, E.question + 0.3), 1.3);
  const qFly = ep(t, E.question + 0.3, E.question + 0.9, ease.inOutCubic);
  const qTo = shotToStage(g, R.question);
  if (qFly < 1) {
    const n = text(L.front, "qBubble", "Berapa pengeluaran makan minggu ini?", "bubble bubble--user", { x: lerp(540, qTo.cx, qFly), y: lerp(170, qTo.y - 40, qFly), w: 820, scale: lerp(clamp(qIn, 0, 1.2), 0.5, qFly), opacity: clamp(qIn) * (1 - ep(t, E.question + 0.75, E.question + 0.95)) });
    set(n, { textAlign: "center" });
  }
  // the computed answer, big
  const aIn = win(t, E.answer, E.balanceQ - 0.15, 0.45, 0.3);
  label("ans1", L.front, `<div class="big-num" style="font-size:96px;color:${C.amberInk}">${rp(DATA.weekFood)}</div><div class="label" style="font-size:32px;margin-top:0">Makanan &amp; Minuman · minggu ini</div>`, "", 540, 120 + (1 - aIn) * 30, 900, aIn);
  set(el("ans1", L.front, () => h("div")), { textAlign: "center" });
  const bIn = win(t, E.balanceQ + 0.1, E.toSettings + 0.3, 0.45, 0.35);
  label("ans2", L.front, `<div class="big-num" style="font-size:96px;color:${C.ink}">${rp(DATA.balanceAfter)}</div><div class="label" style="font-size:32px;margin-top:0">saldo seluruh catatan</div>`, "", 540, 120 + (1 - bIn) * 30, 900, bIn);
  set(el("ans2", L.front, () => h("div")), { textAlign: "center" });
}

/* ============================================================ S11 appearance */
function sceneTheme(t) {
  if (t < E.toSettings + 0.2 || t > E.cta + 0.4) return;
  const R2 = IMG.rects["settings-2-light"].theme;
  const dark = t >= E.themeFlip;
  const dash = t >= E.themeFlip + 0.6;
  const zoom = lerp(1.25, 1, ep(t, E.themeFlip + 0.6, E.themeFlip + 1.1, ease.inOutCubic));
  const fold = ep(t, E.toBrand, E.toBrand + 0.75, ease.inOutCubic);
  const geo = { cx: 540, cy: lerp(PHONE.cy, 470, fold), w: PHONE.w, scale: lerp(1, 0.08, fold), rotY: fold * 70 };
  const g = phone(L.back, "phoneTheme", {
    src: dash ? "settings-3-dark" : dark ? "settings-2-light" : "settings-2-light",
    src2: dash ? "dash-1-ringkasan-dark" : dark ? "settings-3-dark" : undefined,
    mix: dash ? ep(t, E.themeFlip + 0.6, E.themeFlip + 0.95) : ep(t, E.themeFlip, E.themeFlip + 0.2),
    zoom,
    fx: 0.5,
    fy: 0.11,
    ...geo,
    opacity: ep(t, E.settings - 0.25, E.settings + 0.2) * (1 - ep(t, E.toBrand + 0.45, E.toBrand + 0.75)),
    shadow: "0 40px 90px -30px rgba(0,0,0,.6)",
    marks: [{ type: "tap", rect: [R2[0] + R2[2] * 0.75 - 40, R2[1] + R2[3] / 2 - 40, 80, 80], alpha: win(t, E.themeFlip - 0.25, E.themeFlip + 0.35, 0.05, 0.2), k: prog(t, E.themeFlip - 0.25, E.themeFlip + 0.35) }],
  });
  // where the night starts spreading from
  const tap = shotToStage(g, [R2[0] + R2[2] * 0.75, R2[1] + R2[3] / 2, 1, 1], { zoom: 1.25, fx: 0.5, fy: 0.11 });
  themeTap.x = tap.x;
  themeTap.y = tap.y;
  kinetic(L.front, "terang", ["Terang", "atau", '<span class="accent accent--night">gelap.</span>'], t, { x: 540, y: 160, t0: E.settings + 0.05, t1: E.toBrand - 0.1, cls: `kin kin--word ${dark ? "kin--night" : ""}`, stagger: 0.12 });
  const kn = el("terang", L.front, () => h("div"));
  set(kn, { fontSize: "88px", color: mixHex(C.ink, C.ivory, ep(t, E.themeFlip + 0.1, E.themeFlip + 0.6)) });
}

/* ============================================================ S12 call to action */
function sceneCTA(t, M, fx) {
  if (t < E.toBrand) return;
  // brand ring that the phone folded into; it stays behind MAUNG
  const ringK = ep(t, E.toBrand + 0.2, E.cta + 0.4, ease.inOutCubic);
  fx.save();
  fx.globalAlpha = ringK * 0.9;
  fx.strokeStyle = "rgba(242,165,22,0.85)";
  fx.lineWidth = 8;
  fx.beginPath();
  fx.arc(540, 470, lerp(30, 250, ringK) + Math.sin(t * 2.2) * 4, -Math.PI / 2, -Math.PI / 2 + ringK * Math.PI * 2);
  fx.stroke();
  const glow = fx.createRadialGradient(540, 470, 0, 540, 470, 300);
  glow.addColorStop(0, `rgba(242,165,22,${0.18 * ringK})`);
  glow.addColorStop(1, "rgba(242,165,22,0)");
  fx.fillStyle = glow;
  fx.fillRect(200, 130, 680, 680);
  fx.restore();
  if (t < E.cta - 0.1) return;
  // MAUNG greets the viewer
  const rise = ease.outBack(prog(t, E.cta, E.cta + 0.9), 1.0);
  Object.assign(M, {
    visible: true,
    opacity: ep(t, E.cta, E.cta + 0.4),
    x: 540,
    feetY: lerp(860, 735, rise),
    height: 540,
    yaw: 0,
    pose: t < E.subline + 1.4 ? { wave: 1 } : {},
    expression: "happy",
    lookX: 540,
    lookY: 640,
    hop: E.headline + 0.5,
  });
  kinetic(L.front, "yuk", ["Yuk,", "kenalan", "sama", '<span class="accent accent--night">SI-MAUNG</span>'], t, { x: 540, y: 765, t0: E.headline, cls: "kin kin--word kin--night", stagger: 0.12 });
  set(el("yuk", L.front, () => h("div")), { fontSize: "60px" });
  kinetic(L.front, "catat", ["Catat uangmu.", "Pahami kebiasaanmu."], t, { x: 540, y: 860, t0: E.subline, cls: "kin-sub", stagger: 0.35 });
  set(el("catat", L.front, () => h("div")), { color: "#cdd1e8", fontSize: "42px" });
  // QR: polished entrance, then completely static and unobstructed from E.qrStatic
  const q = ease.outCubic(prog(t, E.cta, E.qrStatic));
  const card = el("qrCard", L.front, () => {
    const d = h("div", "qr-card");
    d.innerHTML = `<img alt="" width="444" height="444">`;
    return d;
  });
  const img = card.firstChild;
  if (!img.__set) {
    img.src = IMG.qr.src;
    img.__set = true;
  }
  // 444 px QR (12 px per module) shown 1:1 on a 460 px card at integer coordinates
  place(card, { x: 540, y: 1180, w: 460, hgt: 460, scale: t >= E.qrStatic ? 1 : lerp(0.88, 1, q), opacity: t >= E.qrStatic ? 1 : q });
  const urlA = t >= E.qrStatic + 0.3 ? 1 : ep(t, E.cta + 0.2, E.qrStatic + 0.3);
  label("url", L.front, "<small>Mulai di</small>si-maung.vercel.app", "url", 540, 1440, 1000, urlA);
  void fx;
}

/* ============================================================ subtitles */
let SUBS = [];
export function setSubtitles(s) {
  SUBS = s;
}
function subtitles(t) {
  if (t < 4.9 || t >= E.cta - 0.05) return; // S01 and S12 show the same words on screen
  const cue = SUBS.find((c) => t >= c.start && t < c.end + 0.05);
  if (!cue) return;
  const a = Math.min(prog(t, cue.start, cue.start + 0.12), 1 - prog(t, cue.end - 0.08, cue.end + 0.05));
  const n = el("sub", L.subs, () => h("div", "subtitle"));
  if (n.__txt !== cue.text) {
    n.innerHTML = `<span>${cue.text.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</span>`;
    n.__txt = cue.text;
  }
  place(n, { x: 0, y: 1405, w: 0, opacity: a });
  set(n, { width: "1080px", transform: "translate3d(0,1405px,0)" });
}

/* ============================================================ frame */
export function renderScenes(t, ctx) {
  const M = { visible: false };
  background(ctx.bg, t);
  sceneHook(t, ctx.fx);
  sceneMeet(t, M);
  sceneVoice(t, M, ctx.bg, ctx.fx);
  sceneReview(t, ctx.fx);
  sceneDash(t);
  sceneFlow(t, ctx.fx);
  sceneHistory(t);
  sceneAnalytics(t, ctx.fx);
  sceneSavings(t, M, ctx.fx);
  sceneChat(t);
  sceneTheme(t);
  sceneCTA(t, M, ctx.fx);
  subtitles(t);
  M.night = nightAt(t);
  return M;
}
