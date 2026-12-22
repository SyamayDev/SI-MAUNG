/**
 * Deterministic randomness for everything the page evaluates after this
 * module (MAUNG's blink and ear-flick timing use Math.random). Imported first.
 */
let a = 0x51a1a;
Math.random = () => {
  a = (a + 0x6d2b79f5) >>> 0;
  let t = a;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
