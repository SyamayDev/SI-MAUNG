/**
 * Master timeline (seconds) shared by the visuals (src/composition) and the
 * sound design (src/audio). Music: 120 BPM → one beat = 0.5 s, one bar = 2 s,
 * 45 bars = 90 s. Most events sit on beats so picture, music and effects
 * move together.
 */
export const FPS = 30;
export const DURATION = 90;
export const BEAT = 0.5;
export const BAR = 2;

export const SCENES = {
  S01: [0, 5],
  S02: [5, 10],
  S03: [10, 21],
  S04: [21, 29],
  S05: [29, 40],
  S06: [40, 48],
  S07: [48, 57],
  S08: [57, 65],
  S09: [65, 73],
  S10: [73, 80],
  S11: [80, 83.4],
  S12: [83.4, 90],
};

export const EVENTS = {
  // S01 hook
  open: 0,
  hookWords: [0.55, 1.15, 1.8],
  ringGather: 2.5,
  logoReveal: 3.5,
  wordmark: 4.0,
  burst: 4.75,
  // S02 meet
  maungRise: 5.0,
  tagline: 6.25,
  phoneIn: 7.0,
  dawn: 8.0,
  micEmerge: 9.25,
  // S03 voice
  sheetIn: 10.0,
  micTap: 11.0,
  listening: 11.5,
  heardFull: 13.5,
  phraseWords: [14.0, 14.55, 15.15],
  digits: 16.0,
  parsed: 17.5,
  toCard: 19.8,
  // S04 review
  review: 21.0,
  fields: [21.5, 22.25, 23.0, 23.75],
  ambigIn: 24.5,
  ambigPick: 26.0,
  saveTap: 27.0,
  saved: 27.25,
  toDash: 28.25,
  // S05 dashboard
  dash: 29.0,
  chapters: [29.0, 31.0, 32.5, 34.0, 35.5, 37.0],
  toFlow: 38.75,
  // S06 flow & categories
  bars: 40.0,
  toCategories: 43.0,
  donut: 44.75,
  insight: 45.75,
  toSearch: 47.25,
  // S07 history
  history: 48.0,
  typing: 49.25,
  searched: 50.0,
  chips: 51.0,
  filtered: 51.75,
  edit: 53.25,
  del: 54.75,
  toChart: 56.25,
  // S08 analytics
  analytics: 57.0,
  ranges: [57.25, 59.25, 61.25],
  cats: 62.75,
  toRing: 64.25,
  // S09 savings
  ring: 65.0,
  savingsPhone: 66.5,
  deposit: 68.5,
  ringGrow: 69.75,
  cheer: 70.5,
  toChat: 72.25,
  // S10 assistant
  chat: 73.0,
  question: 73.5,
  answer: 75.5,
  balanceQ: 77.75,
  toSettings: 79.25,
  // S11 appearance
  settings: 80.0,
  themeFlip: 81.25,
  toBrand: 82.6,
  // S12 CTA
  cta: 83.4,
  qrStatic: 83.9,
  headline: 84.0,
  subline: 85.25,
  finalChord: 88.0,
};

export const sceneAt = (t) => Object.entries(SCENES).find(([, [a, b]]) => t >= a && t < b)?.[0] ?? "S12";
