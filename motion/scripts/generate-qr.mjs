/**
 * Real, locally generated QR code for https://si-maung.vercel.app/ —
 * high contrast, 4-module quiet zone, nothing over the modules — and a
 * decode check (jsQR) that must return the exact URL, or the script fails.
 *   public/qr/SI-MAUNG-QR.png          print/large export (32 px per module)
 *   public/qr/si-maung-qr-video.png    end card (13 px per module, shown 1:1 = 481 px)
 *   qa/qr-validation.json
 */
import QRCode from "qrcode";
import { PNG } from "pngjs";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { MOTION, PROJECT, ensureDir, log, readJson, writeJson } from "./lib/common.mjs";
import { URL, decodePng } from "./lib/qr.mjs";

const DIR = ensureDir(join(MOTION, "public/qr"));

async function make(file, scale) {
  await QRCode.toFile(file, URL, { errorCorrectionLevel: "Q", margin: 4, scale, color: { dark: "#0e1533ff", light: "#ffffffff" } });
  const got = decodePng(file);
  if (got !== URL) throw new Error(`QR ${file} tidak terbaca sebagai URL yang benar (hasil: ${got})`);
  const png = PNG.sync.read(readFileSync(file));
  return { file: file.replace(/\\/g, "/").split("/motion/")[1], width: png.width, height: png.height, decoded: got };
}

const qr = QRCode.create(URL, { errorCorrectionLevel: "Q" });
const big = await make(join(DIR, "SI-MAUNG-QR.png"), 32);
const video = await make(join(DIR, "si-maung-qr-video.png"), 13);
if (video.width !== 481) throw new Error(`QR video ${video.width} px, harus 481 px (37 modul × 13 px)`);
const info = {
  url: URL,
  version: qr.version,
  modules: qr.modules.size,
  errorCorrection: "Q (±25%)",
  quietZoneModules: 4,
  colors: "#0e1533 di atas #ffffff",
  exports: [big, video],
  decodeCheck: "jsQR — lolos, hasil persis sama dengan URL",
};
writeJson(join(ensureDir(join(MOTION, "qa")), "qr-validation.json"), info);
const manifestFile = join(PROJECT, "asset-manifest.json");
const manifest = readJson(manifestFile);
manifest.qr = info;
writeJson(manifestFile, manifest);
log("qr", `versi ${qr.version}, ${qr.modules.size}×${qr.modules.size} modul; terverifikasi: ${big.decoded}`);
