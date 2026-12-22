/**
 * Small deterministic DSP toolkit for the original SI-MAUNG score and sound
 * design. Everything renders offline into Float32Array buffers at 48 kHz.
 */
export const SR = 48000;
export const TAU = Math.PI * 2;

export const db = (x) => 10 ** (x / 20);
export const midi = (n) => 440 * 2 ** ((n - 69) / 12);
const NOTE_INDEX = { C: 0, "C#": 1, Db: 1, D: 2, "D#": 3, Eb: 3, E: 4, F: 5, "F#": 6, Gb: 6, G: 7, "G#": 8, Ab: 8, A: 9, "A#": 10, Bb: 10, B: 11 };
/** "F#4" → MIDI number */
export function note(name) {
  const m = /^([A-G][#b]?)(-?\d)$/.exec(name);
  if (!m) throw new Error(`nada tidak dikenal: ${name}`);
  return NOTE_INDEX[m[1]] + (Number(m[2]) + 1) * 12;
}

/** Seeded PRNG (mulberry32) so every render is identical. */
export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function stereo(seconds) {
  const n = Math.ceil(seconds * SR);
  return [new Float32Array(n), new Float32Array(n)];
}

/** Add a mono buffer into a stereo bus with equal-power pan (-1..1) and gain. */
export function addMono(bus, mono, startSec, gain = 1, pan = 0) {
  const s0 = Math.round(startSec * SR);
  const a = ((pan + 1) * Math.PI) / 4;
  const gl = Math.cos(a) * gain * Math.SQRT2;
  const gr = Math.sin(a) * gain * Math.SQRT2;
  const [L, R] = bus;
  for (let i = 0; i < mono.length; i++) {
    const j = s0 + i;
    if (j < 0) continue;
    if (j >= L.length) break;
    L[j] += mono[i] * gl;
    R[j] += mono[i] * gr;
  }
}

export function addStereo(bus, src, startSec = 0, gain = 1) {
  const s0 = Math.round(startSec * SR);
  for (let c = 0; c < 2; c++) {
    const d = bus[c];
    const s = src[c];
    for (let i = 0; i < s.length; i++) {
      const j = s0 + i;
      if (j < 0) continue;
      if (j >= d.length) break;
      d[j] += s[i] * gain;
    }
  }
}

/* ---------------- oscillators (polyBLEP, band-limited) ---------------- */
function polyBlep(t, dt) {
  if (t < dt) {
    t /= dt;
    return t + t - t * t - 1;
  }
  if (t > 1 - dt) {
    t = (t - 1) / dt;
    return t * t + t + t + 1;
  }
  return 0;
}

export function osc(type, freqFn, n, phase0 = 0) {
  const out = new Float32Array(n);
  let ph = phase0;
  for (let i = 0; i < n; i++) {
    const f = typeof freqFn === "function" ? freqFn(i / SR) : freqFn;
    const dt = f / SR;
    let v;
    if (type === "sine") v = Math.sin(TAU * ph);
    else if (type === "saw") v = 2 * ph - 1 - polyBlep(ph, dt);
    else if (type === "square") {
      v = ph < 0.5 ? 1 : -1;
      v += polyBlep(ph, dt) - polyBlep((ph + 0.5) % 1, dt);
    } else if (type === "tri") v = 1 - 4 * Math.abs(Math.round(ph - 0.25) - (ph - 0.25));
    else throw new Error(type);
    out[i] = v;
    ph += dt;
    if (ph >= 1) ph -= 1;
  }
  return out;
}

export function noise(n, rand) {
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = rand() * 2 - 1;
  return out;
}

/* ---------------- biquad (RBJ) with optional time-varying cutoff ---------------- */
export function biquad(input, type, cutoff, q = 0.707, gainDb = 0) {
  const out = new Float32Array(input.length);
  let b0, b1, b2, a1, a2;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  const update = (fc) => {
    const f = Math.min(Math.max(fc, 20), SR * 0.45);
    const w = (TAU * f) / SR;
    const cw = Math.cos(w);
    const sw = Math.sin(w);
    const alpha = sw / (2 * q);
    const A = 10 ** (gainDb / 40);
    let c0, c1, c2, d0, d1, d2;
    if (type === "lp") [c0, c1, c2, d0, d1, d2] = [(1 - cw) / 2, 1 - cw, (1 - cw) / 2, 1 + alpha, -2 * cw, 1 - alpha];
    else if (type === "hp") [c0, c1, c2, d0, d1, d2] = [(1 + cw) / 2, -(1 + cw), (1 + cw) / 2, 1 + alpha, -2 * cw, 1 - alpha];
    else if (type === "bp") [c0, c1, c2, d0, d1, d2] = [alpha, 0, -alpha, 1 + alpha, -2 * cw, 1 - alpha];
    else if (type === "peak") [c0, c1, c2, d0, d1, d2] = [1 + alpha * A, -2 * cw, 1 - alpha * A, 1 + alpha / A, -2 * cw, 1 - alpha / A];
    else if (type === "lowshelf" || type === "highshelf") {
      const sq = 2 * Math.sqrt(A) * alpha;
      if (type === "lowshelf") [c0, c1, c2, d0, d1, d2] = [A * (A + 1 - (A - 1) * cw + sq), 2 * A * (A - 1 - (A + 1) * cw), A * (A + 1 - (A - 1) * cw - sq), A + 1 + (A - 1) * cw + sq, -2 * (A - 1 + (A + 1) * cw), A + 1 + (A - 1) * cw - sq];
      else [c0, c1, c2, d0, d1, d2] = [A * (A + 1 + (A - 1) * cw + sq), -2 * A * (A - 1 + (A + 1) * cw), A * (A + 1 + (A - 1) * cw - sq), A + 1 - (A - 1) * cw + sq, 2 * (A - 1 - (A + 1) * cw), A + 1 - (A - 1) * cw - sq];
    } else throw new Error(type);
    b0 = c0 / d0;
    b1 = c1 / d0;
    b2 = c2 / d0;
    a1 = d1 / d0;
    a2 = d2 / d0;
  };
  const varying = typeof cutoff === "function";
  update(varying ? cutoff(0) : cutoff);
  for (let i = 0; i < input.length; i++) {
    if (varying && (i & 31) === 0) update(cutoff(i / SR));
    const x = input[i];
    const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
    out[i] = y;
  }
  return out;
}

/** Apply an amplitude envelope function env(tSeconds) in place. */
export function shape(buf, env) {
  for (let i = 0; i < buf.length; i++) buf[i] *= env(i / SR);
  return buf;
}

/** Attack–decay–sustain–release envelope for a note of `dur` seconds. */
export const adsr = (a, d, s, r, dur) => (t) => {
  if (t < a) return t / a;
  if (t < a + d) return 1 - (1 - s) * ((t - a) / d);
  if (t < dur) return s;
  const k = (t - dur) / r;
  return k >= 1 ? 0 : s * (1 - k) * (1 - k);
};

export const softClip = (buf, drive = 1) => {
  const n = Math.tanh(drive);
  for (let i = 0; i < buf.length; i++) buf[i] = Math.tanh(buf[i] * drive) / n;
  return buf;
};

/* ---------------- Freeverb-style stereo reverb ---------------- */
export function reverb(bus, { room = 0.82, damp = 0.35, wet = 0.25, width = 1, predelay = 0.012 } = {}) {
  const combT = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617].map((x) => Math.round((x * SR) / 44100));
  const apT = [556, 441, 341, 225].map((x) => Math.round((x * SR) / 44100));
  const spread = Math.round((23 * SR) / 44100);
  const n = bus[0].length;
  const out = [new Float32Array(n), new Float32Array(n)];
  const pd = Math.round(predelay * SR);
  for (let c = 0; c < 2; c++) {
    const combs = combT.map((t) => ({ buf: new Float32Array(t + c * spread), i: 0, store: 0 }));
    const aps = apT.map((t) => ({ buf: new Float32Array(t + c * spread), i: 0 }));
    const src = bus[c];
    const dst = out[c];
    for (let s = 0; s < n; s++) {
      const x = (s >= pd ? (bus[0][s - pd] + bus[1][s - pd]) * 0.5 : 0) * 0.015;
      let y = 0;
      for (const cb of combs) {
        const o = cb.buf[cb.i];
        cb.store = o * (1 - damp) + cb.store * damp;
        cb.buf[cb.i] = x + cb.store * room;
        cb.i = (cb.i + 1) % cb.buf.length;
        y += o;
      }
      for (const ap of aps) {
        const b = ap.buf[ap.i];
        const o = -y + b;
        ap.buf[ap.i] = y + b * 0.5;
        ap.i = (ap.i + 1) % ap.buf.length;
        y = o;
      }
      dst[s] = y;
    }
    void src;
  }
  // width + wet
  for (let s = 0; s < n; s++) {
    const l = out[0][s];
    const r = out[1][s];
    const w1 = wet * (width / 2 + 0.5);
    const w2 = wet * ((1 - width) / 2);
    out[0][s] = l * w1 + r * w2;
    out[1][s] = r * w1 + l * w2;
  }
  return out;
}

/** Ping-pong delay (stereo in → stereo wet out). */
export function pingPong(bus, { time = 0.375, feedback = 0.3, wet = 0.2, tone = 3500 } = {}) {
  const d = Math.round(time * SR);
  const n = bus[0].length;
  const out = [new Float32Array(n), new Float32Array(n)];
  const bl = new Float32Array(d);
  const br = new Float32Array(d);
  let i = 0;
  let lpL = 0;
  let lpR = 0;
  const k = Math.exp((-TAU * tone) / SR);
  for (let s = 0; s < n; s++) {
    const inp = (bus[0][s] + bus[1][s]) * 0.5;
    const dl = bl[i];
    const dr = br[i];
    lpL = dl * (1 - k) + lpL * k;
    lpR = dr * (1 - k) + lpR * k;
    bl[i] = inp + lpR * feedback;
    br[i] = lpL * feedback;
    out[0][s] = lpL * wet;
    out[1][s] = lpR * wet;
    i = (i + 1) % d;
  }
  return out;
}

/** Smoothed envelope follower (RMS-ish) of a mono signal, per sample. */
export function follower(sig, attack = 0.01, release = 0.25) {
  const out = new Float32Array(sig.length);
  const ka = Math.exp(-1 / (attack * SR));
  const kr = Math.exp(-1 / (release * SR));
  let e = 0;
  for (let i = 0; i < sig.length; i++) {
    const x = Math.abs(sig[i]);
    e = x > e ? x + (e - x) * ka : x + (e - x) * kr;
    out[i] = e;
  }
  return out;
}

/** Gentle stereo bus compressor (linked, feed-forward). */
export function compress(bus, { threshold = -16, ratio = 2, attack = 0.015, release = 0.2, makeup = 0 } = {}) {
  const n = bus[0].length;
  const ka = Math.exp(-1 / (attack * SR));
  const kr = Math.exp(-1 / (release * SR));
  let env = 0;
  for (let i = 0; i < n; i++) {
    const x = Math.max(Math.abs(bus[0][i]), Math.abs(bus[1][i]));
    env = x > env ? x + (env - x) * ka : x + (env - x) * kr;
    const lvl = 20 * Math.log10(env + 1e-9);
    const over = lvl - threshold;
    const g = db((over > 0 ? -over * (1 - 1 / ratio) : 0) + makeup);
    bus[0][i] *= g;
    bus[1][i] *= g;
  }
  return bus;
}

/** Look-ahead peak limiter (sample peak, conservative ceiling for true peak). */
export function limit(bus, { ceiling = -1.5, lookahead = 0.005, release = 0.08 } = {}) {
  const n = bus[0].length;
  const la = Math.round(lookahead * SR);
  const c = db(ceiling);
  const need = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const p = Math.max(Math.abs(bus[0][i]), Math.abs(bus[1][i]));
    need[i] = p > c ? c / p : 1;
  }
  // minimum over the look-ahead window, then smooth release
  const gain = new Float32Array(n);
  let g = 1;
  const kr = Math.exp(-1 / (release * SR));
  const dq = [];
  for (let i = 0; i < n + la; i++) {
    if (i < n) {
      while (dq.length && need[dq[dq.length - 1]] >= need[i]) dq.pop();
      dq.push(i);
    }
    const j = i - la;
    if (j < 0) continue;
    while (dq.length && dq[0] < j) dq.shift();
    const target = dq.length ? need[dq[0]] : 1;
    g = target < g ? target : target + (g - target) * kr;
    gain[j] = g;
  }
  for (let i = 0; i < n; i++) {
    bus[0][i] *= gain[i];
    bus[1][i] *= gain[i];
  }
  return bus;
}
