/**
 * “Uang Bergerak” — original instrumental for the SI-MAUNG Product Reel.
 * Bright dance-pop, 128 BPM, 48 bars = exactly 90 s. Composed and
 * synthesized in code (oscillators + noise, no samples, no loops, no
 * vocals, no speech). Deterministic: the same code renders the same audio.
 *
 * Form (bars are 0-based and match src/timeline.js):
 *   0–3   hook        — drums + bass + hook from the very first beat
 *   4–8   verse       — groove, chord stabs, arpeggio (hook rests)
 *   9     verse       — filter starts to close (the mic sheet opens)
 *   10–11 breakdown   — no kick/bass while the app is "listening"; riser + roll
 *   12–17 drop A      — the transaction lands: full groove + hook + bell
 *   18    build       — snare roll, riser
 *   19–26 chorus      — dashboard: everything, crash every 4 bars
 *   27    break       — drums out, filtered chords, riser
 *   28–35 lift        — savings: modulation up a whole step (G → A)
 *   36–41 recap       — peak energy, accents on the recap cuts
 *   42–45 outro groove — call to action: no lead at first, room for the end card
 *   46    cadence     — IV–V
 *   47    final hit   — I, rings out and decays fully before 90 s
 * Progression: vi–IV–I–V (Em–C–G–D; after the lift F#m–D–A–E).
 */
import { SR, TAU, adsr, addMono, addStereo, biquad, db, midi, note, noise, osc, pingPong, reverb, rng, shape, softClip, stereo } from "./dsp.js";

export const BPM = 128;
const STEP = 60 / BPM / 4; // 16th = 0.1171875 s
const BAR = STEP * 16; // 1.875 s
const BARS = 48;
const SECONDS = 90;

/* --------------------------------------------------------------- harmony (in G; +2 semitones after the lift) */
const CH = {
  Em: { root: "E2", stab: ["G4", "B4", "E5"], pad: ["E3", "B3", "G4"], arp: ["E5", "G5", "B5", "G5"] },
  C: { root: "C2", stab: ["G4", "C5", "E5"], pad: ["C3", "G3", "E4"], arp: ["E5", "G5", "C6", "G5"] },
  G: { root: "G2", stab: ["G4", "B4", "D5"], pad: ["G3", "D4", "B4"], arp: ["D5", "G5", "B5", "G5"] },
  D: { root: "D2", stab: ["F#4", "A4", "D5"], pad: ["D3", "A3", "F#4"], arp: ["D5", "F#5", "A5", "F#5"] },
};
const LOOP = ["Em", "C", "G", "D"];
const LIFT = 28;
const tr = (k) => (k >= LIFT ? 2 : 0);
/** chords of bar k: [name, startStep, lengthSteps][] */
function chords(k) {
  if (k === 46) return [["C", 0, 8], ["D", 8, 8]];
  if (k === 47) return [["G", 0, 16]];
  return [[LOOP[k % 4], 0, 16]];
}

/* --------------------------------------------------------------- the hook (step, note, length in 16ths), one bar per chord */
const HOOK = [
  [[0, "B4", 2], [2, "B4", 1], [3, "D5", 2], [6, "E5", 2], [8, "D5", 1], [10, "B4", 2], [12, "G4", 2], [14, "A4", 2]],
  [[0, "E5", 2], [2, "E5", 1], [3, "D5", 2], [6, "C5", 2], [8, "B4", 1], [10, "G4", 2], [12, "E5", 4]],
  [[0, "B4", 2], [2, "B4", 1], [3, "D5", 2], [6, "G5", 2], [8, "F#5", 1], [10, "D5", 2], [12, "B4", 2], [14, "D5", 2]],
  [[0, "F#5", 3], [3, "E5", 1], [4, "D5", 2], [6, "A4", 2], [8, "D5", 2], [10, "E5", 2], [12, "F#5", 4]],
];
const CADENCE = [[0, "E5", 2], [2, "D5", 2], [4, "C5", 2], [6, "E5", 2], [8, "F#5", 2], [10, "E5", 2], [12, "D5", 2], [14, "F#5", 2]];
const FINAL = [[0, "G5", 16]];

/* --------------------------------------------------------------- arrangement */
const SECTION = (k) =>
  k <= 3 ? "hook" : k <= 9 ? "verse" : k <= 11 ? "breakdown" : k <= 17 ? "dropA" : k === 18 ? "build" : k <= 26 ? "chorus" : k === 27 ? "break" : k <= 35 ? "lift" : k <= 41 ? "recap" : k <= 45 ? "outro" : k === 46 ? "cadence" : "final";
function layers(k) {
  const s = SECTION(k);
  const full = { kick: 1, clap: 1, hats: 1, open: 1, shaker: 0, bass: "gallop", stab: 1, arp: 0.8, pad: 0.4, lead: 1, bell: 0, filter: 1 };
  switch (s) {
    case "hook": return { ...full, open: k >= 2 ? 1 : 0, arp: 0, pad: 0, bass: "pulse", stab: 0.7, lead: 1, bell: k >= 2 ? 0.5 : 0 };
    case "verse": return { ...full, lead: 0, arp: 1, pad: 0.3, filter: k === 9 ? 0.55 : 1, open: k === 4 ? 0 : 1 };
    case "breakdown": return { kick: 0, clap: k === 11 ? 0.8 : 0.6, hats: 0.8, open: 0, shaker: 1, bass: "held", bassGain: 0.6, stab: 2.2, arp: 2, pad: 3.2, lead: 0, bell: 0, filter: 0.6 };
    case "dropA": return { ...full, bell: 0.6, arp: 0.7 };
    case "build": return { ...full, kick: 0.9, open: 0, lead: 0, arp: 1, bell: 0, pad: 0.8, filter: 0.7, bass: "held" };
    case "chorus": return { ...full, bell: 0.7, shaker: 0.6, pad: 0.5 };
    case "break": return { kick: 0, clap: 0.6, hats: 0.8, open: 0, shaker: 1, bass: "held", bassGain: 0.6, stab: 2.2, arp: 1.6, pad: 3.2, lead: 0, bell: 0, filter: 0.6 };
    case "lift": return { ...full, bell: 0.8, shaker: 0.8, pad: 0.6 };
    case "recap": return { ...full, bell: 0.8, shaker: 0.8, pad: 0.6 };
    case "outro": return { ...full, lead: k >= 44 ? 0.75 : 0, bell: 0, arp: 0.6, shaker: 0.5, pad: 0.5 };
    case "cadence": return { ...full, lead: 0.85, bell: 0.5, arp: 0, shaker: 0, open: 0 };
    default: return { kick: 0, clap: 0, hats: 0, open: 0, shaker: 0, bass: "final", stab: 1, arp: 0, pad: 1, lead: 0.8, bell: 0.9, filter: 1 };
  }
}
const CRASH_BARS = new Set([0, 4, 12, 19, 23, 28, 32, 36, 38, 40, 42, 47]);
const FILL_BARS = new Set([3, 8, 17, 35, 41, 45]);

/* --------------------------------------------------------------- instruments */
function kick(vel, rand) {
  const n = Math.round(0.4 * SR);
  const out = new Float32Array(n);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    ph += (48 + 140 * Math.exp(-t * 40)) / SR;
    const body = Math.sin(TAU * ph) * Math.exp(-t * 8.5);
    const click = t < 0.003 ? (rand() * 2 - 1) * (1 - t / 0.003) * 0.5 : 0;
    out[i] = Math.tanh((body + click) * 1.8) * vel;
  }
  return out;
}
function clap(vel, rand) {
  const n = Math.round(0.3 * SR);
  let x = noise(n, rand);
  x = shape(x, (t) => {
    let e = 0;
    for (const b of [0, 0.01, 0.021]) if (t >= b) e = Math.max(e, Math.exp(-(t - b) * 180));
    if (t > 0.023) e = Math.max(e, 0.6 * Math.exp(-(t - 0.023) * 24));
    return e;
  });
  x = biquad(biquad(x, "bp", 1250, 0.7), "hp", 520);
  const body = shape(osc("sine", 190, n), (t) => 0.3 * Math.exp(-t * 34));
  for (let i = 0; i < n; i++) x[i] = (x[i] * 1.7 + body[i]) * vel;
  return x;
}
function snare(vel, rand) {
  const n = Math.round(0.22 * SR);
  let x = noise(n, rand);
  x = biquad(x, "bp", 3200, 0.6);
  x = shape(x, (t) => Math.exp(-t * 26));
  const body = shape(osc("tri", (t) => 210 * (1 + 0.4 * Math.exp(-t * 60)), n), (t) => 0.45 * Math.exp(-t * 30));
  for (let i = 0; i < n; i++) x[i] = (x[i] * 1.3 + body[i]) * vel;
  return x;
}
function hat(vel, rand, open = false) {
  const n = Math.round((open ? 0.32 : 0.07) * SR);
  const freqs = [205.3, 304.4, 369.6, 522.7, 540.0, 800.0].map((f) => f * 1.45);
  const metal = new Float32Array(n);
  for (const f of freqs) {
    const sq = osc("square", f, n, rand());
    for (let i = 0; i < n; i++) metal[i] += sq[i] / 6;
  }
  const nz = noise(n, rand);
  for (let i = 0; i < n; i++) metal[i] = metal[i] * 0.5 + nz[i] * 0.5;
  let x = biquad(biquad(metal, "bp", 10000, 0.5), "hp", 7000);
  x = shape(x, (t) => Math.exp(-t * (open ? 12 : 75)));
  for (let i = 0; i < n; i++) x[i] *= vel;
  return x;
}
function shaker(vel, rand) {
  const n = Math.round(0.07 * SR);
  let x = noise(n, rand);
  x = biquad(biquad(x, "bp", 6500, 0.9), "hp", 3800);
  return shape(x, (t) => (t < 0.01 ? t / 0.01 : Math.exp(-(t - 0.01) * 55)) * vel);
}
function crash(vel, rand, len = 2.2) {
  const n = Math.round(len * SR);
  let x = noise(n, rand);
  x = biquad(biquad(x, "hp", 5200), "peak", 8000, 0.8, 4);
  return shape(x, (t) => vel * (t < 0.002 ? t / 0.002 : 1) * Math.exp(-t * (2.6 / len) * 1.6));
}
function riser(len, rand) {
  const n = Math.round(len * SR);
  let x = noise(n, rand);
  x = biquad(x, "bp", (t) => 400 * (9000 / 400) ** (t / len), 1.4);
  return shape(x, (t) => (t / len) ** 2.2);
}
function impact() {
  const n = Math.round(1.3 * SR);
  const out = new Float32Array(n);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    ph += (40 + 60 * Math.exp(-t * 16)) / SR;
    out[i] = Math.sin(TAU * ph) * Math.exp(-t * 3.6);
  }
  return out;
}
function bass(n0, dur, vel) {
  const f = midi(n0);
  const n = Math.round((dur + 0.05) * SR);
  const saw = osc("saw", f, n);
  const sq = osc("square", f * 0.5, n);
  const sub = osc("sine", f, n);
  const mix = new Float32Array(n);
  for (let i = 0; i < n; i++) mix[i] = saw[i] * 0.5 + sq[i] * 0.15 + sub[i] * 0.85;
  let x = biquad(mix, "lp", (t) => 300 + 2400 * Math.exp(-t * 18), 1.1);
  x = shape(x, adsr(0.003, 0.12, 0.7, 0.04, dur));
  softClip(x, 1.6);
  for (let i = 0; i < n; i++) x[i] *= vel;
  return x;
}
function stab(n0, dur, vel, rand, cutoff = 1) {
  const f = midi(n0);
  const n = Math.round((dur + 0.18) * SR);
  const out = new Float32Array(n);
  for (const c of [-14, -6, 0, 7, 15]) {
    const s = osc("saw", f * 2 ** (c / 1200), n, rand());
    for (let i = 0; i < n; i++) out[i] += s[i] / 5;
  }
  const x = biquad(out, "lp", (t) => (900 + 5200 * Math.exp(-t * 11)) * cutoff, 0.9);
  return shape(x, (t) => vel * (t < 0.004 ? t / 0.004 : 1) * Math.exp(-t * 3.2) * (t < dur ? 1 : Math.max(0, 1 - (t - dur) / 0.18)));
}
function pad(n0, dur, vel, cutoff = 1) {
  const f = midi(n0);
  const rel = 0.8;
  const n = Math.round((dur + rel) * SR);
  const out = new Float32Array(n);
  for (const c of [-9, 0, 9]) {
    const s = osc("saw", f * 2 ** (c / 1200), n, (c + 20) / 40);
    for (let i = 0; i < n; i++) out[i] += s[i] / 3;
  }
  const x = biquad(out, "lp", (t) => (1400 + 400 * Math.sin(t * 1.3)) * cutoff, 0.6);
  return shape(x, (t) => vel * (t < 0.3 ? t / 0.3 : 1) * (t < dur ? 1 : Math.max(0, 1 - (t - dur) / rel)));
}
function pluck(n0, dur, vel) {
  const f = midi(n0);
  const n = Math.round((dur + 0.25) * SR);
  const sq = osc("square", f, n);
  const sw = osc("saw", f * 1.004, n);
  const mix = new Float32Array(n);
  for (let i = 0; i < n; i++) mix[i] = sq[i] * 0.4 + sw[i] * 0.6;
  const x = biquad(mix, "lp", (t) => 900 + 4200 * Math.exp(-t * 8), 1.1);
  return shape(x, (t) => vel * (t < 0.003 ? t / 0.003 : 1) * Math.exp(-t * 2.2) * (t < dur ? 1 : Math.max(0, 1 - (t - dur) / 0.12)));
}
function bell(n0, dur, vel, ring = 1.3) {
  const f = midi(n0);
  const n = Math.round((dur + ring) * SR);
  const out = new Float32Array(n);
  let pc = 0;
  let pm = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const idx = 1.3 * Math.exp(-t * 3.4);
    out[i] = Math.sin(TAU * pc + idx * Math.sin(TAU * pm)) * Math.exp(-t * (2.2 / ring) * 1.4) * (t < 0.002 ? t / 0.002 : 1) * vel;
    pc = (pc + f / SR) % 1;
    pm = (pm + (f * 3.5) / SR) % 1;
  }
  return out;
}
function arpNote(n0, vel) {
  const f = midi(n0);
  const n = Math.round(0.24 * SR);
  const s = osc("tri", f, n);
  const q = osc("square", f, n);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = (s[i] * 0.7 + q[i] * 0.12) * Math.exp(-(i / SR) * 16) * (i < 72 ? i / 72 : 1) * vel;
  return biquad(out, "lp", 6000, 0.7);
}

/* --------------------------------------------------------------- render */
export function renderScore({ debugBuses = false } = {}) {
  const drums = stereo(SECONDS);
  const bassBus = stereo(SECONDS);
  const chordBus = stereo(SECONDS);
  const leadBus = stereo(SECONDS);
  const fxBus = stereo(SECONDS);
  const rand = rng(2026);
  const at = (k, step) => k * BAR + step * STEP;
  const human = () => (rand() - 0.5) * 0.003;
  const kicks = [];
  const plan = [];

  for (let k = 0; k < BARS; k++) {
    const A = layers(k);
    const T = tr(k);
    const fill = FILL_BARS.has(k);
    // ---------------- drums
    for (let beat = 0; beat < 4; beat++) {
      const st = beat * 4;
      const inFill = fill && beat >= 2;
      if (A.kick && !(k === 18 && beat % 2 === 1)) {
        addMono(drums, kick(A.kick, rand), at(k, st), db(-4.5));
        kicks.push(at(k, st));
      }
      if (A.clap && (beat === 1 || beat === 3) && !inFill) addMono(drums, clap(0.95 * A.clap, rand), at(k, st) + 0.003 + human(), db(-10.5), 0.04);
    }
    if (k === 47) {
      addMono(drums, kick(1, rand), at(k, 0), db(-3.5));
      kicks.push(at(k, 0));
    }
    for (let st = 0; st < 16; st++) {
      if (A.hats && st % 4 === 2) addMono(drums, hat(0.95, rand), at(k, st) + human(), db(-21) * A.hats, 0.2);
      else if (A.hats && st % 2 === 1 && SECTION(k) !== "hook") addMono(drums, hat(0.45, rand), at(k, st) + human(), db(-29) * A.hats, -0.2);
      if (A.open && st % 4 === 2 && st !== 14) addMono(drums, hat(0.75, rand, true), at(k, st) + 0.004, db(-27) * A.open, 0.25);
      if (A.shaker) addMono(drums, shaker(st % 4 === 2 ? 1 : 0.55, rand), at(k, st) + human(), db(-30) * A.shaker, -0.35);
    }
    // fills: 16th snare run on the last two beats, rising
    if (fill) for (let st = 8; st < 16; st++) addMono(drums, snare(0.45 + (st - 8) * 0.07, rand), at(k, st) + human(), db(-15), (st % 2 ? 0.15 : -0.15));
    // build / breakdown rolls
    if (k === 11 || k === 18) {
      for (let st = 0; st < 16; st++) {
        const dens = st < 8 ? 2 : 1;
        if (st % dens === 0) addMono(drums, snare(0.25 + (st / 16) * 0.65, rand), at(k, st) + human(), db(-16), 0);
      }
    }
    if (CRASH_BARS.has(k)) {
      addMono(drums, crash(k === 47 ? 1 : 0.85, rand, k === 47 ? 1.4 : 2.2), at(k, 0), db(k === 47 ? -17 : -19), -0.25);
      addMono(drums, crash(0.8, rand, k === 47 ? 1.4 : 2.0), at(k, 0) + 0.006, db(-21), 0.3);
    }
    // ---------------- harmony
    for (const [name, s0, len] of chords(k)) {
      const ch = CH[name];
      const root = note(ch.root) + T;
      const t0 = at(k, s0);
      // bass
      if (A.bass === "pulse") for (let st = s0; st < s0 + len; st += 2) addMono(bassBus, bass(root, STEP * 1.6, st % 4 === 0 ? 1 : 0.8), at(k, st), db(-7.5));
      else if (A.bass === "gallop") {
        const line = [[0, 0, 2], [2, 12, 1], [3, 0, 1], [4, 0, 1.5], [6, 12, 1], [8, 0, 2], [10, 12, 1], [11, 7, 1], [12, 0, 1.5], [14, 12, 1], [15, 10, 1]];
        for (const [st, iv, l] of line) {
          if (st < s0 || st >= s0 + len) continue;
          addMono(bassBus, bass(root + (iv === 10 && name === "D" ? 12 : iv === 10 ? 12 : iv), l * STEP * 0.9, st % 4 === 0 ? 1 : 0.82), at(k, st) + human(), db(-8));
        }
      } else if (A.bass === "held") addMono(bassBus, bass(root, len * STEP * 0.95, 0.95), t0, db(-8) * (A.bassGain ?? 1));
      else if (A.bass === "final") addMono(bassBus, bass(root, 1.05, 1), t0, db(-7));
      // chord stabs (syncopated)
      if (A.stab) {
        const hits = k === 47 ? [[0, 9]] : SECTION(k) === "break" || SECTION(k) === "breakdown" ? [[0, 6], [8, 6]] : [[0, 2], [3, 2], [6, 2], [10, 2], [12, 3]];
        for (const [st, l] of hits) {
          if (st < s0 || st >= s0 + len) continue;
          ch.stab.forEach((n, i) => addMono(chordBus, stab(note(n) + T, l * STEP * 0.85, 0.5, rand, A.filter), at(k, st) + i * 0.002, db(-17) * A.stab, (i - 1) * 0.45));
        }
      }
      // pad
      if (A.pad) ch.pad.forEach((n, i) => addMono(chordBus, pad(note(n) + T, k === 47 ? 0.75 : len * STEP + 0.02, 0.5, A.filter), t0, db(-25) * A.pad, (i - 1) * 0.7));
      // arpeggio
      if (A.arp) for (let st = s0; st < s0 + len; st++) addMono(leadBus, arpNote(note(ch.arp[st % 4]) + T, st % 4 === 0 ? 0.9 : 0.65), at(k, st) + human(), db(-27) * A.arp, st % 2 ? 0.45 : -0.45);
    }
    // ---------------- lead
    const phrase = k === 46 ? CADENCE : k === 47 ? FINAL : HOOK[k % 4];
    if (A.lead) {
      for (const [st, n, l] of phrase) {
        const t = at(k, st) + human();
        const dur = k === 47 ? 1.0 : l * STEP * 0.9;
        addMono(leadBus, pluck(note(n) + T, dur, 0.65 * A.lead), t, db(-14), -0.04);
        addMono(leadBus, pluck(note(n) + T - 12, dur, 0.35 * A.lead), t, db(-18), 0.06);
        if (A.bell) addMono(leadBus, bell(note(n) + T + 12, dur, 0.4 * A.bell, k === 47 ? 1.1 : 1.0), t, db(-23), 0.15);
      }
    }
    // ---------------- transitions (risers, impacts)
    if (k === 3 || k === 11 || k === 18 || k === 27 || k === 41) {
      const len = k === 41 ? BAR / 2 : BAR;
      addMono(fxBus, riser(len, rand), at(k + 1, 0) - len, db(-21), 0);
    }
    if ([0, 12, 19, 28, 36].includes(k)) addMono(fxBus, impact(), at(k, 0), db(-12));
    plan.push({ bar: k, time: +at(k, 0).toFixed(3), section: SECTION(k), chords: chords(k).map((c) => c[0]).join("/") + (T ? " (+2)" : ""), lead: A.lead ? (k >= 46 ? "kadens" : "hook") : "—" });
  }

  // ---------------- sidechain pump (bass & chords breathe with the kick)
  const N = drums[0].length;
  const pumpA = new Float32Array(N).fill(1);
  const pumpB = new Float32Array(N).fill(1);
  for (const tk of kicks) {
    const s0 = Math.round(tk * SR);
    for (let i = 0; i < Math.round(0.22 * SR) && s0 + i < N; i++) {
      const e = Math.exp(-i / SR / 0.075);
      pumpA[s0 + i] = Math.min(pumpA[s0 + i], 1 - 0.32 * e);
      pumpB[s0 + i] = Math.min(pumpB[s0 + i], 1 - 0.5 * e);
    }
  }
  for (let c = 0; c < 2; c++) {
    for (let i = 0; i < N; i++) {
      bassBus[c][i] *= pumpA[i];
      chordBus[c][i] *= pumpB[i];
    }
  }
  if (debugBuses) return { buses: { drums, bassBus, chordBus, leadBus, fxBus } };

  const mix = stereo(SECONDS);
  for (const b of [drums, bassBus, chordBus, leadBus, fxBus]) addStereo(mix, b, 0, 1);
  const sends = stereo(SECONDS);
  addStereo(sends, chordBus, 0, 0.45);
  addStereo(sends, leadBus, 0, 0.55);
  addStereo(sends, fxBus, 0, 0.4);
  addStereo(sends, [drums[0].map((v) => v * 0.1), drums[1].map((v) => v * 0.1)], 0, 1);
  addStereo(mix, reverb(sends, { room: 0.78, damp: 0.42, wet: 0.85, width: 1 }), 0, 1);
  addStereo(mix, pingPong(leadBus, { time: STEP * 3, feedback: 0.26, wet: 0.18, tone: 4200 }), 0, 1);

  // tone: firm low end for phones, a little air
  for (let c = 0; c < 2; c++) {
    let x = biquad(mix[c], "hp", 30, 0.7);
    x = biquad(x, "peak", 110, 0.8, 1.0);
    x = biquad(x, "peak", 330, 0.9, -1.5);
    x = biquad(x, "highshelf", 8500, 0.7, 1.5);
    mix[c] = x;
  }
  // the final hit decays naturally; a gentle tail-fade guarantees silence at 90.000 s
  const end = SECONDS * SR;
  for (let i = Math.round(89.0 * SR); i < Math.min(end, mix[0].length); i++) {
    const k = (i / SR - 89.0) / 0.98;
    const g = Math.cos((Math.min(1, k) * Math.PI) / 2) ** 2;
    mix[0][i] *= g;
    mix[1][i] *= g;
  }
  return { music: mix, plan };
}
