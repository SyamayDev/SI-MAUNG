/** QR helpers shared by generation and validation (no side effects). */
import jsQR from "jsqr";
import { PNG } from "pngjs";
import { readFileSync } from "node:fs";

export const URL = "https://si-maung.vercel.app/";

/** Decode the QR in a PNG (full resolution); null when nothing is found. */
export function decodePng(file) {
  const png = PNG.sync.read(readFileSync(file));
  const r = jsQR(new Uint8ClampedArray(png.data), png.width, png.height, { inversionAttempts: "dontInvert" });
  return r ? r.data : null;
}
