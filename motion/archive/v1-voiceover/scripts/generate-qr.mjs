/**
 * Real, locally generated QR code for https://si-maung.vercel.app/ —
 * high contrast, 4-module quiet zone, no logo over the modules — and a
 * decode check (jsQR) that must return the exact URL, or the script fails.
 *   out/stills/si-maung-qr.png        large export (32 px per module)
 *   out/stills/si-maung-qr-video.png  for the end card (12 px per module, shown 1:1)
 */
import QRCode from "qrcode";
import { PNG } from "pngjs";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { OUT, PROJECT, ensureDir, log, readJson, writeJson } from "./lib/common.mjs";
import { URL, decodePng } from "./lib/qr.mjs";

const STILLS = ensureDir(join(OUT, "stills"));

async function make(file, scale) {
  await QRCode.toFile(file, URL, { errorCorrectionLevel: "Q", margin: 4, scale, color: { dark: "#0e1533ff", light: "#ffffffff" } });
  const got = decodePng(file);
  if (got !== URL) throw new Error(`QR ${file} tidak terbaca sebagai URL yang benar (hasil: ${got})`);
  const png = PNG.sync.read(readFileSync(file));
  return { file, width: png.width, height: png.height, decoded: got };
}

const qr = QRCode.create(URL, { errorCorrectionLevel: "Q" });
const big = await make(join(STILLS, "si-maung-qr.png"), 32);
const video = await make(join(STILLS, "si-maung-qr-video.png"), 12);
const info = { url: URL, version: qr.version, modules: qr.modules.size, errorCorrection: "Q", quietZoneModules: 4, colors: "#0e1533 di atas #ffffff", exports: [big, video].map((e) => ({ ...e, file: e.file.replace(/\\/g, "/").split("/motion/")[1] })), decodeCheck: "jsQR 1.4.0 — lolos (persis sama)" };
writeJson(join(OUT, "reports/qr-validation.json"), info);
const manifestFile = join(PROJECT, "asset-manifest.json");
const manifest = readJson(manifestFile);
manifest.qr = info;
writeJson(manifestFile, manifest);
log("qr", `versi ${qr.version}, ${qr.modules.size}×${qr.modules.size} modul; terverifikasi: ${big.decoded}`);
