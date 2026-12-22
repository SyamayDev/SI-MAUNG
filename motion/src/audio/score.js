/**
 * “Uang Bergerak” v3 — original instrumental for the SI-MAUNG Product Reel.
 * Funky house / nu-disco, 120 BPM, 45 bars = exactly 90 s, G major → A major.
 *
 * Composed in code: every note below is written for this film. Instruments:
 *  - sampled GM instruments from the GeneralUser GS sound bank (S. Christian
 *    Collins; free for any music production, private or commercial), played
 *    by spessasynth_core (Apache-2.0): slap bass, muted & clean electric
 *    guitar, Rhodes, brass section, synth brass, strings, pizzicato,
 *    timpani, orchestra hit, vibraphone, warm pad, saw lead, GM percussion;
 *  - synthesized in code (dsp.js): the house kick, layered clap, sub bass,
 *    risers, impacts and reverse cymbals.
 * No vocals, no speech, no third-party loops or recordings of songs.
 *
 * Form (bars, 2 s each — matches src/timeline.js):
 *   0     “gajian masuk!”  bright brass + slap bass teaser
 *   1     the drain        groove stops, pizzicato falls, timpani + roll
 *   2–3   DROP             orchestra hit, logo, brass hook
 *   4–8   verse            groove: slap bass, guitars, Rhodes, congas
 *   9–11  voice            filter closes, breakdown (no kick) while listening
 *   12–17 drop A           the transaction lands: brass hook, strings
 *   18–25 chorus           dashboard: everything, lead doubles the hook
 *   26    break            pad + vibes + riser
 *   27–33 lift (+2)        savings: key change up a whole step
 *   34–38 recap            peak, accents on each recap cut, build
 *   39–43 outro groove     call to action: lighter, hook returns, IV–V
 *   44    final hit        I chord, decays fully before 90 s
 */
import { readFileSync } from "node:fs";
import { SoundBankLoader, SpessaSynthProcessor } from "spessasynth_core";
import { SR, TAU, addMono, addStereo, biquad, compress, db, noise, osc, reverb, rng, shape, softClip, stereo } from "./dsp.js";

export const BPM = 120;
const STEP = 60 / BPM / 4; // 16th = 0.125 s
const BAR = STEP * 16; // 2 s
const BARS = 45;
const SECONDS = 90;
const SWING = 0.07 * STEP;

/* --------------------------------------------------------------- notes & harmony */
const NI = { C: 0, "C#": 1, D: 2, "D#": 3, E: 4, F: 5, "F#": 6, G: 7, "G#": 8, A: 9, "A#": 10, B: 11 };
const n = (s) => {
  const m = /^([A-G]#?)(-?\d)$/.exec(s);
  return NI[m[1]] + (Number(m[2]) + 1) * 12;
};
const CH = {
  C: { root: "C2", v: ["E4", "G4", "B4", "D5"], tri: ["E4", "G4", "C5"] },
  D: { root: "D2", v: ["D4", "F#4", "A4", "E5"], tri: ["F#4", "A4", "D5"] },
  Bm: { root: "B1", v: ["D4", "F#4", "A4", "C#5"], tri: ["D4", "F#4", "B4"] },
  Em: { root: "E2", v: ["D4", "F#4", "G4", "B4"], tri: ["E4", "G4", "B4"] },
  Am: { root: "A1", v: ["C4", "E4", "G4", "B4"], tri: ["E4", "A4", "C5"] },
  G: { root: "G1", v: ["B3", "D4", "F#4", "A4"], tri: ["G4", "B4", "D5"] },
};
const LIFT = 27;
const T = (k) => (k >= LIFT ? 2 : 0);
/** chords of bar k: [name, startStep, lengthSteps] */
function chords(k) {
  if (k === 0) return [["G", 0, 16]];
  if (k === 1) return [["G", 0, 4], ["D", 4, 4], ["Em", 8, 8]];
  if ([2, 3, 8, 38, 43].includes(k)) {
    const pairs = { 2: ["C", "D"], 3: ["Bm", "Em"], 8: ["C", "D"], 38: ["C", "D"], 43: ["C", "D"] }[k];
    return [[pairs[0], 0, 8], [pairs[1], 8, 8]];
  }
  if (k >= 4 && k <= 7) return [[k % 2 === 0 ? "Em" : "Am", 0, 16]];
  if (k === 9) return [["Em", 0, 16]];
  if (k === 26) return [["C", 0, 8], ["D", 8, 8]];
  if (k === 44) return [["G", 0, 16]];
  const ROYAL = ["C", "D", "Bm", "Em"];
  const base = k <= 11 ? 10 : k <= 17 ? 12 : k <= 25 ? 18 : k <= 33 ? 27 : k <= 37 ? 34 : 39;
  return [[ROYAL[(k - base) % 4], 0, 16]];
}

/* the hook (brass), one bar per chord of the royal-road loop */
const HOOK = {
  C: [[0, "E5", 2], [2, "D5", 1], [3, "E5", 2], [6, "G5", 2], [8, "E5", 1], [10, "D5", 2], [12, "B4", 3]],
  D: [[0, "A4", 2], [2, "B4", 1], [3, "D5", 2], [6, "F#5", 2], [8, "E5", 2], [10, "D5", 2], [12, "A4", 3]],
  Bm: [[0, "B4", 2], [2, "D5", 1], [3, "F#5", 2], [6, "A5", 2], [8, "F#5", 1], [10, "E5", 2], [12, "D5", 2], [14, "E5", 2]],
  Em: [[0, "G5", 3], [3, "F#5", 1], [4, "E5", 2], [6, "D5", 2], [8, "B4", 4], [14, "D5", 1], [15, "E5", 1]],
};

/* --------------------------------------------------------------- arrangement */
const SECTION = (k) =>
  k === 0 ? "teaser" : k === 1 ? "drain" : k <= 3 ? "drop0" : k <= 8 ? "verse" : k === 9 ? "verse" : k <= 11 ? "breakdown" : k <= 17 ? "dropA" : k <= 25 ? "chorus" : k === 26 ? "break" : k <= 33 ? "lift" : k <= 38 ? "recap" : k <= 43 ? "outro" : "final";
function layers(k) {
  const s = SECTION(k);
  const full = { kick: 1, clap: 1, hats: 1, open: 1, perc: 0.6, tamb: 0, conga: 0, bass: 1, sub: 1, mute: 1, clean: 1, keys: 1, brassHook: 0, stabs: 0, strings: 0, lead: 0, vibes: 0, pad: 0, filter: 1 };
  switch (s) {
    case "teaser": return { ...full, open: 0, perc: 0, mute: 0, clean: 0.8, keys: 0.6, stabs: 1 };
    case "drain": return { ...full, kick: 0, clap: 0, hats: 0, open: 0, perc: 0, bass: 0, sub: 0, mute: 0, clean: 0, keys: 0 };
    case "drop0": return { ...full, brassHook: 1, strings: 0.8, conga: 0.5, tamb: 0.6 };
    case "verse": return { ...full, conga: 0.8, perc: 0.8, filter: k === 9 ? 0.55 : 1, keys: 0.9, stabs: 0.55 };
    case "breakdown": return { ...full, kick: 0, clap: k === 11 ? 0.6 : 0, open: 0, bass: 0, sub: 0.5, mute: 0.6, clean: 0, keys: 1, vibes: 1, pad: 1, strings: 0.7, conga: 0, perc: 0.7, filter: 0.6 };
    case "dropA": return { ...full, brassHook: 1, strings: 1, tamb: 0.8, conga: 0.6 };
    case "chorus": return { ...full, brassHook: 1, strings: 1, lead: 0.8, tamb: 1, conga: 0.7, stabs: 0.6 };
    case "break": return { ...full, kick: 0, clap: 0, hats: 0.5, open: 0, bass: 0, sub: 0.5, mute: 0, clean: 0, keys: 1, vibes: 1, pad: 1, strings: 0.6, perc: 0 };
    case "lift": return { ...full, brassHook: 1, strings: 1, lead: 0.8, tamb: 1, conga: 0.8, stabs: 0.6 };
    case "recap": return { ...full, brassHook: k === 38 ? 0 : 1, strings: 1, lead: 0.9, tamb: 1, conga: 0.8, stabs: 1 };
    case "outro": return { ...full, brassHook: k >= 41 ? 0.85 : 0, strings: 0.6, conga: 0.6, tamb: 0.6, stabs: k === 43 ? 1 : 0 };
    default: return { ...full, kick: 0, clap: 0, hats: 0, open: 0, perc: 0, mute: 0, clean: 0, keys: 1, strings: 1, pad: 1, stabs: 1, bass: 0, sub: 0 };
  }
}
const CRASH = new Set([0, 2, 4, 12, 18, 22, 27, 31, 34, 35, 36, 37, 39, 44]);
const FILL = new Set([3, 8, 17, 25, 33, 38, 43]);
const ORCH = new Set([0, 2, 12, 18, 27, 34, 44]);

/* --------------------------------------------------------------- synthesized parts */
function kick(vel, rand) {
  const len = Math.round(0.38 * SR);
  const out = new Float32Array(len);
  let ph = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    ph += (50 + 150 * Math.exp(-t * 38)) / SR;
    const body = Math.sin(TAU * ph) * Math.exp(-t * 9);
    const click = t < 0.0025 ? (rand() * 2 - 1) * (1 - t / 0.0025) * 0.55 : 0;
    out[i] = Math.tanh((body + click) * 1.9) * vel;
  }
  return out;
}
function clap(vel, rand) {
  const len = Math.round(0.28 * SR);
  let x = noise(len, rand);
  x = shape(x, (t) => {
    let e = 0;
    for (const b of [0, 0.009, 0.019]) if (t >= b) e = Math.max(e, Math.exp(-(t - b) * 190));
    if (t > 0.021) e = Math.max(e, 0.62 * Math.exp(-(t - 0.021) * 26));
    return e;
  });
  x = biquad(biquad(x, "bp", 1300, 0.7), "hp", 600);
  for (let i = 0; i < len; i++) x[i] *= 1.8 * vel;
  return x;
}
function sub(note, dur, vel) {
  const f = 440 * 2 ** ((note - 69) / 12);
  const len = Math.round((dur + 0.04) * SR);
  const s = osc("sine", f, len);
  return shape(s, (t) => vel * Math.min(1, t / 0.006) * (t < dur ? 1 : Math.max(0, 1 - (t - dur) / 0.04)));
}
function riser(len, rand) {
  const N = Math.round(len * SR);
  let x = noise(N, rand);
  x = biquad(x, "bp", (t) => 350 * (9500 / 350) ** (t / len), 1.3);
  return shape(x, (t) => (t / len) ** 2.1);
}
function reverseCymbal(len, rand) {
  const N = Math.round(len * SR);
  let x = noise(N, rand);
  x = biquad(biquad(x, "hp", 4500), "peak", 8000, 0.7, 5);
  return shape(x, (t) => (t / len) ** 3.2);
}
function impact() {
  const N = Math.round(1.6 * SR);
  const out = new Float32Array(N);
  let ph = 0;
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    ph += (38 + 70 * Math.exp(-t * 14)) / SR;
    out[i] = Math.sin(TAU * ph) * Math.exp(-t * 3.2);
  }
  return out;
}

/* --------------------------------------------------------------- the sampled band (GeneralUser GS via spessasynth) */
export const PROGRAMS = { 0: 36, 1: 28, 2: 27, 3: 4, 4: 61, 5: 62, 6: 48, 7: 45, 8: 81, 10: 55, 11: 11, 12: 89, 13: 47 };
const STEMS = {
  bass: [0],
  guitars: [1, 2],
  keys: [3, 11, 12],
  brass: [4, 5, 10],
  strings: [6, 7, 13],
  lead: [8],
  perc: [9],
};

async function renderBand(events, sf2Path) {
  const buf = readFileSync(sf2Path);
  const bank = SoundBankLoader.fromArrayBuffer(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  const N = Math.round(SECONDS * SR) + SR;
  const out = {};
  const origWarn = console.warn;
  const origInfo = console.info;
  console.warn = () => {};
  console.info = () => {};
  try {
    for (const [stem, chans] of Object.entries(STEMS)) {
      const synth = new SpessaSynthProcessor(SR, { eventsEnabled: false });
      synth.soundBankManager.addSoundBank(bank, "main");
      await synth.ready;
      synth.setSystemParameter("autoAllocateVoices", true);
      synth.setSystemParameter("effectsEnabled", false);
      for (const ch of chans) {
        if (ch !== 9) synth.programChange(ch, PROGRAMS[ch]);
        synth.controllerChange(ch, 7, 110); // volume
        synth.controllerChange(ch, 91, 0); // no internal reverb
        synth.controllerChange(ch, 93, 0); // no internal chorus
      }
      const list = [];
      for (const e of events) {
        if (!chans.includes(e.ch)) continue;
        list.push({ s: Math.round(e.t * SR), on: true, e });
        list.push({ s: Math.round((e.t + e.dur) * SR), on: false, e });
      }
      list.sort((a, b) => a.s - b.s || (a.on === b.on ? 0 : a.on ? 1 : -1));
      const L = new Float32Array(N);
      const R = new Float32Array(N);
      let k = 0;
      for (let i = 0; i < N; i += 128) {
        while (k < list.length && list[k].s < i + 128) {
          const { on, e } = list[k++];
          if (on) {
            if (e.pan !== undefined) synth.controllerChange(e.ch, 10, Math.round(64 + e.pan * 63));
            synth.noteOn(e.ch, e.note, Math.max(1, Math.min(127, Math.round(e.vel))));
          } else synth.noteOff(e.ch, e.note);
        }
        synth.process(L, R, i, Math.min(128, N - i));
      }
      out[stem] = [L.subarray(0, SECONDS * SR), R.subarray(0, SECONDS * SR)];
    }
  } finally {
    console.warn = origWarn;
    console.info = origInfo;
  }
  return out;
}

/* --------------------------------------------------------------- composition → events */
export async function renderScore({ sf2Path, debugStems }) {
  const rand = rng(4242);
  const ev = [];
  const at = (k, step) => k * BAR + step * STEP + (step % 2 === 1 ? SWING : 0);
  const hum = () => (rand() - 0.5) * 0.006;
  const vel = (v) => v + (rand() - 0.5) * 8;
  const note = (ch, t, nn, v, dur, pan) => ev.push({ ch, t: Math.max(0, t + hum()), note: nn, vel: vel(v), dur: Math.max(0.02, dur), pan });
  const drum = (t, nn, v, dur = 0.1) => note(9, t, nn, v, dur);
  const kicks = [];
  const plan = [];
  const dsp = { kick: stereo(SECONDS), clap: stereo(SECONDS), sub: stereo(SECONDS), fx: stereo(SECONDS) };

  for (let k = 0; k < BARS; k++) {
    const A = layers(k);
    const tr = T(k);
    const S = SECTION(k);
    const t0 = k * BAR;
    // ---------------- drums
    for (let beat = 0; beat < 4; beat++) {
      const st = beat * 4;
      const inFill = FILL.has(k) && beat >= 2;
      if (A.kick && !(k === 26)) {
        addMono(dsp.kick, kick(1, rand), at(k, st), db(-6.5));
        kicks.push(at(k, st));
      }
      if (A.clap && (beat === 1 || beat === 3) && !inFill) {
        addMono(dsp.clap, clap(A.clap, rand), at(k, st) + 0.004, db(-3.5));
        drum(at(k, st), 39, 92 * A.clap);
      }
    }
    for (let st = 0; st < 16; st++) {
      if (A.hats) drum(at(k, st), 42, (st % 4 === 2 ? 96 : st % 2 ? 58 : 72) * A.hats, 0.05);
      if (A.open && st % 4 === 2 && !(FILL.has(k) && st >= 8)) drum(at(k, st), 46, 78 * A.open, 0.2);
      if (A.perc && st % 2 === 1) drum(at(k, st), 70, 70 * A.perc, 0.05);
      if (A.tamb && st % 8 === 4) drum(at(k, st), 54, 88 * A.tamb, 0.1);
    }
    if (A.conga) {
      for (const [st, nn, v] of [[3, 63, 80], [6, 64, 72], [7, 62, 66], [10, 63, 84], [14, 64, 70], [15, 62, 60]]) drum(at(k, st), nn, v * A.conga, 0.12);
    }
    if (S === "recap") drum(at(k, 0), 56, 90, 0.1); // cowbell on each recap cut
    if (FILL.has(k)) for (let st = 8; st < 16; st++) drum(at(k, st), [38, 38, 48, 47, 45, 43, 41, 41][st - 8], 70 + (st - 8) * 7, 0.1);
    if (k === 1 || k === 11 || k === 17) for (let st = 8; st < 16; st++) drum(at(k, st), 38, 50 + (st - 8) * 9, 0.08); // snare build
    if (k === 1) for (let st = 12; st < 16; st++) note(13, at(k, st), n("G2"), 70 + (st - 12) * 14, STEP); // timpani roll into the drop
    if (k === 1) {
      addMono(dsp.kick, kick(0.9, rand), at(1, 0), db(-5)); // heartbeat
      addMono(dsp.kick, kick(0.8, rand), at(1, 4), db(-7));
    }
    if (CRASH.has(k)) drum(t0, k === 44 ? 57 : 49, 110, 1.5);
    if (ORCH.has(k)) {
      const root = k === 0 || k === 44 ? "G" : k === 27 || k === 34 ? "C" : "C";
      for (const nn of [n(CH[root].root) + 12, ...CH[root].tri.map(n)]) note(10, t0, nn + tr, 115, 0.9);
      if (k === 2 || k === 12 || k === 18 || k === 27 || k === 34 || k === 44) addMono(dsp.fx, impact(), t0, db(-8));
    }
    if (k === 44) note(13, t0, n("G2") + tr, 120, 1.2);

    // ---------------- harmony
    for (const [name, s0, len] of chords(k)) {
      const c = CH[name];
      const root = n(c.root) + tr;
      const voic = c.v.map((x) => n(x) + tr);
      const tri = c.tri.map((x) => n(x) + tr);
      // slap bass: disco octaves with ghost notes
      if (A.bass) {
        const line = [[0, 0, 1.6, 112], [2, 12, 0.9, 100], [3, 0, 0.5, 64], [4, 0, 1, 96], [6, 12, 0.9, 102], [7, 10, 0.7, 80], [8, 0, 1.6, 110], [10, 12, 0.9, 100], [11, 7, 0.9, 88], [12, 0, 1, 96], [14, 12, 0.9, 104], [15, 10, 0.6, 76]];
        for (const [st, iv, l, v] of line) {
          if (st < s0 || st >= s0 + len) continue;
          note(0, at(k, st), root + 12 + (iv === 10 ? 10 : iv), v * A.bass, l * STEP);
          if (A.sub && (iv === 0 || iv === 12)) addMono(dsp.sub, sub(root, l * STEP * 0.95, 0.9), at(k, st), db(-13.5) * A.sub);
        }
      } else if (A.sub) addMono(dsp.sub, sub(root, len * STEP * 0.95, 0.8), at(k, s0), db(-13) * A.sub);
      if (k === 44) {
        note(0, t0, root + 12, 118, 1.2);
        addMono(dsp.sub, sub(root, 1.3, 1), t0, db(-9));
      }
      // drain bar: falling bass, one note per hit
      if (k === 1 && s0 === 0) for (const [st, nn] of [[0, "G2"], [2, "F#2"], [4, "E2"], [6, "D2"], [8, "C2"]]) note(0, at(1, st), n(nn), 104, STEP * 1.4);
      // muted guitar 16ths (wah-ish accents)
      if (A.mute) {
        const pat = [1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1];
        for (let st = s0; st < s0 + len; st++) if (pat[st]) note(1, at(k, st), (st % 4 === 0 ? root + 24 : root + 31), (st % 4 === 2 ? 96 : 74) * A.mute, STEP * 0.6, -0.35);
      }
      // clean guitar chord chops on the off-beats
      if (A.clean) for (const st of [2, 6, 10, 14]) if (st >= s0 && st < s0 + len) tri.forEach((x, i) => note(2, at(k, st) + i * 0.004, x, 84 * A.clean, STEP * 0.55, 0.4));
      // Rhodes comping
      if (A.keys) {
        const hits = S === "breakdown" || S === "break" || S === "final" ? [[0, 16]] : [[0, 3], [3, 3], [8, 2], [10, 2], [12, 4]];
        for (const [st, l] of hits) if (st >= s0 && st < s0 + len) voic.forEach((x) => note(3, at(k, st), x - 12 + (S === "final" ? 12 : 0), (S === "final" ? 90 : 76) * A.keys, Math.min(l, s0 + len - st) * STEP * 0.92));
      }
      // brass: the hook, plus chord stabs
      if (A.brassHook && HOOK[name] && len === 16) {
        for (const [st, nn, l] of HOOK[name]) {
          note(4, at(k, st), n(nn) + tr, 104 * A.brassHook, l * STEP * 0.85);
          note(5, at(k, st), n(nn) + tr - 12, 80 * A.brassHook, l * STEP * 0.85);
          if (A.lead) note(8, at(k, st), n(nn) + tr + 12, 70 * A.lead, l * STEP * 0.85);
        }
      }
      if (A.stabs) {
        const hits = k === 0 ? [0, 6, 12] : k === 44 ? [0] : [0, 3];
        for (const st of hits) if (st >= s0 && st < s0 + len) tri.forEach((x) => note(4, at(k, st), x + (k === 44 ? 0 : 0), 112 * A.stabs, k === 44 ? 1.4 : STEP * 1.3));
      }
      // strings
      if (A.strings) voic.forEach((x) => note(6, at(k, s0), x, 80 * A.strings, len * STEP * 0.98));
      if (k === 44) voic.forEach((x) => note(6, t0, x + 12, 96, 1.4));
      // vibes arpeggio (breakdowns)
      if (A.vibes) for (let st = s0; st < s0 + len; st += 2) note(11, at(k, st), voic[(st / 2) % 4] + 12, 74 * A.vibes, STEP * 3);
      // warm pad
      if (A.pad) voic.forEach((x) => note(12, at(k, s0), x - 12, 70 * A.pad, len * STEP + (k === 44 ? 0 : 0.05)));
    }
    // the drain: pizzicato falling with every expense
    if (k === 1) ["D5", "B4", "A4", "G4", "F#4", "E4", "D4", "B3"].forEach((nn, i) => note(7, [0, 1, 2, 3, 4, 4.5, 5, 5.5].map((b) => 2 + b * 0.5)[i], n(nn), 100 - i * 4, 0.3));
    if (k === 1) note(6, at(1, 8), n("E3"), 70, 1.0); // a low string under the question
    // transitions
    if ([1, 11, 17, 26, 38].includes(k)) {
      const len = k === 1 ? 1.0 : BAR;
      addMono(dsp.fx, riser(len, rand), at(k + 1, 0) - len, db(-19));
      addMono(dsp.fx, reverseCymbal(1.0, rand), at(k + 1, 0) - 1.0, db(-17), 0.15);
    }
    plan.push({ bar: k, time: t0, section: S, chords: chords(k).map((c) => c[0]).join(" ") + (tr ? " (+2)" : ""), hook: A.brassHook ? "brass" : "—" });
  }

  // ---------------- render the band
  const band = await renderBand(ev, sf2Path);

  // ---------------- per-stem processing
  const N = SECONDS * SR;
  const pump = (depth) => {
    const g = new Float32Array(N).fill(1);
    for (const tk of kicks) {
      const s0 = Math.round(tk * SR);
      for (let i = 0; i < Math.round(0.24 * SR) && s0 + i < N; i++) g[s0 + i] = Math.min(g[s0 + i], 1 - depth * Math.exp(-i / SR / 0.08));
    }
    return g;
  };
  const pumpBass = pump(0.45);
  const pumpMid = pump(0.35);
  const apply = (bus, gain, pumpArr, eq) => {
    for (let c = 0; c < 2; c++) {
      let x = bus[c];
      if (eq) x = eq(x);
      for (let i = 0; i < N; i++) x[i] *= gain * (pumpArr ? pumpArr[i] : 1);
      bus[c] = x;
    }
    return bus;
  };
  apply(band.bass, db(11.5), pumpBass, (x) => biquad(biquad(x, "hp", 45), "peak", 900, 1, 2.5));
  apply(band.guitars, db(6), pumpMid, (x) => biquad(biquad(x, "hp", 180), "peak", 2400, 0.9, 2));
  apply(band.keys, db(5.5), pumpMid, (x) => biquad(x, "hp", 140));
  apply(band.brass, db(6.5), null, (x) => biquad(biquad(x, "hp", 160), "highshelf", 5000, 0.7, 2));
  apply(band.strings, db(2), pumpMid, (x) => biquad(x, "hp", 120));
  apply(band.lead, db(6), null, (x) => biquad(x, "lp", 7000));
  apply(band.perc, db(8), null, (x) => biquad(x, "hp", 220));
  apply(dsp.sub, 1, pumpBass, (x) => biquad(x, "lp", 140));

  if (debugStems) for (const [name, bus] of Object.entries({ ...band, kick: dsp.kick, clap: dsp.clap, sub: dsp.sub, fx: dsp.fx })) debugStems(name, bus);
  const mix = stereo(SECONDS);
  const sends = stereo(SECONDS);
  for (const [name, bus] of Object.entries(band)) {
    addStereo(mix, bus, 0, 1);
    addStereo(sends, bus, 0, { brass: 0.35, strings: 0.5, keys: 0.35, guitars: 0.2, lead: 0.4, perc: 0.15, bass: 0 }[name] ?? 0);
  }
  for (const bus of [dsp.kick, dsp.clap, dsp.sub, dsp.fx]) addStereo(mix, bus, 0, 1);
  addStereo(sends, dsp.clap, 0, 0.2);
  addStereo(sends, dsp.fx, 0, 0.3);
  addStereo(mix, reverb(sends, { room: 0.78, damp: 0.45, wet: 0.9, width: 1 }), 0, 1);
  for (let c = 0; c < 2; c++) {
    let x = biquad(mix[c], "hp", 28, 0.7);
    x = biquad(x, "peak", 300, 0.9, -1.5);
    x = biquad(x, "highshelf", 9000, 0.7, 1.2);
    mix[c] = x;
  }
  compress(mix, { threshold: -16, ratio: 2, attack: 0.012, release: 0.15 });
  softClip(mix[0], 1.05);
  softClip(mix[1], 1.05);
  // the final hit decays; a gentle tail fade guarantees silence at 90.000 s
  for (let i = Math.round(88.9 * SR); i < N; i++) {
    const k = Math.min(1, (i / SR - 88.9) / 1.05);
    const g = Math.cos((k * Math.PI) / 2) ** 2;
    mix[0][i] *= g;
    mix[1][i] *= g;
  }
  return { music: mix, plan, notes: ev.length };
}
