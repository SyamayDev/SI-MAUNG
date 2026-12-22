/**
 * Frame-based motion toolkit. Nothing here reads the clock: every value is a
 * pure function of the frame time `t`, so the same frame always renders the
 * same pixels.
 */
export const W = 1080;
export const H = 1920;

/* ------------------------------------------------------------ math & easing */
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, k) => a + (b - a) * k;
export const prog = (t, a, b) => clamp((t - a) / (b - a));
export const ease = {
  linear: (k) => k,
  inOutSine: (k) => -(Math.cos(Math.PI * k) - 1) / 2,
  outCubic: (k) => 1 - (1 - k) ** 3,
  inCubic: (k) => k ** 3,
  inOutCubic: (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2),
  outQuint: (k) => 1 - (1 - k) ** 5,
  inOutQuint: (k) => (k < 0.5 ? 16 * k ** 5 : 1 - (-2 * k + 2) ** 5 / 2),
  outExpo: (k) => (k === 1 ? 1 : 1 - 2 ** (-10 * k)),
  outBack: (k, s = 1.4) => 1 + (s + 1) * (k - 1) ** 3 + s * (k - 1) ** 2,
  /** damped spring settle (0→1) with a touch of overshoot */
  spring: (k, f = 4.2, d = 6.5) => (k >= 1 ? 1 : 1 - Math.exp(-d * k) * Math.cos(f * Math.PI * k)),
};
/** eased progress over [a, b] */
export const ep = (t, a, b, e = ease.inOutCubic) => e(prog(t, a, b));
/** 0 → 1 → 0 window with eased ramps */
export const win = (t, a, b, fin = 0.35, fout = 0.35, e = ease.inOutCubic) => (t < a || t > b ? 0 : Math.min(e(prog(t, a, a + fin)), e(1 - prog(t, b - fout, b))));
export const mixColor = (c1, c2, k) => {
  const p = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const [a, b] = [p(c1), p(c2)];
  return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], k))).join(",")})`;
};

/* ------------------------------------------------------------ palette (from the app's tokens.css) */
export const C = {
  ink: "#0e1533",
  inkSoft: "#444d72",
  paper: "#fbf6ec",
  surface: "#fffdf8",
  ivory: "#fff8ea",
  amber: "#f2a516",
  amberDeep: "#dd8b00",
  amberInk: "#874f00",
  accent: "#a35e00",
  income: "#0a7559",
  incomeFill: "#14a07c",
  incomeBright: "#6fe3bf",
  expense: "#be343a",
  expenseFill: "#e2564b",
  expenseBright: "#ffaa9f",
  night0: "#070b1f",
  night1: "#0d1436",
  night2: "#18225a",
  dawn0: "#f1e4cc",
  dawn1: "#f9efdd",
  dawn2: "#fff7ea",
};

/* ------------------------------------------------------------ DOM registry */
const registry = new Map();
let used = new Set();

export function beginFrame() {
  used = new Set();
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
/** Get (or create once) a managed element and mark it visible for this frame. */
export function el(id, parent, build) {
  let node = registry.get(id);
  if (!node) {
    node = build();
    node.style.position = "absolute";
    node.style.left = "0";
    node.style.top = "0";
    node.style.willChange = "transform, opacity";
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
/** Place by centre with transform. */
export function place(node, { x = 0, y = 0, w, hgt, scale = 1, rot = 0, rotX = 0, rotY = 0, opacity = 1, origin = "50% 50%", z, filter = "none", clip = "none" }) {
  const props = {
    transform: `translate3d(${(x - (w ?? 0) / 2).toFixed(2)}px, ${(y - (hgt ?? 0) / 2).toFixed(2)}px, 0) rotateX(${rotX.toFixed(3)}deg) rotateY(${rotY.toFixed(3)}deg) rotate(${rot.toFixed(3)}deg) scale(${scale.toFixed(4)})`,
    opacity: String(+clamp(opacity).toFixed(4)),
    transformOrigin: origin,
    filter,
    clipPath: clip,
  };
  if (w !== undefined) props.width = `${w}px`;
  if (hgt !== undefined) props.height = `${hgt}px`;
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

/* ------------------------------------------------------------ phone with real screenshots */
export const SHOT = { w: 1170, h: 2532 };
export const PHONE = { cx: 540, cy: 820, w: 470 };

/** Geometry of a phone screen at (cx, cy) with screen width w. */
export function phoneGeom({ cx = PHONE.cx, cy = PHONE.cy, w = PHONE.w, scale = 1 } = {}) {
  const sw = w * scale;
  const sh = (sw * SHOT.h) / SHOT.w;
  return { cx, cy, sw, sh, left: cx - sw / 2, top: cy - sh / 2, k: sw / SHOT.w };
}
/** A rect in screenshot pixels → stage pixels for a phone (no rotation). */
export function shotToStage(geom, [x, y, w, h], { zoom = 1, fx = 0.5, fy = 0.5 } = {}) {
  const ox = fx * geom.sw;
  const oy = fy * geom.sh;
  const sx = geom.left + ox + (x * geom.k - ox) * zoom;
  const sy = geom.top + oy + (y * geom.k - oy) * zoom;
  return { x: sx, y: sy, w: w * geom.k * zoom, h: h * geom.k * zoom, cx: sx + (w * geom.k * zoom) / 2, cy: sy + (h * geom.k * zoom) / 2 };
}

export function phone(layer, id, o) {
  const node = el(id, layer, () => {
    const p = h("div", "phone");
    p.innerHTML = `<div class="phone__screen"><img class="ph-a" alt=""><img class="ph-b" alt=""><div class="phone__marks"></div></div><div class="phone__glare"></div>`;
    return p;
  });
  const g = phoneGeom(o);
  const bezel = Math.max(6, 12 * (g.sw / 470));
  const radius = 58 * (g.sw / 470);
  const outerW = g.sw + bezel * 2;
  const outerH = g.sh + bezel * 2;
  place(node, { x: g.cx, y: g.cy, w: outerW, hgt: outerH, rot: o.rot ?? 0, rotX: o.rotX ?? 0, rotY: o.rotY ?? 0, opacity: o.opacity ?? 1, z: o.z, filter: o.filter });
  set(node, { borderRadius: `${radius + bezel}px`, padding: `${bezel}px`, boxShadow: o.shadow ?? "0 40px 90px -30px rgba(14,21,51,.55), 0 14px 30px -12px rgba(14,21,51,.35)" });
  const screen = node.firstChild;
  set(screen, { borderRadius: `${radius}px`, width: `${g.sw}px`, height: `${g.sh}px` });
  const [a, b, marks] = screen.children;
  const zoom = o.zoom ?? 1;
  const fx = o.fx ?? 0.5;
  const fy = o.fy ?? 0.5;
  const zoomB = o.zoomB ?? zoom;
  const fxB = o.fxB ?? fx;
  const fyB = o.fyB ?? fy;
  const tf = (dy = 0, z = zoom) => `translate3d(0, ${dy.toFixed(2)}px, 0) scale(${z.toFixed(4)})`;
  if (a.__src !== o.src) {
    a.src = IMG[o.src].src;
    a.__src = o.src;
  }
  set(a, { transform: tf(o.slideA ?? 0), transformOrigin: `${fx * 100}% ${fy * 100}%`, opacity: String(o.opacityA ?? 1) });
  if (o.src2) {
    if (b.__src !== o.src2) {
      b.src = IMG[o.src2].src;
      b.__src = o.src2;
    }
    set(b, { display: "block", transform: tf(o.slideB ?? 0, zoomB), transformOrigin: `${fxB * 100}% ${fyB * 100}%`, opacity: String(o.mix ?? 1) });
  } else set(b, { display: "none" });
  // highlights / taps drawn inside the screen (screenshot coordinates)
  const marksHtml = (o.marks || [])
    .filter((m) => m.alpha > 0.002)
    .map((m) => {
      const [x, y, w, hh] = m.rect;
      const k = g.k;
      const cx = (x + w / 2) * k;
      const cy = (y + hh / 2) * k;
      const px = (v) => `${v.toFixed(1)}px`;
      const tz = (vx, vy) => [fx * g.sw + (vx - fx * g.sw) * zoom, fy * g.sh + (vy - fy * g.sh) * zoom];
      if (m.type === "tap") {
        const [tx, ty] = tz(cx, cy);
        const r = (18 + m.k * 70) * (g.sw / 470);
        return `<span class="mark-tap" style="left:${px(tx - r)};top:${px(ty - r)};width:${px(r * 2)};height:${px(r * 2)};opacity:${(m.alpha * (1 - m.k)).toFixed(3)}"></span>`;
      }
      const [x0, y0] = tz(x * k, y * k);
      const pad = 6 * (g.sw / 470);
      return `<span class="mark-hl" style="left:${px(x0 - pad)};top:${px(y0 - pad)};width:${px(w * k * zoom + pad * 2)};height:${px(hh * k * zoom + pad * 2)};opacity:${m.alpha.toFixed(3)}"></span>`;
    })
    .join("");
  if (marks.__html !== marksHtml) {
    marks.innerHTML = marksHtml;
    marks.__html = marksHtml;
  }
  return g;
}

/** A floating card cropped from a screenshot. rect = [x, y, w, h] in screenshot px. */
export function crop(layer, id, src, rect, { x, y, width, opacity = 1, rot = 0, rotY = 0, scale = 1, radius = 28, z, shadow, extraClass = "" }) {
  const node = el(id, layer, () => {
    const c = h("div", `crop ${extraClass}`);
    c.innerHTML = `<img alt="">`;
    return c;
  });
  const k = width / rect[2];
  const hh = rect[3] * k;
  place(node, { x, y, w: width, hgt: hh, scale, rot, rotY, opacity, z });
  set(node, { borderRadius: `${radius}px`, boxShadow: shadow ?? "0 30px 70px -28px rgba(14,21,51,.5), 0 10px 24px -10px rgba(14,21,51,.3)" });
  const img = node.firstChild;
  if (img.__src !== src) {
    img.src = IMG[src].src;
    img.__src = src;
  }
  set(img, { width: `${SHOT.w * k}px`, transform: `translate(${(-rect[0] * k).toFixed(2)}px, ${(-rect[1] * k).toFixed(2)}px)` });
  return { w: width, h: hh };
}

/* ------------------------------------------------------------ text */
export function text(layer, id, html, cls, o) {
  const node = el(id, layer, () => h("div", cls));
  if (node.__html !== html) {
    node.innerHTML = html;
    node.__html = html;
  }
  place(node, { ...o, w: o.w, hgt: undefined });
  set(node, { width: o.w ? `${o.w}px` : "auto" });
  return node;
}

/**
 * Kinetic line: words rise from a mask one after another, then leave upward.
 * words: array of strings (may contain simple HTML), each animated separately.
 */
export function kinetic(layer, id, words, t, { x, y, w = 960, t0, t1 = Infinity, stagger = 0.09, dur = 0.55, cls = "kin", align = "center", exitDur = 0.35, lineGap } = {}) {
  const node = el(id, layer, () => h("div", `${cls} kin-line`));
  const key = words.join("|");
  if (node.__key !== key) {
    node.innerHTML = words.map((wd) => `<span class="kin-w"><span class="kin-i">${wd}</span></span>`).join(lineGap ? "<br>" : " ");
    node.__key = key;
  }
  place(node, { x, y, w, hgt: undefined });
  set(node, { width: `${w}px`, textAlign: align });
  const inners = node.querySelectorAll(".kin-i");
  let any = 0;
  inners.forEach((span, i) => {
    const a = ease.outQuint(prog(t, t0 + i * stagger, t0 + i * stagger + dur));
    const es = Math.min(stagger * 0.5, 0.06); // words leave together, even when they arrived seconds apart
    const b = Number.isFinite(t1) ? ease.inCubic(prog(t, t1 + i * es, t1 + i * es + exitDur)) : 0;
    const ty = (1 - a) * 105 - b * 105;
    const op = a * (1 - b);
    any = Math.max(any, op);
    set(span, { transform: `translate3d(0, ${ty.toFixed(2)}%, 0)`, opacity: String(op.toFixed(3)) });
  });
  set(node, { opacity: any > 0 ? "1" : "0" });
  return node;
}
