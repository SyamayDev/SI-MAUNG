/**
 * Original instrumental for the SI-MAUNG reel — glossy pop-funk, 120 BPM,
 * G major, 45 bars = 90 s. Composed in code (no samples, no loops from
 * elsewhere), rendered deterministically.
 *
 * One continuous piece: the tempo, key, groove and hook never change. The
 * IV–V–iii–vi loop (Cmaj7 – D6 – Bm7 – Em7) runs with stepwise voice leading;
 * the arrangement only thickens or thins by fading layers over whole bars.
 * The hook stays inside G4–G5 and moves mostly by step (no octave leaps).
 * While the narrator speaks, the hook switches to a softer phrase with the
 * same contour, so speech stays clear without the music stopping. The final
 * bars cadence IV–V–I and the last chord rings out under a smooth fade.
 */
import { SR, TAU, adsr, addMono, biquad, db, midi, note, noise, osc, rng, shape, softClip, stereo, reverb, pingPong, addStereo } from "./dsp.js";

const BPM = 120;
const STEP = 60 / BPM / 4; // 16th note = 0.125 s
const BAR = 16 * STEP; // 2 s
const BARS = 45;
const SWING = 0.1; // 16th swing amount

// --------------------------------------------------------------- harmony
const CHORDS = {
  C: { bass: "C2", ep: ["G4", "B4", "E5"], pad: ["C3", "G3", "B3", "E4"], arp: ["G4", "B4", "C5", "E5"] },
  D: { bass: "D2", ep: ["F#4", "B4", "D5"], pad: ["D3", "A3", "B3", "F#4"], arp: ["F#4", "A4", "B4", "D5"] },
  Bm: { bass: "B1", ep: ["F#4", "A4", "D5"], pad: ["B2", "F#3", "A3", "D4"], arp: ["F#4", "A4", "B4", "D5"] },
  Em: { bass: "E2", ep: ["G4", "B4", "D5"], pad: ["E3", "B3", "D4", "G4"], arp: ["G4", "B4", "D5", "E5"] },
  G: { bass: "G1", ep: ["F#4", "A4", "B4", "D5"], pad: ["G2", "D3", "A3", "B3", "F#4"], arp: ["G4", "B4", "D5", "F#5"] },
};
const LOOP = ["C", "D", "Bm", "Em"];
/** Chords of bar k (0-based) as [chord, startStep, lengthSteps][] */
function barChords(k) {
  if (k === 43) return [["C", 0, 8], ["D", 8, 8]];
  if (k === 44) return [["G", 0, 16]];
  return [[LOOP[k % 4], 0, 16]];
}

// --------------------------------------------------------------- melody (step, note, length in steps)
const HOOK = [
  [[0, "E5", 1], [2, "D5", 1], [3, "E5", 2], [6, "G5", 2], [8, "E5", 1], [10, "D5", 1], [11, "B4", 3]],
  [[0, "A4", 1], [2, "B4", 1], [3, "D5", 2], [6, "E5", 1], [7, "D5", 1], [8, "B4", 4], [14, "A4", 2]],
  [[0, "D5", 1], [2, "B4", 1], [3, "D5", 2], [6, "F#5", 2], [8, "E5", 2], [10, "D5", 1], [11, "B4", 3]],
  [[0, "G4", 2], [3, "A4", 1], [4, "B4", 2], [6, "E5", 4], [12, "D5", 2], [14, "B4", 2]],
];
// same contour, fewer notes — used while the narrator speaks
const SOFT = [
  [[0, "E5", 6], [6, "D5", 2], [8, "B4", 8]],
  [[0, "A4", 4], [4, "B4", 4], [8, "D5", 8]],
  [[0, "D5", 6], [6, "E5", 2], [8, "D5", 8]],
  [[0, "B4", 8], [8, "A4", 4], [12, "B4", 4]],
];
const FINAL_44 = [[0, "E5", 2], [2, "D5", 2], [4, "B4", 4], [8, "D5", 2], [10, "E5", 2], [12, "F#5", 4]];
const FINAL_45 = [[0, "G5", 12]];

// --------------------------------------------------------------- arrangement (bars are 1-based here)
const inRange = (b, a, z) => b >= a && b <= z;
const ramp = (b, a, len = 1) => Math.min(1, Math.max(0, (b - a + 1) / len)); // fade a layer in over `len` bars

export function arrangement(b) {
  return {
    kick: b <= 44 ? 1 : 0,
    clap: b <= 44 ? 1 : 0,
    hats: b <= 44 ? (inRange(b, 33, 40) ? 0.8 : 1) : 0,
    ghost: inRange(b, 15, 32) || inRange(b, 41, 44) ? Math.min(ramp(b, 15, 2), 1) : 0,
    open: b <= 44 && b % 2 === 0 ? 1 : 0,
    shaker: inRange(b, 15, 40) ? ramp(b, 15, 2) : 0,
    bassBusy: inRange(b, 1, 5) || inRange(b, 15, 32) || inRange(b, 41, 44),
    ep: b <= 44 ? (inRange(b, 6, 14) ? 0.75 : 1) : 0,
    pad: b >= 6 ? (inRange(b, 33, 40) ? 1 : 0.7) * ramp(b, 6, 2) : 0,
    arp: inRange(b, 15, 40) ? ramp(b, 15, 2) * (inRange(b, 33, 40) ? 0.7 : 1) : 0,
    bell: inRange(b, 3, 4) || inRange(b, 41, 45),
  };
}

// --------------------------------------------------------------- instruments
function kick(vel, rand) {
  const n = Math.round(0.42 * SR);
  const out = new Float32Array(n);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    ph += (44 + 118 * Math.exp(-t * 36)) / SR;
    const body = Math.sin(TAU * ph) * Math.exp(-t * 7.5);
    const click = t < 0.004 ? (rand() * 2 - 1) * (1 - t / 0.004) * 0.35 : 0;
    out[i] = Math.tanh((body + click) * 1.5) * vel;
  }
  return out;
}

function clap(vel, rand) {
  const n = Math.round(0.32 * SR);
  let x = noise(n, rand);
  x = shape(x, (t) => {
    let e = 0;
    for (const b of [0, 0.011, 0.022]) if (t >= b) e = Math.max(e, Math.exp(-(t - b) * 170));
    if (t > 0.024) e = Math.max(e, 0.55 * Math.exp(-(t - 0.024) * 22));
    return e;
  });
  x = biquad(biquad(x, "bp", 1150, 0.75), "hp", 480);
  const body = shape(osc("sine", 205, n), (t) => 0.22 * Math.exp(-t * 38));
  for (let i = 0; i < n; i++) x[i] = (x[i] * 1.6 + body[i]) * vel;
  return x;
}

function hat(vel, rand, open = false) {
  const n = Math.round((open ? 0.36 : 0.08) * SR);
  const freqs = [205.3, 304.4, 369.6, 522.7, 540.0, 800.0].map((f) => f * 1.42);
  const metal = new Float32Array(n);
  for (const f of freqs) {
    const sq = osc("square", f, n, rand());
    for (let i = 0; i < n; i++) metal[i] += sq[i] / 6;
  }
  const nz = noise(n, rand);
  for (let i = 0; i < n; i++) metal[i] = metal[i] * 0.55 + nz[i] * 0.45;
  let x = biquad(biquad(metal, "bp", 9800, 0.55), "hp", 6800);
  x = shape(x, (t) => Math.exp(-t * (open ? 13 : 70)));
  for (let i = 0; i < n; i++) x[i] *= vel;
  return x;
}

function shaker(vel, rand) {
  const n = Math.round(0.07 * SR);
  let x = noise(n, rand);
  x = biquad(biquad(x, "bp", 6200, 0.9), "hp", 3500);
  return shape(x, (t) => (t < 0.012 ? t / 0.012 : Math.exp(-(t - 0.012) * 55)) * vel);
}

function bass(n0, dur, vel) {
  const f = midi(n0);
  const n = Math.round((dur + 0.06) * SR);
  const saw = osc("saw", f, n);
  const sub = osc("sine", f, n);
  const mix = new Float32Array(n);
  for (let i = 0; i < n; i++) mix[i] = saw[i] * 0.55 + sub[i] * 0.85;
  let x = biquad(mix, "lp", (t) => 230 + 1500 * Math.exp(-t * 15), 0.95);
  x = shape(x, adsr(0.004, 0.14, 0.72, 0.05, dur));
  softClip(x, 1.5);
  for (let i = 0; i < n; i++) x[i] *= vel;
  return x;
}

function ep(n0, dur, vel, rand) {
  const f = midi(n0);
  const rel = 0.14;
  const n = Math.round((dur + rel) * SR);
  const out = new Float32Array(n);
  let pc = rand();
  let pm = rand();
  let pt = rand();
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const idx = 1.5 * Math.exp(-t * 7) + 0.3;
    const tine = Math.sin(TAU * pt) * 0.16 * Math.exp(-t * 30);
    const amp = (t < 0.003 ? t / 0.003 : 1) * Math.exp(-t * 2.1) * (t < dur ? 1 : Math.max(0, 1 - (t - dur) / rel));
    out[i] = (Math.sin(TAU * pc + idx * Math.sin(TAU * pm)) + tine) * amp * vel;
    pc = (pc + f / SR) % 1;
    pm = (pm + f / SR) % 1;
    pt = (pt + (f * 14) / SR) % 1;
  }
  return biquad(out, "lp", 5200, 0.7);
}

function pad(n0, dur, vel, detune) {
  const f = midi(n0);
  const n = Math.round((dur + 0.9) * SR);
  const out = new Float32Array(n);
  for (const c of [-detune, 0, detune]) {
    const s = osc("saw", f * 2 ** (c / 1200), n, (c + 20) / 40);
    for (let i = 0; i < n; i++) out[i] += s[i] / 3;
  }
  const x = biquad(out, "lp", (t) => 1300 + 350 * Math.sin(t * 0.9), 0.6);
  return shape(x, (t) => vel * (t < 0.45 ? t / 0.45 : 1) * (t < dur ? 1 : Math.max(0, 1 - (t - dur) / 0.9)));
}

function pluck(n0, dur, vel) {
  const f = midi(n0);
  const n = Math.round((dur + 0.3) * SR);
  const sq = osc("square", f, n);
  const sw = osc("saw", f * 1.0035, n);
  const mix = new Float32Array(n);
  for (let i = 0; i < n; i++) mix[i] = sq[i] * 0.45 + sw[i] * 0.55;
  const x = biquad(mix, "lp", (t) => 650 + 3100 * Math.exp(-t * 9), 1.05);
  return shape(x, (t) => vel * (t < 0.003 ? t / 0.003 : 1) * Math.exp(-t * 2.6) * (t < dur ? 1 : Math.max(0, 1 - (t - dur) / 0.14)));
}

function softLead(n0, dur, vel) {
  const f = midi(n0);
  const n = Math.round((dur + 0.35) * SR);
  const out = new Float32Array(n);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const vib = t > 0.25 ? Math.sin(TAU * 5.2 * t) * 0.0035 * Math.min(1, (t - 0.25) * 3) : 0;
    ph += (f * (1 + vib)) / SR;
    const v = Math.sin(TAU * ph) * 0.75 + (1 - 4 * Math.abs(Math.round(ph - 0.25) - (ph - 0.25))) * 0.25;
    const amp = (t < 0.025 ? t / 0.025 : 1) * Math.exp(-t * 0.9) * (t < dur ? 1 : Math.max(0, 1 - (t - dur) / 0.3));
    out[i] = v * amp * vel;
  }
  return biquad(out, "lp", 2200, 0.7);
}

function bell(n0, dur, vel) {
  const f = midi(n0);
  const n = Math.round((dur + 1.4) * SR);
  const out = new Float32Array(n);
  let pc = 0;
  let pm = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const idx = 1.4 * Math.exp(-t * 3.2);
    out[i] = Math.sin(TAU * pc + idx * Math.sin(TAU * pm)) * Math.exp(-t * 1.9) * (t < 0.002 ? t / 0.002 : 1) * vel;
    pc = (pc + f / SR) % 1;
    pm = (pm + (f * 3.5) / SR) % 1;
  }
  return out;
}

function arpNote(n0, vel) {
  const f = midi(n0);
  const n = Math.round(0.28 * SR);
  const s = osc("sine", f, n);
  const tr = osc("tri", f * 2, n);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = (s[i] * 0.8 + tr[i] * 0.2) * Math.exp(-(i / SR) * 13) * (i < 96 ? i / 96 : 1) * vel;
  return out;
}

// --------------------------------------------------------------- render
/**
 * @param {{ voice: Array<{start:number,end:number}> }} opts narration spans (to choose hook vs soft phrase)
 * @returns {{ music: Float32Array[], events: object[] }}
 */
export function renderScore({ voice = [], debugBuses = false } = {}) {
  const seconds = 90;
  const drums = stereo(seconds);
  const bassBus = stereo(seconds);
  const keys = stereo(seconds);
  const leadBus = stereo(seconds);
  const padBus = stereo(seconds);
  const rand = rng(1206);
  const events = [];
  const tOf = (bar, step) => {
    const swing = step % 2 === 1 ? SWING * STEP : 0;
    return bar * BAR + step * STEP + swing;
  };
  const human = () => (rand() - 0.5) * 0.004;
  const voOverlap = (a, b) => voice.reduce((s, v) => s + Math.max(0, Math.min(b, v.end) - Math.max(a, v.start)), 0);

  for (let k = 0; k < BARS; k++) {
    const b = k + 1;
    const A = arrangement(b);
    const t0 = k * BAR;
    // ---- drums
    for (let beat = 0; beat < 4; beat++) {
      const step = beat * 4;
      if (A.kick && (k < 44 || beat === 0)) addMono(drums, kick(0.95 + rand() * 0.05, rand), tOf(k, step) + human(), db(-5));
      if (A.clap && (beat === 1 || beat === 3)) addMono(drums, clap(0.9 + rand() * 0.1, rand), tOf(k, step) + 0.004 + human(), db(-12), 0.05);
    }
    if (k === 44) addMono(drums, kick(1, rand), t0, db(-5));
    for (let step = 0; step < 16; step++) {
      const off = step % 4 === 2;
      if (A.hats && off) addMono(drums, hat(0.9, rand), tOf(k, step) + human(), db(-22) * A.hats, 0.22);
      else if (A.hats && step % 2 === 0) addMono(drums, hat(0.55, rand), tOf(k, step) + human(), db(-28) * A.hats, 0.22);
      if (A.ghost && step % 2 === 1) addMono(drums, hat(0.4 + rand() * 0.2, rand), tOf(k, step) + human(), db(-31) * A.ghost, 0.3);
      if (A.shaker) addMono(drums, shaker(step % 4 === 2 ? 1 : 0.6, rand), tOf(k, step) + human(), db(-30) * A.shaker, -0.35);
    }
    if (A.open) addMono(drums, hat(0.8, rand, true), tOf(k, 14), db(-26), 0.25);

    // ---- harmony
    for (const [name, s0, len] of barChords(k)) {
      const ch = CHORDS[name];
      const root = note(ch.bass);
      const start = t0 + s0 * STEP;
      // bass
      if (k === 44) {
        addMono(bassBus, bass(root, 1.7, 1), start, db(-7));
      } else {
        const nextRoot = note(CHORDS[barChords(k + 1)[0]?.[0] ?? "G"].bass);
        const lineBusy = [[0, 0, 2.5], [3, 0, 1], [6, 12, 1], [8, 0, 2], [10, 7, 1], [11, 12, 1], [14, null, 1.5]];
        const lineSimple = [[0, 0, 3], [6, 0, 1], [8, 0, 3], [14, null, 1.5]];
        for (const [st, iv, l] of A.bassBusy ? lineBusy : lineSimple) {
          if (st < s0 || st >= s0 + len) continue;
          let n = iv === null ? (s0 + len === 16 ? nextRoot - 1 : root + 7) : root + iv;
          if (iv === null && n > root + 12) n -= 12;
          addMono(bassBus, bass(n, l * STEP * 0.92, st === 0 ? 1 : 0.85), tOf(k, st) + human(), db(-8));
        }
      }
      // electric piano: off-beat stabs (funk), a held chord on the last bar
      if (k === 44) {
        ch.ep.forEach((n, i) => addMono(keys, ep(note(n), 1.6, 0.55, rand), start + i * 0.012, db(-13), (i - 1.5) * 0.25));
      } else if (A.ep) {
        for (const st of [2, 6, 10, 13]) {
          if (st < s0 || st >= s0 + len) continue;
          ch.ep.forEach((n, i) => addMono(keys, ep(note(n), st === 13 ? 0.3 : 0.17, 0.5 + rand() * 0.06, rand), tOf(k, st) + i * 0.004 + human(), db(-15) * A.ep, (i - 1) * 0.3));
        }
      }
      // pad
      if (A.pad || k === 44) {
        const v = k === 44 ? 1 : A.pad;
        ch.pad.forEach((n, i) => {
          addMono(padBus, pad(note(n), len * STEP + (k === 44 ? 0.2 : 0.05), 0.5, 7), start, db(-24) * v, -0.55);
          addMono(padBus, pad(note(n), len * STEP + (k === 44 ? 0.2 : 0.05), 0.5, 11), start, db(-24) * v, 0.55);
          void i;
        });
      }
      // arpeggio
      if (A.arp) {
        for (let st = s0; st < s0 + len; st++) {
          const seq = [0, 1, 2, 3, 2, 1];
          const n = ch.arp[seq[(k * 16 + st) % seq.length]];
          addMono(leadBus, arpNote(note(n), 0.7 + (st % 4 === 0 ? 0.2 : 0)), tOf(k, st) + human(), db(-29) * A.arp, st % 2 ? 0.4 : -0.4);
        }
      }
    }

    // ---- hook / soft phrase
    const vo = voOverlap(t0 - 0.15, t0 + BAR) / BAR;
    let phrase;
    let soft = false;
    if (k === 43) phrase = FINAL_44;
    else if (k === 44) phrase = FINAL_45;
    else if (vo > 0.25) {
      phrase = SOFT[k % 4];
      soft = true;
    } else phrase = HOOK[k % 4];
    for (const [st, n, l] of phrase) {
      const at = tOf(k, st) + human();
      const dur = l * STEP * 0.9;
      if (soft) addMono(leadBus, softLead(note(n), dur, 0.5), at, db(-19), 0.08);
      else {
        addMono(leadBus, pluck(note(n), dur, 0.65), at, db(-15), -0.05);
        if (A.bell) addMono(leadBus, bell(note(n), dur, 0.5), at, db(-21), 0.12);
      }
    }
    events.push({ bar: b, time: t0, chord: barChords(k).map((c) => c[0]).join("/"), lead: k >= 43 ? "akhir" : soft ? "lembut (narasi)" : "hook", layers: Object.entries(A).filter(([, v]) => v).map(([n]) => n) });
  }

  // ---- buses → mix with sends
  if (debugBuses) return { buses: { drums, bassBus, keys, padBus, leadBus } };
  const mix = stereo(seconds);
  addStereo(mix, drums, 0, 1);
  addStereo(mix, bassBus, 0, 1);
  addStereo(mix, keys, 0, 1);
  addStereo(mix, padBus, 0, 1);
  addStereo(mix, leadBus, 0, 1);
  const sends = stereo(seconds);
  addStereo(sends, keys, 0, 0.5);
  addStereo(sends, padBus, 0, 0.6);
  addStereo(sends, leadBus, 0, 0.7);
  addStereo(sends, [drums[0].map((v) => v * 0.15), drums[1].map((v) => v * 0.15)], 0, 1);
  addStereo(mix, reverb(sends, { room: 0.8, damp: 0.4, wet: 0.9, width: 1 }), 0, 1);
  addStereo(mix, pingPong(leadBus, { time: STEP * 3, feedback: 0.28, wet: 0.22, tone: 3800 }), 0, 1);

  // tone: tidy lows, a little air; keep sub-bass in check for phone speakers
  for (let c = 0; c < 2; c++) {
    let x = biquad(mix[c], "hp", 32, 0.7);
    x = biquad(x, "lowshelf", 120, 0.7, -1.5);
    x = biquad(x, "peak", 320, 0.9, -1.2);
    x = biquad(x, "highshelf", 9000, 0.7, 1.0);
    mix[c] = x;
  }

  // final fade: the last chord rings, then fades smoothly to silence by 90 s
  for (let i = Math.round(88.6 * SR); i < mix[0].length; i++) {
    const k = Math.min(1, (i / SR - 88.6) / 1.38);
    const g = Math.cos((k * Math.PI) / 2) ** 2;
    mix[0][i] *= g;
    mix[1][i] *= g;
  }
  return { music: mix, events };
}
