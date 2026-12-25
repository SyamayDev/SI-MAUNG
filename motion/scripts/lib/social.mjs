/**
 * Shared pieces for the social images (scripts/create-android-banner.mjs): fonts, colours,
 * paper grain, the phone frame around the real app capture, the QR code, and a render step
 * that fails unless the QR decodes back to the exact URL from the finished PNG.
 */
import QRCode from "qrcode";
import puppeteer from "puppeteer-core";
import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { APP, MOTION, chromePath, ensureDir, log } from "./common.mjs";
import { URL, decodePng } from "./qr.mjs";

export const file = (p) => pathToFileURL(p).href;
const font = (name) => file(join(APP, "node_modules/@fontsource-variable", name));
export const image = (name) => file(join(APP, "public/images", name));

const screen = join(MOTION, "assets/ui/dash-1-ringkasan.png");
if (!existsSync(screen)) throw new Error("assets/ui/dash-1-ringkasan.png belum ada — jalankan `npm run capture` dulu.");

/** QR at whole pixels per module: 37 modules + 2×4 quiet zone = 45 × scale px. */
export const qrDataUrl = (scale) =>
  QRCode.toDataURL(URL, { errorCorrectionLevel: "Q", margin: 4, scale, color: { dark: "#0e1533ff", light: "#ffffffff" } });

export const baseCss = (W, H) => `
@font-face { font-family: "Fraunces"; src: url("${font("fraunces/files/fraunces-latin-soft-normal.woff2")}") format("woff2"); font-weight: 100 900; font-style: normal; }
@font-face { font-family: "Fraunces"; src: url("${font("fraunces/files/fraunces-latin-soft-italic.woff2")}") format("woff2"); font-weight: 100 900; font-style: italic; }
@font-face { font-family: "Manrope"; src: url("${font("manrope/files/manrope-latin-wght-normal.woff2")}") format("woff2"); font-weight: 200 800; }
:root { --navy: #0e1533; --navy-2: #172055; --cream: #f9efdd; --paper: #fbf5ea; --amber: #f2a81d; --amber-ink: #a15c00; --muted: #4b5274; }
* { box-sizing: border-box; margin: 0; }
html, body { width: ${W}px; height: ${H}px; overflow: hidden; }
body { background: var(--cream); color: var(--navy); font-family: "Manrope", sans-serif; position: relative; }

/* paper grain — keeps the flat colour from looking like a vector template */
.grain { position: absolute; inset: 0; opacity: .32; mix-blend-mode: multiply; pointer-events: none; z-index: 5; }

/* phone: plain dark bezel; the screen is the real capture with its web header row cropped off */
.phone { position: absolute; z-index: 6; border-radius: 62px; background: #0b0f22; padding: 14px; box-shadow: 0 40px 80px -40px rgba(14,21,51,.55); }
.phone .scr { border-radius: 49px; overflow: hidden; position: relative; background: var(--paper); }
.phone .bar { height: 46px; display: flex; align-items: center; justify-content: space-between; padding: 6px 32px 0 36px;
  font-weight: 700; font-size: 17px; color: var(--navy); background: #f8ecd9; position: relative; z-index: 1; }
.phone .cam { position: absolute; left: 50%; top: 14px; width: 18px; height: 18px; margin-left: -9px; border-radius: 50%; background: #0b0f22; }
.phone .bar i { display: inline-flex; gap: 6px; align-items: center; }
.phone .bar i span { display: block; background: var(--navy); border-radius: 2px; }
.phone .shot { display: block; width: 100%; margin-top: -64px; }

/* QR card: nothing is drawn over the code or its quiet zone */
.qr { position: relative; z-index: 6; width: 470px; height: 339px; background: #fff; border-radius: 26px;
  box-shadow: 0 1px 0 rgba(14,21,51,.08), 0 18px 40px -22px rgba(14,21,51,.35); display: flex; align-items: center; padding: 12px; }
.qr img { width: 315px; height: 315px; image-rendering: pixelated; flex: none; }
.qr ol { list-style: none; padding: 0 0 0 10px; display: grid; gap: 26px; }
.qr li { display: grid; grid-template-columns: 30px 1fr; gap: 10px; align-items: center; font-weight: 700; font-size: 22px; line-height: 1.15; white-space: nowrap; }
.qr li b { width: 30px; height: 30px; border-radius: 50%; background: var(--amber); color: var(--navy); display: grid; place-items: center; font-size: 16px; font-weight: 800; }
`;

export const grain = (W, H) =>
  `<svg class="grain" width="${W}" height="${H}" aria-hidden="true"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .45  0 0 0 0 .38  0 0 0 0 .25  0 0 0 .55 0"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>`;

export const phone = (style, cls = "") => `<div class="phone ${cls}" style="${style}"><div class="scr">
  <div class="bar"><span>09.41</span><span class="cam"></span><i><span style="width:4px;height:8px"></span><span style="width:4px;height:11px"></span><span style="width:4px;height:14px"></span><span style="width:24px;height:12px;border-radius:3px"></span></i></div>
  <img class="shot" src="${file(screen)}" alt="">
</div></div>`;

export const qrCard = (src, style = "") => `<div class="qr" style="${style}"><img src="${src}" alt="QR si-maung.vercel.app">
  <ol><li><b>1</b>Scan</li><li><b>2</b>Unduh</li><li><b>3</b>Pasang</li></ol></div>`;

export const phoneIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/></svg>`;

/** Render one page to PNG and verify its QR; returns the output path. */
export async function renderSocial({ name, W, H, html }) {
  const page = join(ensureDir(join(MOTION, ".cache/social")), `${name}.html`);
  writeFileSync(page, html);
  const out = join(ensureDir(join(MOTION, "renders/social")), `${name}.png`);
  const browser = await puppeteer.launch({ executablePath: chromePath(), args: ["--allow-file-access-from-files", "--force-color-profile=srgb"] });
  try {
    const tab = await browser.newPage();
    await tab.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
    await tab.goto(file(page), { waitUntil: "networkidle0" });
    await tab.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map((i) => i.decode()));
    });
    const fonts = await tab.evaluate(() => ["Fraunces", "Manrope"].map((f) => document.fonts.check(`700 40px "${f}"`)));
    if (fonts.includes(false)) throw new Error("Font belum termuat");
    await tab.screenshot({ path: out, type: "png" });
  } finally {
    await browser.close();
  }
  const decoded = decodePng(out);
  if (decoded !== URL) throw new Error(`QR di ${name}.png tidak terbaca sebagai ${URL} (hasil: ${decoded})`);
  log("banner", `renders/social/${name}.png — ${W}×${H}, QR terbaca: ${decoded}`);
  return out;
}
