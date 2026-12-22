/**
 * Frame-based motion toolkit. Nothing here reads the clock: every value is a
 * pure function of the frame time `t`, so the same frame always renders the
 * same pixels.
 *
 * Every managed element carries a layout role (data-role) and an optional
 * morph group (data-group). scripts/validate-layout.mjs reads those boxes on
 * every frame and fails on accidental collisions; elements that overlap on
 * purpose (a card lifting off its phone, a focus ring on its card) share a
 * group.
 */
export const W = 1080;
export const H = 1920;

/* ------------------------------------------------------------ layout grid (9:16, Instagram Reels) */
export const SAFE = {
  left: 64,
  right: 1016,
  top: 230, // below the Reels header / camera icon
  bottom: 1540, // above caption, username and audio line
  titleTop: 262, // headline block top
  titleBottom: 462, // headline block may not pass this
  heroTop: 500,
  heroBottom: 1500,
};

/* ------------------------------------------------------------ math & easing */
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, k) => a + (b - a) * k;
export const prog = (t, a, b) => clamp((t - a) / (b - a));
export const ease = {
  linear: (k) => k,
  inOutSine: (k) => -(Math.cos(Math.PI * k) - 1) / 2,
  outCubic: (k) => 1 - (1 - k) ** 3,
  inCubic: (k) => k ** 3,
  inQuad: (k) => k * k,
  inOutCubic: (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2),
  outQuint: (k) => 1 - (1 - k) ** 5,
  inOutQuint: (k) => (k < 0.5 ? 16 * k ** 5 : 1 - (-2 * k + 2) ** 5 / 2),
  outExpo: (k) => (k === 1 ? 1 : 1 - 2 ** (-10 * k)),
  inOutExpo: (k) => (k === 0 ? 0 : k === 1 ? 1 : k < 0.5 ? 2 ** (20 * k - 10) / 2 : (2 - 2 ** (-20 * k + 10)) / 2),
  outBack: (k, s = 1.2) => 1 + (s + 1) * (k - 1) ** 3 + s * (k - 1) ** 2,
  /** decisive move with a short, controlled settle (no wobble) */
  settle: (k) => (k >= 1 ? 1 : 1 - Math.exp(-7 * k) * Math.cos(2.2 * k)),
};
/** eased progress over [a, b] */
export const ep = (t, a, b, e = ease.inOutCubic) => e(prog(t, a, b));
/** 0 → 1 → 0 window with eased ramps */
export const win = (t, a, b, fin = 0.3, fout = 0.3, e = ease.inOutCubic) => (t < a || t > b ? 0 : Math.min(e(prog(t, a, a + fin)), e(1 - prog(t, b - fout, b))));
export const mixColor = (c1, c2, k) => {
  const p = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const [a, b] = [p(c1), p(c2)];
  return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], k))).join(",")})`;
};

/* ------------------------------------------------------------ rects */
export const R = (x, y, w, h) => ({ x, y, w, h });
export const center = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
export const lerpRect = (a, b, k) => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), w: lerp(a.w, b.w, k), h: lerp(a.h, b.h, k), r: lerp(a.r ?? 0, b.r ?? 0, k) });
export const inflate = (r, d) => ({ ...r, x: r.x - d, y: r.y - d, w: r.w + 2 * d, h: r.h + 2 * d });
/**
 * Keyframed rect: keys = [{ t, rect }] → the rect at time t, moving between
 * consecutive keys over `dur` seconds (eased). Used by the focus ring.
 */
export function track(t, keys, dur = 0.34, e = ease.inOutCubic) {
  let cur = keys[0].rect;
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (t < k.t) break;
    cur = lerpRect(cur, k.rect, e(prog(t, k.t, k.t + dur)));
  }
  return cur;
}

/* ------------------------------------------------------------ palette (from the app's tokens.css) */
export const C = {
  ink: "#0e1533",
  inkSoft: "#444d72",
  muted: "#5f6686",
  paper: "#fbf6ec",
  surface: "#fffdf8",
  track: "#efe5d1",
  line: "#e6dbc6",
  ivory: "#fff8ea",
  amber: "#f2a516",
  amberDeep: "#dd8b00",
  amberInk: "#874f00",
  accent: "#a35e00",
  income: "#0a7559",
  incomeFill: "#14a07c",
  expense: "#be343a",
  expenseFill: "#e2564b",
  night0: "#0a102b",
  night1: "#121a45",
  night2: "#1b2763",
  cream0: "#f7ecd8",
  cream1: "#fbf3e4",
  cream2: "#fff9ee",
};

/* ------------------------------------------------------------ DOM registry */
const registry = new Map();
let used = new Set();
/** Boxes of canvas-drawn or WebGL items (DOM items are measured directly). */
export const LAYOUT = [];

export function beginFrame() {
  used = new Set();
  LAYOUT.length = 0;
}
export function endFrame() {
  for (const [id, node] of registry) {
    const visible = used.has(id);
    if (node.__shown !== visible) {
      node.style.display = visible ? "" : "none";
      node.__shown = visible;
    }
  }
}
/** Register a non-DOM item for layout QA. */
export function regBox(id, role, box, { group = "", vis = 1, bleed = false } = {}) {
  LAYOUT.push({ id, role, group, x: box.x, y: box.y, w: box.w, h: box.h, vis, bleed });
}
/** Get (or create once) a managed element and mark it visible for this frame. */
export function el(id, parent, build) {
  let node = registry.get(id);
  if (!node) {
    node = build();
    node.style.position = "absolute";
    node.style.left = "0";
    node.style.top = "0";
    node.style.willChange = "transform, opacity";
    node.dataset.id = id;
    parent.appendChild(node);
    registry.set(id, node);
  }
  used.add(id);
  return node;
}
export function h(tag, cls, html) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (html !== undefined) n.innerHTML = html;
  return n;
}
export function set(node, props) {
  const s = node.style;
  for (const [k, v] of Object.entries(props)) if (node.__last?.[k] !== v) s[k] = v;
  node.__last = { ...node.__last, ...props };
}
/** Tag a node for layout QA. vis = effective visibility 0…1. */
export function tag(node, role, { group = "", vis = 1, bleed = false } = {}) {
  const d = node.dataset;
  if (d.role !== role) d.role = role;
  if (d.group !== group) d.group = group;
  const v = String(+vis.toFixed(3));
  if (d.vis !== v) d.vis = v;
  const b = bleed ? "1" : "0";
  if (d.bleed !== b) d.bleed = b;
}
/** Place by centre with transform. */
export function place(node, { x = 0, y = 0, w, hgt, scale = 1, rot = 0, rotX = 0, rotY = 0, opacity = 1, origin = "50% 50%", z, filter = "none", clip = "none" }) {
  const props = {
    transform: `translate3d(${(x - (w ?? 0) / 2).toFixed(2)}px, ${(y - (hgt ?? 0) / 2).toFixed(2)}px, 0) rotateX(${rotX.toFixed(3)}deg) rotateY(${rotY.toFixed(3)}deg) rotate(${rot.toFixed(3)}deg) scale(${scale.toFixed(4)})`,
    opacity: String(+clamp(opacity).toFixed(4)),
    transformOrigin: origin,
    filter,
    clipPath: clip,
  };
  if (w !== undefined) props.width = `${w.toFixed(2)}px`;
  if (hgt !== undefined) props.height = `${hgt.toFixed(2)}px`;
  if (z !== undefined) props.zIndex = String(z);
  set(node, props);
}

/* ------------------------------------------------------------ images */
export const IMG = {};
export async function preload(map) {
  await Promise.all(
    Object.entries(map).map(async ([k, url]) => {
      const img = new Image();
      img.src = url;
      await img.decode();
      IMG[k] = img;
    })
  );
}
/** Recorded element boxes of a capture (screenshot px) as [x, y, w, h]. */
export const rectOf = (shot, key) => {
  const r = IMG.rects?.[shot]?.[key];
  if (!r) throw new Error(`rect ${shot}.${key} tidak ada`);
  return r;
};

/* ------------------------------------------------------------ phone with real screenshots */
export const SHOT = { w: 1170, h: 2532 };

/** Geometry of a phone screen at (cx, cy) with screen width w. */
export function phoneGeom({ cx, cy, w }) {
  const sh = (w * SHOT.h) / SHOT.w;
  return { cx, cy, sw: w, sh, left: cx - w / 2, top: cy - sh / 2, k: w / SHOT.w };
}
/** Phone geometry that keeps screenshot point (sx, sy) at stage point (X, Y) for screen width w. */
export function phoneAround(sx, sy, X, Y, w) {
  const k = w / SHOT.w;
  const left = X - sx * k;
  const top = Y - sy * k;
  return { cx: left + w / 2, cy: top + (SHOT.h * k) / 2, w };
}
/** A rect in screenshot pixels → stage rect for an unrotated phone. */
export function shotToStage(geom, [x, y, w, h]) {
  return { x: geom.left + x * geom.k, y: geom.top + y * geom.k, w: w * geom.k, h: h * geom.k };
}

/**
 * Phone showing real captures. o: { src, src2, mix, wipe (B revealed from
 * the bottom), ax/bx (horizontal offsets of A/B in screen px), patches:
 * [{ rect, a, b, k }] (vertical roll of one region between two captures) }.
 */
export function phone(layer, id, o) {
  const node = el(id, layer, () => {
    const p = h("div", "phone");
    p.innerHTML = `<div class="phone__screen"><img class="ph-a" alt=""><img class="ph-b" alt=""><div class="phone__patches"></div></div><div class="phone__glare"></div>`;
    return p;
  });
  const g = phoneGeom(o);
  const bezel = Math.max(5, 13 * (g.sw / 540));
  const radius = 64 * (g.sw / 540);
  place(node, { x: g.cx, y: g.cy, w: g.sw + bezel * 2, hgt: g.sh + bezel * 2, rotX: o.rotX ?? 0, rotY: o.rotY ?? 0, rot: o.rot ?? 0, opacity: o.opacity ?? 1, z: o.z, filter: o.filter ?? "none" });
  set(node, { borderRadius: `${radius + bezel}px`, padding: `${bezel}px`, boxShadow: o.shadow ?? "0 50px 90px -40px rgba(14,21,51,.55), 0 18px 34px -16px rgba(14,21,51,.35)" });
  tag(node, "ui", { group: o.group ?? id, vis: o.opacity ?? 1, bleed: o.bleed });
  const screen = node.firstChild;
  set(screen, { borderRadius: `${radius}px`, width: `${g.sw}px`, height: `${g.sh}px` });
  const [a, b, patches] = screen.children;
  const swap = (img, src) => {
    if (img.__src !== src) {
      img.src = IMG[src].src;
      img.__src = src;
    }
  };
  swap(a, o.src);
  set(a, { transform: `translate3d(${((o.ax ?? 0) * g.sw).toFixed(2)}px, 0, 0)`, opacity: String(o.opacityA ?? 1) });
  if (o.src2) {
    swap(b, o.src2);
    const wipe = o.wipe;
    set(b, {
      display: "block",
      transform: `translate3d(${((o.bx ?? 0) * g.sw).toFixed(2)}px, 0, 0)`,
      opacity: String(wipe !== undefined ? 1 : (o.mix ?? 1)),
      clipPath: wipe !== undefined ? (o.wipeTop ? `inset(0 0 ${((1 - wipe) * 100).toFixed(3)}% 0)` : `inset(${((1 - wipe) * 100).toFixed(3)}% 0 0 0)`) : "none",
    });
  } else set(b, { display: "none" });
  // rolling patches (e.g. the balance changing after a save)
  const list = o.patches || [];
  set(patches, { transform: `translate3d(${((o.ax ?? 0) * g.sw).toFixed(2)}px, 0, 0)` });
  while (patches.children.length < list.length) {
    const d = h("div", "patch");
    d.innerHTML = `<img alt=""><img alt="">`;
    patches.appendChild(d);
  }
  [...patches.children].forEach((d, i) => {
    const p = list[i];
    if (!p) return set(d, { display: "none" });
    const [x, y, w, hh] = p.rect;
    const k = g.k;
    set(d, { display: "block", left: `${(x * k).toFixed(2)}px`, top: `${(y * k).toFixed(2)}px`, width: `${(w * k).toFixed(2)}px`, height: `${(hh * k).toFixed(2)}px` });
    const [ia, ib] = d.children;
    swap(ia, p.a);
    swap(ib, p.b);
    const roll = ease.inOutCubic(p.k);
    const off = hh * k;
    set(ia, { width: `${g.sw}px`, transform: `translate3d(${(-x * k).toFixed(2)}px, ${(-y * k - roll * off).toFixed(2)}px, 0)` });
    set(ib, { width: `${g.sw}px`, transform: `translate3d(${(-x * k).toFixed(2)}px, ${(-y * k + (1 - roll) * off).toFixed(2)}px, 0)` });
  });
  return g;
}

/* ------------------------------------------------------------ cards: windows onto real UI */
/**
 * A card cropped from a capture. rect = [x, y, w, h] in screenshot px.
 * o: { x, y (centre), w, h?, src, rect, pan (shot px down), src2, rect2,
 *      mix (crossfade to B), slide (0→1: B rises in while A rises out),
 *      anchor (0 top … 0.5 centre, when the card is taller/shorter than
 *      the crop), radius, opacity, scale, bg, shadow, reveal: {cx, cy, r}
 *      (circular reveal in card px), draw(ctx, api) }
 * Returns { x, y, w, h, map(rect, which) } — map converts a screenshot
 * rect of content A (or B) into stage coordinates.
 */
export function card(layer, id, o) {
  const node = el(id, layer, () => {
    const c = h("div", "card");
    c.innerHTML = `<img class="card__a" alt=""><img class="card__b" alt=""><canvas class="card__fx"></canvas>`;
    return c;
  });
  const w = o.w;
  const kA = w / o.rect[2];
  const hA = o.rect[3] * kA;
  const hh = o.h ?? hA;
  const anchor = o.anchor ?? 0;
  const scale = o.scale ?? 1;
  place(node, { x: o.x, y: o.y, w, hgt: hh, scale, opacity: o.opacity ?? 1, z: o.z });
  set(node, {
    borderRadius: `${(o.radius ?? 34).toFixed(2)}px`,
    background: o.bg ?? C.surface,
    boxShadow: o.shadow ?? "0 40px 80px -36px rgba(14,21,51,.45), 0 12px 26px -14px rgba(14,21,51,.28)",
    clipPath: o.reveal ? `circle(${o.reveal.r.toFixed(2)}px at ${o.reveal.cx.toFixed(2)}px ${o.reveal.cy.toFixed(2)}px)` : "none",
  });
  tag(node, o.role ?? "ui", { group: o.group ?? id, vis: (o.opacity ?? 1) * (o.reveal ? clamp(o.reveal.r / 200) : 1), bleed: o.bleed });
  const [a, b, cv] = node.children;
  const swap = (img, src) => {
    if (img.__src !== src) {
      img.src = IMG[src].src;
      img.__src = src;
    }
  };
  const slide = o.slide;
  const m = o.mix ?? 0;
  const opA = o.fadeThrough ? 1 - clamp(m * 2) : 1 - m;
  const opB = o.fadeThrough ? clamp(m * 2 - 1) : m;
  const dir = o.slideDir ?? 1; // 1: B rises from below; -1: B drops in from above
  const panA = o.pan ?? 0;
  const offA = (hh - hA) * anchor;
  swap(a, o.src);
  const aY = -(o.rect[1] + panA) * kA + offA - (slide !== undefined ? dir * ease.inOutCubic(slide) * hh : 0);
  // each image only ever shows its own crop window
  const inset = (r, pan, k) => `inset(${((r[1] + pan) * k).toFixed(2)}px ${((SHOT.w - r[0] - r[2]) * k).toFixed(2)}px ${Math.max(0, (SHOT.h - r[1] - pan - r[3]) * k).toFixed(2)}px ${(r[0] * k).toFixed(2)}px)`;
  set(a, { width: `${(SHOT.w * kA).toFixed(2)}px`, transform: `translate3d(${(-o.rect[0] * kA).toFixed(2)}px, ${aY.toFixed(2)}px, 0)`, opacity: String(slide !== undefined ? 1 : o.src2 ? opA : 1), clipPath: inset(o.rect, panA, kA) });
  let kB = kA;
  let bY = 0;
  if (o.src2) {
    const rect2 = o.rect2 ?? o.rect;
    kB = w / rect2[2];
    const hB = rect2[3] * kB;
    const offB = (hh - hB) * anchor;
    swap(b, o.src2);
    bY = -(rect2[1] + (o.pan2 ?? 0)) * kB + offB + (slide !== undefined ? dir * (1 - ease.inOutCubic(slide)) * hh : 0);
    set(b, { display: "block", width: `${(SHOT.w * kB).toFixed(2)}px`, transform: `translate3d(${(-rect2[0] * kB).toFixed(2)}px, ${bY.toFixed(2)}px, 0)`, opacity: String(slide !== undefined ? 1 : opB), clipPath: inset(rect2, o.pan2 ?? 0, kB) });
  } else set(b, { display: "none" });
  const left = o.x - w / 2;
  const top = o.y - hh / 2;
  /** screenshot rect (content A or B) → card-local px, exactly as the images are placed */
  const localExact = ([x, y, rw, rh], which = "a") => {
    const k = which === "b" ? kB : kA;
    const rr = which === "b" ? (o.rect2 ?? o.rect) : o.rect;
    const ty = which === "b" ? bY : aY;
    return { x: (x - rr[0]) * k, y: y * k + ty, w: rw * k, h: rh * k };
  };
  const toStage = (r) => ({ x: left + (r.x - w / 2) * scale + w / 2, y: top + (r.y - hh / 2) * scale + hh / 2, w: r.w * scale, h: r.h * scale });
  const map = (rect, which) => toStage(localExact(rect, which));
  // overlay canvas in card space
  if (o.draw) {
    const cw = Math.max(1, Math.round(w));
    const ch = Math.max(1, Math.round(hh));
    if (cv.width !== cw || cv.height !== ch) {
      cv.width = cw;
      cv.height = ch;
    }
    set(cv, { display: "block", width: `${w}px`, height: `${hh}px` });
    const ctx = cv.getContext("2d");
    ctx.clearRect(0, 0, cw, ch);
    o.draw(ctx, { w, h: hh, local: localExact, kA, kB });
  } else set(cv, { display: "none" });
  return { x: left, y: top, w, h: hh, cx: o.x, cy: o.y, map, local: localExact };
}

/* ------------------------------------------------------------ shapes & marks */
/** A plain rounded shape (used for shape morphs). r = corner radius. */
export function blob(layer, id, { x, y, w, h: hh, r, color = C.amber, opacity = 1, border, shadow = "none", z, group, role = "deco", html }) {
  const node = el(id, layer, () => h("div", "blob"));
  if (html !== undefined && node.__html !== html) {
    node.innerHTML = html;
    node.__html = html;
  }
  place(node, { x: x + w / 2, y: y + hh / 2, w, hgt: hh, opacity, z });
  set(node, { borderRadius: `${Math.min(r ?? w / 2, w / 2, hh / 2).toFixed(2)}px`, background: color, border: border ?? "none", boxShadow: shadow });
  tag(node, role, { group: group ?? id, vis: opacity });
  return node;
}
/** The focus ring: an amber outline that travels between real UI elements. */
export function focus(layer, id, rect, { opacity = 1, pad = 10, radius = 22, group, width = 5 }) {
  const node = el(id, layer, () => h("div", "focus"));
  const r = inflate(rect, pad);
  place(node, { x: r.x + r.w / 2, y: r.y + r.h / 2, w: r.w, hgt: r.h, opacity });
  set(node, { borderRadius: `${radius + pad}px`, borderWidth: `${width}px` });
  tag(node, "focus", { group: group ?? id, vis: opacity });
  return node;
}
/** Tap ripple at a stage point (k: 0→1 over the tap). */
export function tapMark(layer, id, x, y, k, { size = 70, group } = {}) {
  const node = el(id, layer, () => h("div", "tap"));
  const r = size * (0.35 + 0.65 * ease.outCubic(k));
  const op = k <= 0 || k >= 1 ? 0 : Math.min(1, k * 6) * (1 - ease.inQuad(k));
  place(node, { x, y, w: r * 2, hgt: r * 2, opacity: op });
  tag(node, "focus", { group: group ?? id, vis: op });
  return node;
}

/* ------------------------------------------------------------ progress ring (same geometry as the app's ProgressRing) */
/**
 * Draws the app's goal ring: track #efe5d1, amber arc from 12 o'clock with
 * round caps, centred percentage (Manrope 800). cx, cy, size = outer px.
 */
export function drawRing(ctx, cx, cy, size, value, { stroke = size * 0.125, label = true, track = C.track, color = C.amber, textColor = C.ink, font = 0.24, fill, labelAlpha = 1 } = {}) {
  const r = (size - stroke) / 2;
  ctx.save();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(cx, cy, size / 2 + 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.lineWidth = stroke;
  ctx.strokeStyle = track;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  if (value > 0.001) {
    ctx.strokeStyle = color;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, value));
    ctx.stroke();
  }
  if (label && labelAlpha > 0.001) {
    ctx.globalAlpha *= labelAlpha;
    ctx.fillStyle = textColor;
    ctx.font = `800 ${(size * font).toFixed(2)}px "Manrope Variable"`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`${Math.round(value * 100)}%`, cx, cy + size * 0.01);
  }
  ctx.restore();
}
/** Rounded bar (pill) */
export function pillPath(ctx, x, y, w, hh, r = hh / 2) {
  const rr = Math.max(0, Math.min(r, w / 2, hh / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + hh, rr);
  ctx.arcTo(x + w, y + hh, x, y + hh, rr);
  ctx.arcTo(x, y + hh, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

/* ------------------------------------------------------------ headline (kinetic type in the title zone) */
/**
 * lines: ["Catat uang,", "*cukup ngomong.*"] — `*` toggles the accent.
 * Words rise from their own masks (stagger), then rise out together.
 */
export function headline(layer, id, lines, t, { t0, t1 = Infinity, y = SAFE.titleTop, size = 88, theme = "day", times, x = 540, w = 952, stagger = 0.05, dur = 0.6, out = 0.3, cls = "", fx = "rise" }) {
  const node = el(id, layer, () => h("div", `hl ${cls}`));
  const key = lines.join("|") + theme + size;
  if (node.__key !== key) {
    let acc = false;
    node.innerHTML = lines
      .map((line) => {
        const words = line.split(" ").map((wd) => {
          let s = wd;
          const open = s.startsWith("*");
          if (open) {
            acc = true;
            s = s.slice(1);
          }
          const close = s.endsWith("*");
          if (close) s = s.slice(0, -1);
          const html = `<span class="hl-w"><span class="hl-i${acc ? " hl-acc" : ""}">${s}</span></span>`;
          if (close) acc = false;
          return html;
        });
        return `<div class="hl-line">${words.join(" ")}</div>`;
      })
      .join("");
    node.className = `hl hl--${theme} ${cls}`;
    node.__key = key;
    node.__fit = null;
    set(node, { fontSize: `${size}px`, width: `${w}px` });
  }
  place(node, { x, y, w, hgt: undefined });
  set(node, { width: `${w}px` });
  // fit: shrink the type if any line would exceed the column
  if (!node.__fit) {
    const widest = Math.max(...[...node.querySelectorAll(".hl-line")].map((l) => l.getBoundingClientRect().width));
    const fs = widest > w ? Math.floor((size * w) / widest) : size;
    node.__fit = fs;
    set(node, { fontSize: `${fs}px` });
  }
  const words = node.querySelectorAll(".hl-i");
  let any = 0;
  words.forEach((span, i) => {
    const ti = times ? times[i] ?? times[times.length - 1] : t0 + i * stagger;
    const a = ease.outQuint(prog(t, ti, ti + dur));
    const b = Number.isFinite(t1) ? ease.inCubic(prog(t, t1 + i * 0.015, t1 + i * 0.015 + out)) : 0;
    let ty;
    let op;
    let vis;
    if (fx === "pop") {
      // slam: the word lands big and settles on the beat
      const k = prog(t, ti, ti + dur * 0.55);
      const s = k <= 0 ? 1.32 : 1 + 0.32 * (1 - ease.outCubic(k)) - 0.04 * Math.sin(Math.PI * clamp((k - 0.55) / 0.45));
      ty = 0; // pop titles leave by fading, never by moving out of the safe area
      op = Math.min(1, k * 3) * (1 - b);
      vis = op;
      set(span, { transform: `translate3d(0, ${ty.toFixed(2)}%, 0) scale(${s.toFixed(4)})`, opacity: String(+op.toFixed(3)), filter: k < 0.35 ? `blur(${((0.35 - k) * 18).toFixed(2)}px)` : "none" });
    } else {
      ty = (1 - a) * 112 - b * 112;
      op = Math.min(1, a * 1.5) * (1 - b);
      vis = op * (1 - Math.min(1, Math.abs(ty) / 112));
      set(span, { transform: `translate3d(0, ${ty.toFixed(2)}%, 0)`, opacity: String(+op.toFixed(3)) });
    }
    any = Math.max(any, vis);
    const v = String(+vis.toFixed(3));
    if (span.parentNode.dataset.v !== v) span.parentNode.dataset.v = v;
  });
  set(node, { opacity: any > 0.001 ? "1" : "0" });
  tag(node, "text", { group: "", vis: any });
  return node;
}

/** Static text block (role text by default). */
export function text(layer, id, html, cls, o) {
  const node = el(id, layer, () => h("div", cls));
  if (node.__html !== html) {
    node.innerHTML = html;
    node.__html = html;
  }
  place(node, { ...o, w: o.w, hgt: undefined });
  set(node, { width: o.w ? `${o.w}px` : "auto" });
  tag(node, o.role ?? "text", { group: o.group ?? "", vis: o.opacity ?? 1 });
  return node;
}
