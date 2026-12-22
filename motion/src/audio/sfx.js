/**
 * Synthesized sound effects for the reel — short, soft, tuned to G major so
 * they sit inside the music. No samples, no third-party sounds.
 * Each generator returns a stereo pair [L, R].
 */
import { SR, TAU, biquad, midi, note, noise, osc, rng, shape } from "./dsp.js";

const rand = rng(77);
const pair = (mono, pan = 0) => {
  const a = ((pan + 1) * Math.PI) / 4;
  return [mono.map((v) => v * Math.cos(a) * Math.SQRT2), mono.map((v) => v * Math.sin(a) * Math.SQRT2)];
};
const mixInto = (dst, src, at = 0, gain = 1) => {
  const s0 = Math.round(at * SR);
  for (let c = 0; c < 2; c++) for (let i = 0; i < src[c].length && s0 + i < dst[c].length; i++) dst[c][s0 + i] += src[c][i] * gain;
  return dst;
};
const blank = (sec) => [new Float32Array(Math.round(sec * SR)), new Float32Array(Math.round(sec * SR))];

function sineBell(n0, len = 0.9, decay = 4, fm = 2.0, ratio = 2) {
  const f = midi(typeof n0 === "string" ? note(n0) : n0);
  const n = Math.round(len * SR);
  const out = new Float32Array(n);
  let pc = 0;
  let pm = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    out[i] = Math.sin(TAU * pc + fm * Math.exp(-t * 9) * Math.sin(TAU * pm)) * Math.exp(-t * decay) * Math.min(1, t / 0.002);
    pc = (pc + f / SR) % 1;
    pm = (pm + (f * ratio) / SR) % 1;
  }
  return out;
}

function sweep(len, from, to, q = 1.2, shapeFn = (k) => Math.sin(Math.PI * k) ** 1.5) {
  const n = Math.round(len * SR);
  let x = noise(n, rand);
  x = biquad(x, "bp", (t) => from * (to / from) ** (t / len), q);
  return shape(x, (t) => shapeFn(Math.min(1, t / len)));
}

export const SFX = {
  /** Opening accent: a round low thump + air + a tiny G-major sparkle. */
  open() {
    const n = Math.round(1.4 * SR);
    const thump = new Float32Array(n);
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      ph += (52 + 70 * Math.exp(-t * 20)) / SR;
      thump[i] = Math.sin(TAU * ph) * Math.exp(-t * 6) * 0.9;
    }
    const out = pair(thump);
    mixInto(out, pair(sweep(0.9, 5000, 1800, 0.8, (k) => (1 - k) ** 2), 0), 0, 0.35);
    ["G5", "B5", "D6"].forEach((nm, i) => mixInto(out, pair(sineBell(nm, 1.2, 3.5), (i - 1) * 0.5), 0.05 + i * 0.07, 0.16));
    return out;
  },
  /** Logo reveal: a warm three-note bell arpeggio with a soft air swell. */
  logo() {
    const out = blank(2.2);
    mixInto(out, pair(sweep(0.6, 1200, 6000, 0.9, (k) => k ** 2 * (1 - k ** 8))), 0, 0.22);
    ["D5", "G5", "B5", "D6"].forEach((nm, i) => mixInto(out, pair(sineBell(nm, 1.6, 2.6), (i - 1.5) * 0.3), 0.45 + i * 0.09, 0.2));
    return out;
  },
  /** Gentle whoosh for big transitions (moves left → right). */
  whoosh(len = 0.7) {
    const x = sweep(len, 500, 4200, 1.0, (k) => Math.sin(Math.PI * k) ** 2);
    const L = x.map((v, i) => v * Math.cos(((i / x.length) * Math.PI) / 2));
    const R = x.map((v, i) => v * Math.sin(((i / x.length) * Math.PI) / 2));
    return [L.map((v) => v * 0.8), R.map((v) => v * 0.8)];
  },
  /** Soft UI tap. */
  tap() {
    const n = Math.round(0.12 * SR);
    const s = shape(osc("sine", 1760, n), (t) => Math.exp(-t * 70));
    const nz = shape(biquad(noise(n, rand), "hp", 3000), (t) => Math.exp(-t * 300) * 0.4);
    return pair(s.map((v, i) => v * 0.6 + nz[i]));
  },
  /** Microphone on: two rising tones (D5 → G5). */
  micOn() {
    const out = blank(1.2);
    mixInto(out, pair(sineBell("D5", 0.7, 6, 0.6)), 0, 0.3);
    mixInto(out, pair(sineBell("G5", 0.9, 5, 0.6)), 0.11, 0.3);
    return out;
  },
  /** Breathy texture that sits under the listening waveform. */
  listen(len = 2.4) {
    const x = biquad(noise(Math.round(len * SR), rand), "bp", (t) => 900 + 500 * Math.sin(t * 7), 0.7);
    return pair(shape(x, (t) => 0.18 * Math.sin((Math.PI * t) / len) ** 2 * (0.6 + 0.4 * Math.sin(t * 13))));
  },
  /** Words turning into digits: quick ascending ticks on the G major scale. */
  digits() {
    const out = blank(1.4);
    const scale = ["G5", "A5", "B5", "D6", "E6", "G6", "D6", "G6"];
    scale.forEach((nm, i) => mixInto(out, pair(sineBell(nm, 0.25, 22, 0.4), i % 2 ? 0.3 : -0.3), i * 0.085, 0.12));
    return out;
  },
  /** A card forms: low pop + short swish. */
  card() {
    const out = blank(0.8);
    const n = Math.round(0.3 * SR);
    let ph = 0;
    const pop = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      ph += (180 + 220 * Math.exp(-t * 40)) / SR;
      pop[i] = Math.sin(TAU * ph) * Math.exp(-t * 18);
    }
    mixInto(out, pair(sweep(0.35, 2500, 900, 1.1, (k) => (1 - k) * Math.sqrt(k))), 0, 0.25);
    mixInto(out, pair(pop), 0.18, 0.4);
    return out;
  },
  /** Saved: a satisfying, restrained success chime (G5 B5 D6). */
  saved() {
    const out = blank(1.8);
    ["G5", "B5", "D6"].forEach((nm, i) => mixInto(out, pair(sineBell(nm, 1.3, 3.2, 1.2, 3), (i - 1) * 0.25), i * 0.075, 0.26));
    return out;
  },
  /** Panel reveal (story chapters): airy swish. */
  panel() {
    return pair(sweep(0.45, 3800, 1400, 0.9, (k) => Math.sin(Math.PI * k) ** 1.2).map((v) => v * 0.7));
  },
  /** Chart lines and bars moving: rising filtered noise + a soft tonal glide. */
  chart(len = 1.0) {
    const out = blank(len + 0.3);
    mixInto(out, pair(sweep(len, 600, 3200, 1.3, (k) => Math.sin(Math.PI * k) ** 2)), 0, 0.35);
    const n = Math.round(len * SR);
    const gl = shape(osc("sine", (t) => midi(note("G4")) * 2 ** ((t / len) * (7 / 12)), n), (t) => 0.12 * Math.sin((Math.PI * t) / len) ** 2);
    mixInto(out, pair(gl), 0, 1);
    return out;
  },
  /** Filter chips snapping into place. */
  chip() {
    const out = blank(0.5);
    mixInto(out, SFX.tap(), 0, 0.7);
    mixInto(out, SFX.tap(), 0.09, 0.5);
    return out;
  },
  /** Typing in the search field. */
  typing(keys = 4) {
    const out = blank(0.15 * keys + 0.2);
    for (let i = 0; i < keys; i++) mixInto(out, SFX.tap(), i * 0.13, 0.35);
    return out;
  },
  /** Savings progress: gentle ascending plucks (G major pentatonic). */
  progress() {
    const out = blank(2.0);
    ["G4", "A4", "B4", "D5", "E5", "G5"].forEach((nm, i) => mixInto(out, pair(sineBell(nm, 0.5, 8, 0.8), (i - 2.5) * 0.15), i * 0.12, 0.17));
    return out;
  },
  /** Assistant answer: a friendly two-note "bloop" (E5 → G5). */
  answer() {
    const out = blank(0.9);
    mixInto(out, pair(sineBell("E5", 0.5, 9, 0.5)), 0, 0.28);
    mixInto(out, pair(sineBell("G5", 0.6, 7, 0.5)), 0.09, 0.28);
    return out;
  },
  /** Theme flip: a soft click + down-sweep. */
  theme() {
    const out = blank(0.9);
    mixInto(out, SFX.tap(), 0, 0.7);
    mixInto(out, pair(sweep(0.6, 3000, 700, 1.0, (k) => Math.sin(Math.PI * k))), 0.05, 0.25);
    return out;
  },
  /** QR / call-to-action reveal: a calm bell + air. */
  qr() {
    const out = blank(2.4);
    mixInto(out, pair(sweep(0.5, 1500, 5000, 0.9, (k) => k * (1 - k) * 4)), 0, 0.15);
    ["B4", "D5", "G5"].forEach((nm, i) => mixInto(out, pair(sineBell(nm, 2.0, 1.8, 0.8), (i - 1) * 0.3), 0.2 + i * 0.05, 0.16));
    return out;
  },
  /** Money leaking out of the coin: one short, falling blip. */
  blip(nm = "E6") {
    const out = blank(0.5);
    mixInto(out, pair(sineBell(nm, 0.35, 16, 0.7)), 0, 0.22);
    mixInto(out, pair(sineBell(note(nm) - 5, 0.3, 18, 0.5)), 0.05, 0.12);
    return out;
  },
  /** Savings progress after the key lift (A major pentatonic). */
  progressA() {
    const out = blank(2.0);
    ["A4", "B4", "C#5", "E5", "F#5", "A5"].forEach((nm, i) => mixInto(out, pair(sineBell(nm, 0.5, 8, 0.8), (i - 2.5) * 0.15), i * 0.12, 0.17));
    return out;
  },
  /** Deposit confirmed (A major). */
  savedA() {
    const out = blank(1.8);
    ["A5", "C#6", "E6"].forEach((nm, i) => mixInto(out, pair(sineBell(nm, 1.3, 3.2, 1.2, 3), (i - 1) * 0.25), i * 0.075, 0.24));
    return out;
  },
  /** End card (A major): a calm bell + air. */
  qrA() {
    const out = blank(2.4);
    mixInto(out, pair(sweep(0.5, 1500, 5000, 0.9, (k) => k * (1 - k) * 4)), 0, 0.15);
    ["C#5", "E5", "A5"].forEach((nm, i) => mixInto(out, pair(sineBell(nm, 2.0, 1.8, 0.8), (i - 1) * 0.3), 0.2 + i * 0.05, 0.16));
    return out;
  },
  /** Salary in: a bright register "ka-ching" (bell pair + coin shimmer). */
  kaching() {
    const out = blank(1.6);
    mixInto(out, pair(sineBell("G6", 0.9, 5, 1.5, 3.01), -0.15), 0, 0.22);
    mixInto(out, pair(sineBell("D7", 1.0, 4, 1.2, 2.76), 0.15), 0.07, 0.2);
    for (let i = 0; i < 7; i++) mixInto(out, pair(sineBell(note("B6") + [0, 3, 5, 7, 10, 12, 15][i], 0.25, 18, 1.8, 3.3), (i % 2 ? 0.4 : -0.4)), 0.12 + i * 0.035, 0.08);
    return out;
  },
  /** A coin dropping into savings: two short metallic clinks. */
  coin() {
    const out = blank(0.8);
    mixInto(out, pair(sineBell("E7", 0.4, 12, 2.2, 2.4), -0.1), 0, 0.16);
    mixInto(out, pair(sineBell("B6", 0.5, 10, 2.0, 2.7), 0.1), 0.09, 0.13);
    return out;
  },
  /** MAUNG accent: a small playful hop (two quick soft plucks). */
  hop() {
    const out = blank(0.6);
    mixInto(out, pair(sineBell("B4", 0.3, 14, 0.5), -0.2), 0, 0.2);
    mixInto(out, pair(sineBell("E5", 0.35, 12, 0.5), 0.2), 0.07, 0.2);
    return out;
  },
};
