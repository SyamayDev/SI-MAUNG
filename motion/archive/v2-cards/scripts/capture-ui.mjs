/**
 * Captures the REAL SI-MAUNG interface for the reel.
 *  1. builds the app (../src, unchanged) with the in-memory demo backend
 *  2. serves it locally and drives Chrome at phone size (390×844 @3x)
 *  3. clock fixed to Wed 28 Oct 2026 10:00 WIB; microphone replaced by a
 *     scripted SpeechRecognition that "hears" the demo phrase
 * Output: assets/ui/*.png + project/asset-manifest.json (ui section).
 * Synthetic data only — no real account, no network, no secrets.
 */
import puppeteer from "puppeteer-core";
import { build } from "vite";
import { join } from "node:path";
import { ASSETS, CACHE, MOTION, PROJECT, chromePath, ensureDir, log, readJson, serveStatic, writeJson } from "./lib/common.mjs";
import { DEMO_NOW_ISO } from "../src/data/demoData.js";
import { existsSync, writeFileSync } from "node:fs";
import { PNG } from "pngjs";

const UI = ensureDir(join(ASSETS, "ui"));
const VIEW = { width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const shots = [];

function initScript({ now, theme, scenario }) {
  const RealDate = Date;
  const offset = now - RealDate.now();
  class DemoDate extends RealDate {
    constructor(...args) {
      if (args.length === 0) super(RealDate.now() + offset);
      else super(...args);
    }
    static now() {
      return RealDate.now() + offset;
    }
  }
  DemoDate.UTC = RealDate.UTC;
  DemoDate.parse = RealDate.parse;
  window.Date = DemoDate;
  try {
    localStorage.setItem("simaung:theme", theme);
    localStorage.setItem("demo:scenario", scenario);
  } catch {
    /* ignore */
  }
  // Scripted microphone: the page's own recogniser code runs; we feed it words.
  class ScriptedRecognition {
    constructor() {
      window.__rec = this;
    }
    start() {
      setTimeout(() => this.onstart?.(), 40);
    }
    stop() {
      setTimeout(() => this.onend?.(), 40);
    }
    abort() {}
  }
  window.SpeechRecognition = ScriptedRecognition;
  window.webkitSpeechRecognition = ScriptedRecognition;
  window.__say = (text, final = false) => {
    const result = [{ transcript: text }];
    result.isFinal = final;
    window.__rec?.onresult?.({ results: [result] });
  };
  window.__endSpeech = () => window.__rec?.onend?.();
}

async function openPage(browser, base, path, { theme = "light", scenario = "full" } = {}) {
  const page = await browser.newPage();
  await page.setViewport(VIEW);
  await page.emulateTimezone("Asia/Jakarta");
  await page.setExtraHTTPHeaders({ "Accept-Language": "id-ID,id;q=0.9" });
  await page.evaluateOnNewDocument(initScript, { now: Date.parse(DEMO_NOW_ISO), theme, scenario });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.__errors = errors;
  await page.goto(base + path, { waitUntil: "load" });
  await page.waitForFunction(() => !document.getElementById("boot-static") && !document.querySelector(".boot"), { timeout: 20000 });
  await sleep(600);
  return page;
}

async function engage3D(page) {
  await page.mouse.move(200, 400);
  await page.evaluate(() => window.dispatchEvent(new Event("scroll")));
  await page.waitForSelector(".scene-host.is-live", { timeout: 40000 }).catch(() => log("capture", "3D tidak hidup — memakai ilustrasi"));
  await sleep(800);
}

/**
 * rects: { key: selector | { text, within } } → element boxes in screenshot
 * pixels (×3), so the film can land morphs exactly on real UI elements.
 */
async function shot(page, name, description, { clip, rects = {} } = {}) {
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await sleep(250);
  const boxes = await page.evaluate((spec) => {
    const out = {};
    for (const [key, q] of Object.entries(spec)) {
      let el = null;
      if (q && q.all) {
        // every visible match, in document order (e.g. each bar of a chart)
        out[key] = [...document.querySelectorAll(q.all)]
          .filter((e) => e.getClientRects().length)
          .map((e) => e.getBoundingClientRect())
          .map((r) => [r.x * 3, r.y * 3, r.width * 3, r.height * 3].map((v) => Math.round(v)));
        if (!out[key].length) delete out[key];
        continue;
      }
      if (typeof q === "string") {
        el = [...document.querySelectorAll(q)].find((e) => e.getClientRects().length) || null;
      } else {
        const norm = (s) => s.replace(/[\s ]+/g, " ").trim();
        const scope = q.within ? document.querySelector(q.within) : document;
        const all = [...(scope?.querySelectorAll(q.tag || "*") || [])].filter((e) => e.getClientRects().length && norm(e.textContent).includes(q.text));
        el = q.last ? all[all.length - 1] : all.sort((a, b) => a.textContent.length - b.textContent.length)[0];
      }
      if (!el) continue;
      const r = el.getBoundingClientRect();
      out[key] = [r.x * 3, r.y * 3, r.width * 3, r.height * 3].map((v) => Math.round(v));
    }
    return out;
  }, rects);
  const missing = Object.keys(rects).filter((k) => !boxes[k]);
  if (missing.length) log("capture", `  (elemen tidak ditemukan di ${name}: ${missing.join(", ")})`);
  const file = join(UI, `${name}.png`);
  // MAUNG blinks every 2–5 s in the app. Where the live 3D scene is on screen,
  // take a burst and keep the frame with his eyes most open (most dark pupil
  // pixels inside the 3D canvas) — never a mid-blink frame.
  const sceneRect = await page.evaluate(() => {
    const c = document.querySelector(".scene-host.is-live canvas");
    if (!c) return null;
    const r = c.getBoundingClientRect();
    const x0 = Math.max(0, r.left), y0 = Math.max(0, r.top), x1 = Math.min(innerWidth, r.right), y1 = Math.min(innerHeight, r.bottom);
    return x1 - x0 > 40 && y1 - y0 > 40 ? [x0 * 3, y0 * 3, x1 * 3, y1 * 3].map(Math.round) : null;
  });
  if (sceneRect && !clip) {
    let best = null;
    for (let i = 0; i < 9; i++) {
      const buf = await page.screenshot({ type: "png", captureBeyondViewport: false });
      const png = PNG.sync.read(buf);
      let score = 0;
      for (let y = sceneRect[1]; y < sceneRect[3]; y += 2) {
        for (let x = sceneRect[0]; x < sceneRect[2]; x += 2) {
          const k = (y * png.width + x) * 4;
          const r = png.data[k], g = png.data[k + 1], b = png.data[k + 2];
          if (r < 75 && g < 55 && b < 50 && r + 8 >= b) score++; // dark warm pixels = pupils
        }
      }
      if (!best || score > best.score) best = { score, buf };
      await sleep(170);
    }
    writeFileSync(file, best.buf);
  } else {
    await page.screenshot({ path: file, type: "png", clip, captureBeyondViewport: false });
  }
  shots.push({ name, file: `assets/ui/${name}.png`, description, size: clip ? [Math.round(clip.width * 3), Math.round(clip.height * 3)] : [1170, 2532], rects: boxes });
  log("capture", name);
}

async function clickText(page, selector, text) {
  const ok = await page.evaluate(
    (sel, t) => {
      const el = [...document.querySelectorAll(sel)].find((e) => e.textContent.replace(/\s+/g, " ").includes(t) && e.offsetParent !== null);
      if (!el) return false;
      el.scrollIntoView({ block: "center" });
      el.click();
      return true;
    },
    selector,
    text
  );
  if (!ok) throw new Error(`Tombol "${text}" tidak ditemukan`);
}

async function scrollChapter(page, i, n = 0) {
  await page.evaluate(
    (ci, ni) => {
      const el = document.querySelector(`[data-chapter="${ci}"]`);
      const vh = innerHeight;
      const top = el.getBoundingClientRect().top + scrollY;
      const pinEnd = Math.max(top + 1, top + el.offsetHeight - vh);
      const steps = Number(el.dataset.steps) || 1;
      window.scrollTo(0, top + (pinEnd - top) * 0.8 * ((ni + 0.5) / steps));
    },
    i,
    n
  );
  await sleep(1900);
}

async function main() {
  log("capture", "build aplikasi asli + backend demo");
  await build({ configFile: join(MOTION, "capture/vite.capture.config.mjs") });
  const root = join(CACHE, "app-capture");
  const { server, port } = await serveStatic(root);
  const base = `http://127.0.0.1:${port}`;
  const browser = await puppeteer.launch({
    executablePath: chromePath(),
    headless: "new",
    args: ["--no-sandbox", "--hide-scrollbars", "--force-color-profile=srgb", "--ignore-gpu-blocklist", "--enable-webgl", "--lang=id-ID"],
  });
  const allErrors = [];
  try {
    // ---------- Dashboard: the six chapters (light) ----------
    let page = await openPage(browser, base, "/dashboard");
    await engage3D(page);
    const chapters = [
      [0, 0, "dash-1-ringkasan", "Beranda babak 1 — saldo & tombol Catat dengan suara"],
      [1, 0, "dash-2-suara", "Babak 2 — Suara: ucapkan"],
      [1, 1, "dash-2-suara-periksa", "Babak 2 — Suara: periksa"],
      [2, 0, "dash-3-arus", "Babak 3 — Arus bulan ini: masuk & keluar"],
      [2, 1, "dash-3-arus-terbaru", "Babak 3 — transaksi terbaru"],
      [3, 0, "dash-4-kategori", "Babak 4 — pola kategori"],
      [3, 1, "dash-4-wawasan", "Babak 4 — wawasan dari catatan"],
      [4, 0, "dash-5-tabungan", "Babak 5 — tujuan tabungan"],
      [5, 0, "dash-6-menu", "Babak 6 — aksi cepat / menu"],
    ];
    for (const [i, n, name, desc] of chapters) {
      await scrollChapter(page, i, n);
      await shot(page, name, desc, { rects: { card: `[data-chapter="${i}"] [data-step-card="${n}"]`, panel: `[data-chapter="${i}"] [data-panel]`, rail: ".chapter-rail", balance: ".hero__balance" } });
    }
    allErrors.push(...page.__errors);
    await page.close();

    // ---------- Dashboard hero, dark theme ----------
    page = await openPage(browser, base, "/dashboard", { theme: "dark" });
    await engage3D(page);
    await shot(page, "dash-1-ringkasan-dark", "Beranda babak 1 — tema gelap");
    await page.close();

    // ---------- Voice capture: the signature flow (before the salary exists) ----------
    page = await openPage(browser, base, "/dashboard", { scenario: "pre-voice" });
    await engage3D(page);
    await shot(page, "dash-1-pre-voice", "Beranda sebelum gaji Oktober dicatat", { rects: { record: { text: "Catat dengan suara", within: '[data-chapter="0"]', tag: "button" }, balance: ".hero__balance" } });
    await clickText(page, '[data-chapter="0"] button', "Catat dengan suara");
    await page.waitForSelector(".capture__mic", { timeout: 10000 });
    await sleep(700);
    await shot(page, "voice-1-idle", "Lembar Catat dengan suara — siap", { rects: { mic: ".capture__mic", sheet: ".dialog" } });
    await page.click(".capture__mic");
    await sleep(300);
    await page.evaluate(() => window.__say("gajian tiga"));
    await sleep(250);
    await page.evaluate(() => window.__say("gajian tiga juta"));
    await sleep(350);
    await shot(page, "voice-2-listening", "Mendengarkan — transkrip berjalan", { rects: { mic: ".capture__mic", transcript: ".capture__transcript", sheet: ".dialog" } });
    await page.evaluate(() => window.__say("gajian tiga juta setengah"));
    await sleep(350);
    await shot(page, "voice-3-heard", "Mendengarkan — kalimat lengkap", { rects: { mic: ".capture__mic", transcript: ".capture__transcript", sheet: ".dialog" } });
    await page.evaluate(() => window.__endSpeech());
    await page.waitForSelector(".capture__review", { timeout: 10000 });
    await sleep(900);
    await page.evaluate(() => document.querySelector(".dialog__body, .dialog [class*=body], .capture")?.scrollTo?.(0, 0));
    await shot(page, "voice-4-review", "Periksa hasil MAUNG — Pemasukan Rp 3.500.000", { rects: { amount: "#tx-amount", type: '.segmented__option[aria-checked="true"]', category: "#tx-category", date: "#tx-transaction_date", description: "#tx-description", heard: ".capture__heard", save: { text: "Simpan transaksi", tag: "button" }, sheet: ".dialog" } });
    await clickText(page, ".capture__review button[type=submit]", "Simpan transaksi");
    await page.waitForSelector(".capture__saved", { timeout: 10000 });
    await sleep(900);
    await shot(page, "voice-5-saved", "Tercatat! +Rp 3.500.000", { rects: { amount: ".capture__saved-amount", sheet: ".dialog" } });
    await page.keyboard.press("Escape");
    await sleep(900);
    await page.evaluate(() => window.scrollTo(0, 0));
    await sleep(1200);
    await shot(page, "dash-1-after-voice", "Beranda setelah gaji tersimpan", { rects: { balance: ".hero__balance", month: ".hero__month", record: { text: "Catat dengan suara", within: '[data-chapter="0"]', tag: "button" } } });
    // ambiguity: typed sentence, two readings offered
    await clickText(page, '[data-chapter="0"] button', "Ketik");
    await page.waitForSelector("#capture-text", { timeout: 10000 });
    await page.type("#capture-text", "dua juta lima ratus buat laptop", { delay: 15 });
    await page.keyboard.press("Enter");
    await page.waitForSelector(".tx-editor__choice", { timeout: 10000 });
    await sleep(700);
    await shot(page, "ambig-1-choices", "Nominal ambigu — dua pilihan", { rects: { choices: ".tx-editor__choices", first: ".tx-editor__choice", heard: ".capture__heard" } });
    await page.click(".tx-editor__choice");
    await sleep(500);
    await shot(page, "ambig-2-picked", "Nominal dipilih: Rp 2.500.000", { rects: { choices: ".tx-editor__choices", amount: "#tx-amount" } });
    allErrors.push(...page.__errors);
    await page.close();

    // ---------- History ----------
    page = await openPage(browser, base, "/transactions");
    await sleep(800);
    await shot(page, "history-1-list", "Riwayat transaksi", { rects: { search: "#tx-search", list: ".tx-group, .tx-list" } });
    // a view with both money in and money out
    await page.evaluate(() => {
      const g = document.querySelectorAll(".tx-group")[0];
      window.scrollTo(0, g.getBoundingClientRect().top + scrollY - 120);
    });
    await sleep(900);
    await shot(page, "history-6-rows", "Riwayat — pemasukan & pengeluaran", {
      rects: { income: ".tx-row:has(.tx-row__amount--income)", expense: ".tx-row:has(.tx-row__amount--expense)", rows: { all: ".tx-row" }, groups: { all: ".tx-group" } },
    });
    await page.evaluate(() => window.scrollTo(0, 0));
    await sleep(600);
    await page.type("#tx-search", "kopi", { delay: 30 });
    await sleep(900);
    await shot(page, "history-2-search", "Cari: kopi", { rects: { search: "#tx-search" } });
    await page.evaluate(() => {
      const i = document.querySelector("#tx-search");
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
      set.call(i, "");
      i.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await sleep(400);
    await page.evaluate(() => {
      const d = document.querySelector(".filters__more");
      if (d && !d.open) d.querySelector("summary").click();
    });
    await sleep(400);
    await page.select("#tx-cat", "food");
    await sleep(300);
    await page.select("#tx-period", "this-month");
    await sleep(900);
    await page.evaluate(() => document.querySelector(".filters")?.scrollIntoView({ block: "start" }));
    await sleep(500);
    await shot(page, "history-3-filter", "Saring: Makanan & Minuman, bulan ini", { rects: { cat: "#tx-cat", period: "#tx-period" } });
    await page.evaluate(() => window.scrollTo(0, 0));
    await sleep(300);
    await page.evaluate(() => document.querySelector('button[aria-label^="Ubah transaksi"]')?.click());
    await sleep(1200);
    await shot(page, "history-4-edit", "Ubah transaksi");
    await page.keyboard.press("Escape");
    await sleep(700);
    await page.evaluate(() => document.querySelector('button[aria-label^="Hapus transaksi"]')?.click());
    await sleep(900);
    await shot(page, "history-5-delete", "Hapus dengan konfirmasi");
    await page.keyboard.press("Escape");
    allErrors.push(...page.__errors);
    await page.close();

    // ---------- Analytics ----------
    page = await openPage(browser, base, "/analytics");
    await sleep(2200);
    for (const [label, name] of [["3 bln", "analytics-3"], ["6 bln", "analytics-6"], ["12 bln", "analytics-12"]]) {
      await clickText(page, ".segmented__option", label);
      await page.evaluate(() => window.scrollTo(0, 0));
      await sleep(2000);
      await shot(page, name, `Analitik — ${label}`, { rects: { chart: "#chart-monthly", range: ".segmented" } });
    }
    // the 12-month bar chart itself (recharts), with every bar's box for a per-bar grow
    await page.evaluate(() => document.querySelector('section[aria-labelledby="chart-monthly"]')?.scrollIntoView({ block: "center" }));
    await sleep(1800);
    await shot(page, "analytics-chart-12", "Analitik — grafik 12 bulan", {
      rects: { panel: 'section[aria-labelledby="chart-monthly"]', plot: 'section[aria-labelledby="chart-monthly"] .recharts-surface', bars: { all: 'section[aria-labelledby="chart-monthly"] .recharts-bar-rectangle path' } },
    });
    await page.evaluate(() => document.getElementById("chart-cats")?.scrollIntoView({ block: "start" }));
    await sleep(1800);
    await shot(page, "analytics-cats", "Analitik — rincian kategori");
    await page.evaluate(() => document.getElementById("insights-title")?.scrollIntoView({ block: "start" }));
    await sleep(900);
    await shot(page, "analytics-insights", "Analitik — wawasan");
    allErrors.push(...page.__errors);
    await page.close();

    // ---------- Savings ----------
    page = await openPage(browser, base, "/savings");
    await sleep(1200);
    await shot(page, "savings-1-list", "Tujuan tabungan", { rects: { card: ".goal-card", ring: ".goal-card__head svg", amount: ".goal-card__amount", cards: { all: ".goal-card" }, rings: { all: ".goal-card__head svg" } } });
    await clickText(page, ".goal-card__actions button", "Setor / tarik");
    await page.waitForSelector("#contrib-amount", { timeout: 10000 });
    await page.type("#contrib-amount", "400000", { delay: 20 });
    await sleep(700);
    await shot(page, "savings-2-deposit", "Setor ke Laptop baru", { rects: { amount: "#contrib-amount", submit: { text: "Setor", tag: "button", within: ".dialog", last: true }, sheet: ".dialog" } });
    await clickText(page, '.dialog button[type="submit"]', "Setor");
    await page.waitForFunction(() => !document.querySelector("#contrib-amount"), { timeout: 10000 });
    await sleep(1400);
    await page.evaluate(() => window.scrollTo(0, 0));
    await sleep(600);
    await shot(page, "savings-3-after", "Tujuan tabungan setelah setor Rp 400.000", { rects: { card: ".goal-card", ring: ".goal-card__head svg", amount: ".goal-card__amount" } });
    allErrors.push(...page.__errors);
    await page.close();

    // ---------- Assistant ----------
    page = await openPage(browser, base, "/ai");
    await sleep(700);
    await page.type("#chat-input", "Berapa pengeluaran makan minggu ini?", { delay: 12 });
    await page.keyboard.press("Enter");
    await sleep(1300);
    await shot(page, "assistant-1-answer", "Asisten — pengeluaran makan minggu ini", { rects: { question: { text: "Berapa pengeluaran makan minggu ini?", tag: "div" }, answer: { text: "minggu ini: Rp 40.000", tag: "div", last: true }, composer: ".chat__composer" } });
    await page.type("#chat-input", "Saldoku berapa?", { delay: 12 });
    await page.keyboard.press("Enter");
    await sleep(1300);
    await shot(page, "assistant-2-balance", "Asisten — saldo");
    allErrors.push(...page.__errors);
    await page.close();

    // ---------- Settings ----------
    page = await openPage(browser, base, "/settings");
    await sleep(800);
    await shot(page, "settings-1-top", "Pengaturan — profil & suara");
    await page.evaluate(() => document.getElementById("set-display")?.scrollIntoView({ block: "start" }));
    await sleep(600);
    await shot(page, "settings-2-light", "Tampilan — tema terang", { rects: { theme: ".segmented" } });
    await clickText(page, ".segmented__option", "Gelap");
    await sleep(1000);
    await shot(page, "settings-3-dark", "Tampilan — tema gelap", { rects: { theme: ".segmented" } });
    allErrors.push(...page.__errors);
    await page.close();
  } finally {
    await browser.close();
    server.close();
  }

  const manifestFile = join(PROJECT, "asset-manifest.json");
  const manifest = existsSync(manifestFile) ? readJson(manifestFile) : {};
  manifest.ui = {
    source: "Aplikasi SI-MAUNG asli (src/, tidak diubah) dibangun dengan backend demo in-memory (motion/capture/fakeSupabase.js). Data sintetis, pengguna fiktif.",
    viewport: "390×844 CSS px @3x = 1170×2532 px",
    clock: "Rabu, 28 Oktober 2026 10:00 WIB (Asia/Jakarta)",
    shots,
  };
  writeJson(manifestFile, manifest);
  const unexpected = allErrors.filter((e) => !/favicon|manifest/i.test(e));
  log("capture", `${shots.length} tangkapan layar; error konsol: ${unexpected.length ? unexpected.join(" | ") : "tidak ada"}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
