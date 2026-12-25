/**
 * “SI-MAUNG kini hadir di Android” — 30-second update film. Same night stage,
 * phone, cards and MAUNG as the product reel; every screen is the real Android
 * app (scripts/capture-android.mjs, fictional demo data). No narration: type,
 * picture, the original score and a few effects carry it.
 *
 * Every value is a pure function of t (also called for motion-blur sub-frames
 * with dom=false); the main pass drives the DOM type and registers QA boxes.
 */
import { B, EVENTS as E, HEADLINES } from "../timeline-android.js";
import { IMG, clamp, ease, el, ep, h, headline, lerp, place, prog, regBox, set, tag, text, win } from "./core.js";
import { makeCard, makePhone, makeSprite, ringTexture, SHOT } from "./engine3d.js";
import { background as nightStage } from "./film.js";

export const background = nightStage;

/* ================================================================ real-UI geometry (screenshot px, 1170×2532) */
const R = {
  popupCard: [48, 1800, 1074, 684],
  popupCta: [387, 2289, 587, 132],
  mic: [450, 661, 270, 270],
  transcript: [194, 1061, 782, 175],
  heard: [56, 500, 1058, 300],
  amount: [56, 1160, 1058, 154],
  category: [56, 1717, 1058, 143],
  save: [596, 2355, 518, 124],
  toast: [45, 1905, 1080, 383],
  budgetTotal: [92, 990, 986, 305],
  transport: [80, 1970, 1010, 275],
  switchRow: [80, 760, 1010, 130],
  notif: [45, 608, 1080, 385],
  frequent: [56, 1577, 1058, 311],
  csvToast: [45, 1968, 1080, 320],
  balance: [45, 1473, 1080, 119],
  full: [0, 0, 1170, 2532],
};

/* ================================================================ helpers */
const D2R = Math.PI / 180;
function orbit({ target = [0, 0, 0], dist = 9.4, az = 0, el: elev = 0, fov = 30 }) {
  const a = az * D2R;
  const e = elev * D2R;
  return { pos: [target[0] + dist * Math.sin(a) * Math.cos(e), target[1] + dist * Math.sin(e), target[2] + dist * Math.cos(a) * Math.cos(e)], target, fov };
}
const lerpArr = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
function kf(t, keys) {
  if (t <= keys[0][0]) return { ...keys[0][1] };
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1, e = ease.inOutCubic] = keys[i];
    if (t <= t1) {
      const [t0, v0] = keys[i - 1];
      const k = e(prog(t, t0, t1));
      const out = {};
      for (const key of Object.keys(v1)) out[key] = Array.isArray(v1[key]) ? lerpArr(v0[key] ?? v1[key], v1[key], k) : lerp(v0[key] ?? v1[key], v1[key], k);
      return { ...v0, ...out };
    }
  }
  return { ...keys[keys.length - 1][1] };
}

/* ================================================================ the cast */
let S;
let L;
let phone;
const cards = {};
let waves = [];
let pool = [];

export function initFilm(stage, layers) {
  S = stage;
  L = layers;
  phone = makePhone(S.env);
  S.scene.add(phone.group);
  for (const name of ["a", "b", "c", "o"]) {
    cards[name] = makeCard();
    S.scene.add(cards[name].group);
  }
  for (let i = 0; i < 4; i++) {
    const m = makeSprite(ringTexture(), { additive: true });
    S.scene.add(m);
    waves.push(m);
  }
  pool = [phone.group, ...Object.values(cards).map((c) => c.group), ...waves];
}

/* ================================================================ per-frame state */
let M;
let dom;
let boxes;
const show = (o) => ((o.visible = true), o);
const reg = (obj, id, role, group, vis = 1, bleed = false) => dom && boxes.push({ obj, id, role, group, vis, bleed });
function setCard(c, o, transform) {
  c.set(o);
  show(c.group);
  c.group.position.set(...(transform.pos ?? [0, 0, 0]));
  c.group.rotation.set(...(transform.rot ?? [0, 0, 0]));
  c.group.scale.setScalar(transform.scale ?? 1);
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
/** world position of a screenshot point on the phone screen */
const onPhone = (sx, sy, z = 0.06) => phone.local(sx, sy, z).applyMatrix4(phone.group.matrixWorld);
/** a panel cut from the screen, k = 0 exactly on the phone → 1 at `to` */
function lift(c, src, rect, k, to, extra = {}) {
  const q = phone.group;
  const p0 = onPhone(rect[0] + rect[2] / 2, rect[1] + rect[3] / 2, 0.058);
  const w0 = (rect[2] / SHOT.w) * q.scale.x;
  return setCard(
    c,
    { src, rect, w: lerp(w0, to.w, k), radius: lerp(0.02, 0.06, k), shadow: k, ...extra },
    { pos: lerpArr([p0.x, p0.y, p0.z], to.pos, k), rot: lerpArr([q.rotation.x, q.rotation.y, q.rotation.z], to.rot ?? [0, 0, 0], k) }
  );
}
/** invisible card glued to the whole screen: focus rings and tap ripples in the screen's plane */
function overlay(src) {
  const q = phone.group;
  const p = onPhone(SHOT.w / 2, SHOT.h / 2, 0.062);
  return setCard(cards.o, { src, rect: R.full, w: q.scale.x, radius: 0.02, shadow: 0, opacity: 0.001 }, { pos: [p.x, p.y, p.z], rot: [q.rotation.x, q.rotation.y, q.rotation.z] });
}

/* ================================================================ the phone through the film */
const HOME = { pos: [0, -0.18, 0], rot: [0.03, -0.12, 0], scale: 1.08 };
function phonePose(t) {
  if (t < E.phoneIn) return null;
  if (t < E.install) {
    const k = ease.outExpo(prog(t, E.phoneIn, E.phoneIn + 1.1));
    return { pos: [0, lerp(-5.2, HOME.pos[1], k), 0], rot: [lerp(0.35, HOME.rot[0], k), lerp(-1.1, HOME.rot[1], k), 0], scale: HOME.scale };
  }
  if (t < B(11) - 0.5) {
    const sway = Math.sin(t * 0.6) * 0.04;
    return { ...HOME, rot: [HOME.rot[0], HOME.rot[1] + sway, 0] };
  }
  if (t < E.cta) {
    // recap: the phone steps right (before the list arrives), the list takes the left
    const k = ep(t, B(11) - 0.5, B(11) - 0.05, ease.inOutCubic);
    return { pos: [lerp(0, 0.66, k), lerp(HOME.pos[1], -0.05, k), 0], rot: [0.02, lerp(HOME.rot[1], -0.32, k), 0], scale: lerp(HOME.scale, 0.95, k) };
  }
  const k = ep(t, E.cta, E.cta + 0.55, ease.inCubic);
  if (k >= 1) return null;
  return { pos: [lerp(0.66, 1.6, k), lerp(-0.05, -4.8, k), 0], rot: [lerp(0.02, 0.5, k), lerp(-0.32, -0.9, k), 0], scale: 0.95 };
}
/** screen state at t: a/b textures and the transition between them */
function screen(t) {
  const step = (t0, a, b, kind, dur = 0.35) => (t < t0 ? null : { a, b, kind, k: ep(t, t0, t0 + dur, ease.inOutCubic) });
  const list = [
    step(0, "web-popup", "web-popup", "mix"),
    step(E.installed + 0.45, "web-popup", "and-dash", "wipeTop", 0.01),
    step(E.voice, "and-dash", "and-voice-idle", "wipe", 0.45),
    step(E.tapMic + 0.1, "and-voice-idle", "and-voice-listening", "mix", 0.18),
    step(E.review, "and-voice-listening", "and-voice-review", "mix", 0.25),
    step(E.saved, "and-voice-review", "and-voice-saved", "mix", 0.22),
    step(E.budget, "and-voice-saved", "and-budget", "push", 0.5),
    step(E.reminder, "and-budget", "and-settings-reminder", "push", 0.5),
    step(E.tapNotif + 0.2, "and-settings-reminder", "and-voice-idle", "wipe", 0.4),
    step(E.recap[0], "and-voice-idle", "and-csv", "mix", 0.15),
    step(E.recap[1], "and-csv", "and-dash-hidden", "mix", 0.15),
    step(E.recap[2], "and-dash-hidden", "and-voice-idle", "mix", 0.15),
  ].filter(Boolean);
  const s = list[list.length - 1];
  const o = { a: s.a, b: s.b };
  if (s.kind === "mix") o.mix = s.k;
  else if (s.kind === "wipe") o.wipe = s.k >= 1 ? 1 : s.k;
  else if (s.kind === "wipeTop") Object.assign(o, { wipe: 1, wipeTop: true });
  else if (s.kind === "push") Object.assign(o, { slideA: s.k, slideB: s.k - 1, mix: 1 });
  if (s.k >= 1) return { a: s.b };
  return o;
}

/* ================================================================ ACT H + I — hook, install from the web (0–8 s) */
function actHook(t) {
  if (t >= E.voice) return;
  // MAUNG: centre stage waving, then steps to the right when the phone rises
  const aside = ep(t, E.phoneIn - 0.65, E.phoneIn + 0.05, ease.inOutCubic); // clear of the phone before it rises
  const leave = ep(t, E.install + 1.0, E.install + 1.6, ease.inCubic);
  if (leave < 1) {
    const inK = ease.outBack(prog(t, 0, 0.45), 1.3);
    Object.assign(M, {
      visible: true,
      pos: [lerp(0, 1.32, aside) + leave * 1.4, lerp(lerp(-3.6, -1.9, inK), -1.42, aside), 0.3],
      height: lerp(1.9, 1.32, aside),
      yaw: lerp(0, -0.42, aside),
      pose: { wave: 1 },
      expression: "happy",
      look: [lerp(0, -0.5, aside), 0.4, 8],
      hop: E.maungHop,
      group: "maung",
    });
  }
  const p = phonePose(t);
  if (!p) return;
  placePhone(p);
  const up = ep(t, E.liftPopup, E.liftPopup + 0.6, ease.outCubic);
  // the popup becomes the app: it flies back and fills the screen (morph), the screen takes over
  const fill = ep(t, E.installed, E.installed + 0.45, ease.inOutCubic);
  const holes = up > 0.001 && fill < 1 ? [{ rect: R.popupCard, k: up * (1 - fill) }] : [];
  phone.set({ ...screen(t), holes, sweep: lerp(-0.4, 1.6, ep(t, E.phoneIn + 0.4, E.phoneIn + 1.4)) });
  reg(phone.group, "phone", "ui", "phone", 1, t < E.phoneIn + 0.6);
  if (up > 0.001 && fill < 1) {
    const front = { pos: [0, -0.62, 1.55], w: 1.32, rot: [0, 0, 0] };
    const press = 1 - 0.035 * Math.sin(Math.PI * clamp(prog(t, E.tapApk, E.tapApk + 0.25)));
    let c;
    if (fill <= 0) {
      c = lift(cards.a, "web-popup", R.popupCard, up, front);
      c.group.scale.setScalar(press);
      c.tap(R.popupCta, prog(t, E.tapApk, E.tapApk + 0.45));
    } else {
      // morph: popup card → the whole screen, its picture crossfading to the opened app
      const q = phone.group;
      const pc = onPhone(SHOT.w / 2, SHOT.h / 2, 0.064);
      const w = lerp(front.w, q.scale.x, fill);
      const hh = lerp(front.w * (R.popupCard[3] / R.popupCard[2]), q.scale.x * (SHOT.h / SHOT.w), fill);
      c = setCard(cards.a, { src: "web-popup", rect: R.popupCard, src2: "and-dash", rect2: R.full, mix: ep(fill, 0.15, 0.85), w, h: hh, radius: lerp(0.06, 0.03, fill), shadow: 1 - fill }, { pos: lerpArr(front.pos, [pc.x, pc.y, pc.z], fill), rot: lerpArr(front.rot, [q.rotation.x, q.rotation.y, q.rotation.z], fill) });
    }
    reg(c.group, "popup", "ui", "phone", 1, false);
  }
}

/* ================================================================ ACT V — voice (8–12 s) */
const SYL = [9.3, 9.45, 9.62, 9.8, 9.98, 10.14, 10.3, 10.46];
const speech = (t) => SYL.reduce((m, s, i) => Math.max(m, Math.exp(-(((t - s) / 0.08) ** 2)) * (0.75 + 0.25 * Math.abs(Math.sin(i * 2.7)))), 0);
function actVoice(t) {
  if (t < E.voice || t >= E.saved) return;
  const p = phonePose(t);
  placePhone(p);
  phone.set({ ...screen(t), sweep: -1 });
  reg(phone.group, "phone", "ui", "phone");
  const o = overlay("and-voice-idle");
  o.tap(R.mic, prog(t, E.tapMic, E.tapMic + 0.45));
  o.focus(R.amount, win(t, E.review + 0.3, E.review + 1.05, 0.15, 0.15));
  o.focus(R.category, win(t, E.review + 0.6, E.tapSave, 0.15, 0.1));
  o.tap(R.save, prog(t, E.tapSave, E.tapSave + 0.4));
  // the microphone listens: rings pulse with each syllable
  if (t >= E.tapMic && t < E.review) {
    const c = onPhone(R.mic[0] + R.mic[2] / 2, R.mic[1] + R.mic[3] / 2, 0.08);
    const sp = speech(t);
    waves.forEach((m, i) => {
      const k = ((t - E.tapMic) * 0.9 + i / waves.length) % 1;
      show(m);
      m.position.set(c.x, c.y, c.z);
      m.scale.setScalar(0.3 + k * (0.55 + sp * 0.25));
      m.material.opacity = (1 - k) * (0.35 + sp * 0.5) * win(t, E.tapMic, E.review, 0.15, 0.2);
    });
  }
  // what was heard lifts off as its own panel, then lands in "Kamu bilang"
  const up = ep(t, E.heard, E.heard + 0.5, ease.outCubic);
  const down = ep(t, E.review - 0.05, E.review + 0.45, ease.inOutCubic);
  if (up > 0.001 && down < 1) {
    const front = { pos: [-0.05, 0.22, 1.45], w: 1.34, rot: [0, 0.05, 0] };
    if (down <= 0) lift(cards.b, "and-voice-listening", R.transcript, up, front);
    else {
      const land = onPhone(R.heard[0] + R.heard[2] / 2, R.heard[1] + R.heard[3] / 2, 0.06);
      const w1 = (R.heard[2] / SHOT.w) * phone.group.scale.x;
      setCard(cards.b, { src: "and-voice-listening", rect: R.transcript, src2: "and-voice-review", rect2: R.heard, mix: down, w: lerp(front.w, w1, down), h: lerp(front.w * (R.transcript[3] / R.transcript[2]), w1 * (R.heard[3] / R.heard[2]), down), radius: 0.05, shadow: 1 - down, opacity: 1 - ep(down, 0.85, 1) }, { pos: lerpArr(front.pos, [land.x, land.y, land.z], down), rot: lerpArr(front.rot, [phone.group.rotation.x, phone.group.rotation.y, 0], down) });
    }
    reg(cards.b.group, "heard", "ui", "phone");
  }
  // MAUNG listens beside the phone
  const inK = ease.outBack(prog(t, E.tapMic - 0.3, E.tapMic + 0.25), 1.2);
  const out = ep(t, E.review + 0.4, E.review + 0.9, ease.inCubic);
  if (inK > 0 && out < 1) Object.assign(M, { visible: true, pos: [lerp(2.6, 1.34, inK) + out * 1.5, -1.42, 0.3], height: 1.3, yaw: -0.45, pose: { listen: 1 }, expression: "listening", look: [-0.6, 0.3, 6], group: "maung" });
}

/* ================================================================ ACT A — saved → budget (12–18 s) */
function actBudget(t) {
  if (t < E.saved || t >= E.reminder) return;
  placePhone(phonePose(t));
  const toastUp = ep(t, E.alert, E.alert + 0.5, ease.outCubic) * (1 - ep(t, E.budget - 0.1, E.budget + 0.35, ease.inCubic));
  const totUp = ep(t, E.budget + 0.6, E.budget + 1.1, ease.outCubic) * (1 - ep(t, E.reminder - 0.9, E.reminder - 0.4, ease.inCubic));
  const trUp = ep(t, E.budget + 0.9, E.budget + 1.4, ease.outCubic) * (1 - ep(t, E.reminder - 0.8, E.reminder - 0.3, ease.inCubic));
  const holes = [];
  if (toastUp > 0.001) holes.push({ rect: R.toast, k: toastUp });
  if (totUp > 0.001) holes.push({ rect: R.budgetTotal, k: totUp });
  if (trUp > 0.001) holes.push({ rect: R.transport, k: trUp });
  phone.set({ ...screen(t), holes, sweep: lerp(-0.4, 1.6, ep(t, E.saved, E.saved + 0.9)) });
  reg(phone.group, "phone", "ui", "phone");
  if (toastUp > 0.001) {
    const c = lift(cards.a, "and-voice-saved", R.toast, toastUp, { pos: [0, -0.5, 1.6], w: 1.36, rot: [0, 0.04, 0] }, { bg: "#0e1533" });
    c.focusRect({ x: 0, y: 0, w: c.size.w, h: c.size.h }, win(t, E.alert + 0.45, E.budget - 0.15, 0.2, 0.15));
    reg(c.group, "toast", "ui", "phone");
  }
  if (totUp > 0.001) {
    const c = lift(cards.b, "and-budget", R.budgetTotal, totUp, { pos: [-0.18, 0.38, 1.35], w: 1.3, rot: [0, 0.12, 0] });
    reg(c.group, "budget-total", "ui", "phone");
  }
  if (trUp > 0.001) {
    const c = lift(cards.c, "and-budget", R.transport, trUp, { pos: [0.16, -0.42, 1.75], w: 1.3, rot: [0, -0.1, 0] });
    c.focusRect({ x: 0, y: 0, w: c.size.w, h: c.size.h }, win(t, E.focusTransport, E.reminder - 0.9, 0.2, 0.2));
    reg(c.group, "budget-transport", "ui", "phone");
  }
}

/* ================================================================ ACT R — daily reminder (18–22 s) */
function actReminder(t) {
  if (t < E.reminder || t >= B(11)) return;
  placePhone(phonePose(t));
  phone.set({ ...screen(t), sweep: lerp(-0.4, 1.6, ep(t, E.reminder, E.reminder + 0.9)) });
  reg(phone.group, "phone", "ui", "phone");
  const o = overlay("and-settings-reminder");
  o.focus(R.switchRow, win(t, E.reminder + 0.45, E.notif + 0.2, 0.2, 0.2));
  // the real notification drops in over the top of the phone, is tapped, and opens “Catat dengan suara”
  const drop = ease.settle(prog(t, E.notif, E.notif + 0.55));
  const into = ep(t, E.tapNotif + 0.15, E.tapNotif + 0.6, ease.inCubic);
  if (t >= E.notif && into < 1) {
    const top = onPhone(SHOT.w / 2, 520, 0.06);
    const pos = [lerp(0, top.x, into), lerp(0.6, top.y, into) + (1 - Math.min(1, drop)) * 0.22, lerp(1.4, top.z, into)];
    const c = setCard(cards.a, { src: "and-notif-shade", rect: R.notif, w: lerp(1.3, 0.9 * phone.group.scale.x, into), radius: 0.08, shadow: 1 - into, opacity: Math.min(1, prog(t, E.notif, E.notif + 0.25)) * (1 - ep(into, 0.7, 1)), bg: "#f7f5fb" }, { pos, rot: [0, lerp(0.03, phone.group.rotation.y, into), 0] });
    c.tap(R.notif, prog(t, E.tapNotif, E.tapNotif + 0.45));
    reg(c.group, "notif", "ui", "phone");
  }
  const inK = ease.outBack(prog(t, E.opened, E.opened + 0.5), 1.3);
  const off = ep(t, B(11) - 0.95, B(11) - 0.55, ease.inCubic); // gone before the phone steps right
  if (inK > 0 && off < 1) Object.assign(M, { visible: true, pos: [lerp(2.6, 1.34, inK) + off * 1.6, -1.42, 0.3], height: 1.3, yaw: -0.45, pose: { wave: 1 }, expression: "happy", look: [-0.6, 0.3, 6], hop: E.opened + 0.4, group: "maung" });
}

/* ================================================================ ACT X — also new (22–24 s) */
const RECAP = [
  ["Unduh CSV", "untuk Excel & Sheets"],
  ["Sembunyikan saldo", "satu ketuk ikon mata"],
  ["Sering dicatat", "catat ulang sekali ketuk"],
];
function actRecap(t) {
  if (t < B(11) || t >= E.cta + 0.6) return;
  const p = phonePose(t);
  if (p) {
    placePhone(p);
    phone.set({ ...screen(t), sweep: -1 });
    reg(phone.group, "phone", "ui", "phone", 1, t >= E.cta); // leaves the frame on purpose
  }
  if (!dom) return;
  RECAP.forEach(([title, sub], i) => {
    const t0 = E.recap[i];
    const a = ep(t, t0, t0 + 0.35, ease.outCubic) * (1 - ep(t, E.cta - 0.2, E.cta + 0.15, ease.inCubic));
    const node = el(`recap${i}`, L.top, () => h("div", "recap-chip"));
    if (!node.__done) {
      node.innerHTML = `<b>${title}</b><span>${sub}</span>`;
      node.__done = true;
    }
    const active = t >= t0 && (i === 2 || t < E.recap[i + 1]);
    place(node, { x: 300, y: 690 + i * 210 + (1 - a) * 26, w: 470, hgt: 170, opacity: a });
    node.classList.toggle("is-on", active);
    tag(node, "text", { vis: a });
  });
}

/* ================================================================ ACT C — brand & call to action (24–30 s) */
function actCta(t) {
  if (t < E.cta) return;
  S.setCamera(orbit({ target: [0, 0, 0], dist: 9.4 }));
  const rise = ep(t, E.qrIn + 0.5, E.qrIn + 1.2, ease.outBack);
  if (rise > 0) Object.assign(M, { visible: true, pos: [0, lerp(-6, -2.98, rise), 0.3], height: 1.7, yaw: 0, pose: t >= E.finalHit - 0.1 ? { cheer: 1 } : { wave: 1 }, expression: "happy", look: [0, 0.6, 9], hop: E.finalHit, group: "maung" });
  if (!dom) return;
  const lock = ep(t, E.cta + 0.15, E.cta + 0.7, ease.outCubic);
  const lk = el("ctaLockup", L.top, () => {
    const d = h("div", "lockup");
    d.innerHTML = `<img alt="" width="132" height="109"><div class="wordmark wordmark--night" style="font-size:100px"><span class="si">SI</span> <span class="maung">MAUNG</span></div>`;
    d.firstChild.src = IMG.logo.src;
    return d;
  });
  place(lk, { x: 540, y: 330 + (1 - lock) * 30, w: 900, hgt: 130, opacity: lock, scale: lerp(0.94, 1, lock) });
  tag(lk, "brand", { vis: lock });
  const line = ep(t, E.cta + 0.45, E.cta + 0.95, ease.outCubic);
  text(L.top, "cta-line", "Scan untuk pasang di Android", "cta-line", { x: 540, y: 470 + (1 - line) * 24, w: 900, opacity: line });
  const q = ep(t, E.qrIn, E.qrIn + 0.45, ease.outCubic);
  const qr = el("qr", L.top, () => {
    const d = h("div", "qr-card");
    d.innerHTML = `<img alt="" width="481" height="481" style="left:30px;top:30px">`;
    d.firstChild.src = IMG.qr.src;
    return d;
  });
  place(qr, { x: 540.5, y: 840.5, w: 541, hgt: 541, opacity: q, scale: q >= 1 ? 1 : lerp(0.94, 1, q) });
  tag(qr, "qr", { vis: q });
  const u = ep(t, E.urlIn, E.urlIn + 0.5, ease.outCubic);
  text(L.top, "cta-url", "si-maung.vercel.app", "url", { x: 540, y: 1158 + (1 - u) * 24, w: 900, opacity: u });
  const s = ep(t, E.urlIn + 0.35, E.urlIn + 0.85, ease.outCubic);
  text(L.top, "cta-sub", "Gratis · Android 7.0 ke atas", "sub-line", { x: 540, y: 1250 + (1 - s) * 20, w: 900, opacity: s });
}

/* ================================================================ camera through acts H–X */
function camera(t) {
  if (t >= E.cta) return;
  const c = kf(t, [
    [0, { dist: 9.8, az: -4, el: 3, ty: -0.2 }],
    [E.phoneIn, { dist: 9.4, az: -2, el: 2, ty: -0.15 }, ease.inOutSine],
    [E.install + 0.5, { dist: 9.0, az: 2, el: 2, ty: -0.15 }],
    [E.voice, { dist: 9.2, az: -2, el: 1, ty: -0.12 }, ease.inOutSine],
    [E.saved, { dist: 9.0, az: 3, el: 2, ty: -0.15 }, ease.inOutSine],
    [E.reminder, { dist: 9.2, az: -3, el: 2, ty: -0.12 }, ease.inOutSine],
    [B(11), { dist: 9.3, az: 0, el: 1, ty: -0.1 }, ease.inOutSine],
    [E.cta, { dist: 9.4, az: 0, el: 0, ty: 0 }, ease.inOutSine],
  ]);
  S.setCamera(orbit({ target: [0, c.ty, 0], dist: c.dist, az: c.az, el: c.el }));
}

/* ================================================================ titles */
function headlines(t) {
  for (const hl of HEADLINES) {
    if (t < hl.t0 - 0.05 || t > hl.t1 + 0.5) continue;
    headline(L.top, hl.id, hl.lines, t, { t0: hl.t0, t1: hl.t1, size: hl.size ?? 86, theme: "night", fx: hl.fx ?? "rise", times: hl.times, cls: hl.fx === "pop" ? "hl-pop hl--hook" : "" });
  }
}

/* ================================================================ motion blur windows (fast moves) */
const BLUR = [
  [E.phoneIn, E.phoneIn + 0.8, 8],
  [E.liftPopup - 0.02, E.liftPopup + 0.45, 6],
  [E.installed - 0.02, E.installed + 0.5, 8],
  [E.voice, E.voice + 0.45, 5],
  [E.heard, E.heard + 0.4, 6],
  [E.review - 0.05, E.review + 0.45, 6],
  [E.alert, E.alert + 0.4, 6],
  [E.budget - 0.1, E.budget + 1.4, 6],
  [E.reminder - 0.9, E.reminder + 0.5, 6],
  [E.notif, E.notif + 0.4, 6],
  [E.tapNotif + 0.1, E.tapNotif + 0.65, 6],
  [B(11), B(11) + 0.45, 6],
  [E.cta - 0.05, E.cta + 0.6, 8],
];
export const subframes = (t) => BLUR.reduce((n, [a, b, k]) => (t >= a && t <= b ? Math.max(n, k) : n), 1);

/* ================================================================ frame */
export function poseScene(t, isDom, Mref) {
  dom = isDom;
  M = Mref;
  boxes = [];
  for (const o of pool) o.visible = false;
  camera(t);
  actHook(t);
  actVoice(t);
  actBudget(t);
  actReminder(t);
  actRecap(t);
  actCta(t);
  if (isDom) {
    headlines(t);
    for (const b of boxes) {
      const r = S.screenBox(b.obj);
      if (r) regBox(b.id, b.role, r, { group: b.group, vis: b.vis, bleed: b.bleed });
    }
  }
}
/** background rays/flash for the frame */
export function stageLook(t) {
  const hit = (at, a, w = 0.09) => a * Math.exp(-(((t - at) / w) ** 2)) * (t >= at - 0.05 ? 1 : 0);
  return {
    rays: win(t, 0, E.phoneIn + 0.3, 0.05, 0.5) * 0.9 + win(t, E.cta, 30.1, 0.6, 0.01) * 0.6,
    flash: Math.max(hit(0.02, 0.85), hit(E.saved, 0.45), hit(E.reminder, 0.45), hit(E.cta, 0.6), hit(E.finalHit, 0.3)),
  };
}
