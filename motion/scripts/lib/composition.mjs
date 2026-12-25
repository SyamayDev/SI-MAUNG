/** Starts the frame-accurate composition page and a browser that drives it. */
import puppeteer from "puppeteer-core";
import { createServer } from "vite";
import { join } from "node:path";
import { APP, MOTION, VIDEO, chromePath } from "./common.mjs";

/** page: the composition entry ("" = the product reel, "android.html" = the 30-s Android film). */
export async function openComposition({ page: entry = "" } = {}) {
  const server = await createServer({
    configFile: false,
    root: join(MOTION, "src/composition"),
    logLevel: "warn",
    resolve: { alias: { "@app": join(APP, "src") } },
    server: { port: 0, host: "127.0.0.1", hmr: false, fs: { allow: [MOTION, APP] } },
  });
  await server.listen();
  const url = server.resolvedUrls.local[0];
  const browser = await puppeteer.launch({
    executablePath: chromePath(),
    headless: "new",
    args: ["--no-sandbox", "--hide-scrollbars", "--force-color-profile=srgb", "--ignore-gpu-blocklist", "--enable-webgl", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--font-render-hinting=none"],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: VIDEO.width, height: VIDEO.height, deviceScaleFactor: 1 });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto(url + entry, { waitUntil: "load", timeout: 120000 });
  await page.waitForFunction(() => window.__ready || window.__error, { timeout: 180000 });
  const err = await page.evaluate(() => window.__error);
  if (err) throw new Error(`Komposisi gagal dimuat:\n${err}`);
  return {
    page,
    errors,
    async close() {
      await browser.close();
      await server.close();
    },
  };
}
