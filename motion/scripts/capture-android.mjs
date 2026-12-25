/**
 * Screens for the Android-update film, captured from the REAL native app on an Android
 * emulator (not the website): the app is built with the demo backend and a boot script
 * (capture/vite.android-film.config.mjs), packaged as a throwaway debug APK, installed,
 * and driven over the WebView's DevTools socket. The emulator display is set to the film
 * phone's screen size (1170×2532) and SystemUI demo mode gives a clean status bar.
 * Afterwards the real web assets are copied back into the Android project.
 *
 *   node scripts/capture-android.mjs            (emulator must be running: adb devices)
 *   → assets/ui-android/*.png + project/android-shots.json (element boxes, screenshot px)
 *
 * Also captures the website's "SI-MAUNG kini ada di Android" popup (real production build,
 * Android user agent) for the install scene.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, cpSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";
import puppeteer from "puppeteer-core";
import { build, preview } from "vite";
import { APP, CACHE, MOTION, chromePath, log } from "./lib/common.mjs";

const OUT = join(MOTION, "assets/ui-android");
const W = 1170;
const H = 2532;
const PKG = "io.github.syamaydev.simaung";
const SDK = process.env.ANDROID_HOME || join(process.env.LOCALAPPDATA || join(homedir(), "AppData/Local"), "Android/Sdk");
const ADB = join(SDK, "platform-tools", process.platform === "win32" ? "adb.exe" : "adb");
const JBR = process.env.JAVA_HOME || "C:/Program Files/Android/Android Studio/jbr";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function adb(args, opts = {}) {
  const r = spawnSync(ADB, args, { encoding: opts.binary ? "buffer" : "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0 && !opts.ok) throw new Error(`adb ${args.join(" ")} gagal: ${r.stderr}`);
  return r.stdout;
}
const sh = (cmd, opts) => adb(["shell", cmd], opts);
function screencap(name) {
  const png = adb(["exec-out", "screencap", "-p"], { binary: true });
  writeFileSync(join(OUT, `${name}.png`), png);
  log("android", `${name}.png`);
}

/* ------------------------------------------------------------ DevTools of the app's WebView */
let ws;
let seq = 0;
const pending = new Map();
async function connect() {
  for (let i = 0; i < 40; i++) {
    const pid = sh(`pidof ${PKG}`, { ok: true }).trim();
    if (pid) {
      adb(["forward", "tcp:9334", `localabstract:webview_devtools_remote_${pid}`], { ok: true });
      try {
        const list = await (await fetch("http://127.0.0.1:9334/json")).json();
        const page = list.find((t) => t.type === "page");
        if (page) {
          ws = new WebSocket(page.webSocketDebuggerUrl);
          ws.onmessage = (m) => {
            const d = JSON.parse(m.data);
            if (d.id && pending.has(d.id)) {
              pending.get(d.id)(d);
              pending.delete(d.id);
            }
          };
          await new Promise((r) => (ws.onopen = r));
          return;
        }
      } catch {
        /* not ready yet */
      }
    }
    await sleep(500);
  }
  throw new Error("WebView DevTools tidak tersambung");
}
async function js(expression) {
  const id = ++seq;
  const res = await new Promise((r) => {
    pending.set(id, r);
    ws.send(JSON.stringify({ id, method: "Runtime.evaluate", params: { expression, awaitPromise: true, returnByValue: true } }));
  });
  if (res.result?.exceptionDetails) throw new Error(`JS: ${res.result.exceptionDetails.exception?.description || expression}`);
  return res.result?.result?.value;
}
const until = async (expr, ms = 15000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if (await js(`Boolean(${expr})`)) return;
    await sleep(200);
  }
  throw new Error(`timeout: ${expr}`);
};
const closeToasts = async () => {
  await js(`document.querySelectorAll(".toast__close").forEach((b) => b.click()); 1`);
  await sleep(400);
};
const go = (path) => js(`history.pushState({}, "", ${JSON.stringify(path)}); dispatchEvent(new PopStateEvent("popstate")); 1`);
const clickText = (sel, text) => js(`(() => { const el = [...document.querySelectorAll(${JSON.stringify(sel)})].find((e) => e.textContent.includes(${JSON.stringify(text)})); if (!el) throw new Error("no ${sel} ${text}"); el.click(); return 1; })()`);
/** element box in screenshot px (WebView sits below the status bar) */
const box = (sel) => js(`(() => { const r = document.querySelector(${JSON.stringify(sel)})?.getBoundingClientRect(); return r && [r.left, r.top, r.width, r.height]; })()`).then((r) => r && r.map((v, i) => Math.round(v * dpr + (i === 1 ? top : 0))));

const webOnly = process.argv.includes("--web-only");
const shotsFile = join(MOTION, "project/android-shots.json");
const shots = webOnly && existsSync(shotsFile) ? JSON.parse(readFileSync(shotsFile, "utf8")).shots : {};
let top = 0;
let dpr = 1;
if (!webOnly) {
/* ------------------------------------------------------------ 1. the film APK (demo backend) */
log("android", "build aplikasi asli + backend demo (APK film)");
await build({ configFile: join(MOTION, "capture/vite.android-film.config.mjs"), logLevel: "warn" });
const assets = join(APP, "android/app/src/main/assets/public");
rmSync(assets, { recursive: true, force: true });
cpSync(join(CACHE, "app-android-film"), assets, { recursive: true });
const gradle = spawnSync(join(APP, "android", process.platform === "win32" ? "gradlew.bat" : "gradlew"), ["assembleDebug", "--console=plain", "-q"], { cwd: join(APP, "android"), env: { ...process.env, JAVA_HOME: JBR }, shell: process.platform === "win32", encoding: "utf8" });
if (gradle.status !== 0) throw new Error(`gradle gagal:\n${gradle.stdout}\n${gradle.stderr}`);
const apk = join(CACHE, "si-maung-android-film.apk");
cpSync(join(APP, "android/app/build/outputs/apk/debug/app-debug.apk"), apk);
// the real web build goes back into the Android project straight away
const restore = spawnSync("npx", ["cap", "copy", "android"], { cwd: APP, shell: process.platform === "win32", encoding: "utf8" });
if (restore.status !== 0) log("android", "PERINGATAN: `npx cap copy android` gagal — jalankan `npm run android:build` sebelum membuat APK rilis");

/* ------------------------------------------------------------ 2. emulator setup */
mkdirSync(OUT, { recursive: true });
adb(["wait-for-device"]);
sh(`pm uninstall ${PKG}`, { ok: true });
adb(["install", "-r", apk]);
sh(`wm size ${W}x${H}`);
sh("wm density 450");
sh("settings put global sysui_demo_allowed 1");
const demo = (cmd, extra = "") => sh(`am broadcast -a com.android.systemui.demo -e command ${cmd} ${extra}`, { ok: true });
demo("enter");
demo("clock", "-e hhmm 0941");
demo("battery", "-e level 100 -e plugged false");
demo("network", "-e wifi show -e level 4 -e fully true");
demo("network", "-e mobile show -e datatype none -e level 4 -e fully true");
demo("notifications", "-e visible false");
sh(`pm grant ${PKG} android.permission.RECORD_AUDIO`);
sh(`pm grant ${PKG} android.permission.POST_NOTIFICATIONS`);
// Indonesian app locale (date/time inputs, Intl) — Android 13+ per-app language
sh(`cmd locale set-app-locales ${PKG} --locales id-ID`, { ok: true });
await sleep(800);

try {
  sh(`am start -W -n ${PKG}/.MainActivity`);
  await connect();
  await until(`!document.getElementById("boot-static") && !document.querySelector(".boot") && document.querySelector(".hero__balance")`, 40000);
  dpr = await js("devicePixelRatio");
  // The WebView sits between the system bars (SystemBars insetsHandling "native"): its top edge is
  // the status bar's height, which Android reports as an insets source.
  const bars = /type=statusBars frame=\[0,0\]\[\d+,(\d+)\]/.exec(sh("dumpsys window"));
  top = bars ? Number(bars[1]) : 0;
  log("android", `dpr ${dpr}, WebView ${Math.round((await js("innerWidth")) * dpr)}×${Math.round((await js("innerHeight")) * dpr)}, atas ${top}`);
  await sleep(1500);

  // ---------- dashboard
  screencap("and-dash");
  shots["and-dash"] = { balance: await box(".hero__balance"), eye: await box(".hero__privacy"), record: await box(".hero__actions .btn--amber"), month: await box(".hero__month") };
  await js(`document.querySelector(".hero__privacy").click(); 1`);
  await sleep(500);
  screencap("and-dash-hidden");
  await js(`document.querySelector(".hero__privacy").click(); 1`);
  await sleep(300);

  // ---------- voice: idle → listening → review → saved (+ budget notice)
  await clickText(".hero__actions button", "Catat dengan suara");
  await until(`document.querySelector(".capture__mic")`);
  await sleep(900);
  screencap("and-voice-idle");
  shots["and-voice-idle"] = { mic: await box(".capture__mic"), sheet: await box(".dialog"), frequent: await box(".capture__frequent") };
  await js(`document.querySelector(".capture__mic").click(); 1`);
  await sleep(500);
  await js(`window.__say("beli bensin", false); 1`);
  await sleep(250);
  await js(`window.__say("beli bensin lima puluh", false); 1`);
  await sleep(250);
  await js(`window.__say("beli bensin lima puluh ribu", false); 1`);
  await sleep(600);
  screencap("and-voice-listening");
  shots["and-voice-listening"] = { mic: await box(".capture__mic"), transcript: await box(".capture__transcript"), sheet: await box(".dialog") };
  await js(`window.__say("beli bensin lima puluh ribu", true); window.__endSpeech(); 1`);
  await until(`document.querySelector(".capture__review")`);
  await sleep(900);
  await js(`document.querySelector(".dialog__body")?.scrollTo?.(0, 0); 1`);
  await sleep(300);
  screencap("and-voice-review");
  shots["and-voice-review"] = { amount: await box("#tx-amount"), category: await box("#tx-category"), sheet: await box(".dialog"), save: await js(`(() => { const b = [...document.querySelectorAll(".dialog button[type=submit]")].find((x) => x.textContent.includes("Simpan")); const r = b.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()`).then((r) => r.map((v, i) => Math.round(v * dpr + (i === 1 ? top : 0)))) };
  await clickText(".dialog button[type=submit]", "Simpan");
  await until(`document.querySelector(".capture__saved")`);
  await sleep(1200);
  screencap("and-voice-saved");
  shots["and-voice-saved"] = { toast: await box(".toast"), saved: await box(".capture__saved") };
  log("android", `notice: ${await js(`[...document.querySelectorAll(".toast__message")].map((t) => t.textContent).join(" | ")`)}`);
  await closeToasts();
  screencap("and-voice-saved-clean");
  await js(`(document.activeElement || document).dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); 1`);
  await sleep(600);

  // ---------- budget (Analitik → Anggaran)
  await closeToasts();
  await go("/analytics#anggaran");
  await until(`document.querySelector("#anggaran .budget-bar")`);
  await sleep(1500);
  await js(`document.querySelector("#anggaran").scrollIntoView({ block: "start" }); window.scrollBy(0, -${Math.round(130 / 1)}); 1`);
  await sleep(700);
  screencap("and-budget");
  shots["and-budget"] = { panel: await box("#anggaran"), total: await box("#anggaran .budget-bar--lg"), cats: await box("#anggaran .budget-cats") };

  // ---------- reminder settings
  await go("/settings");
  await until(`document.getElementById("set-reminder") && document.querySelector("#set-reminder")?.parentElement.querySelector("[role=switch][aria-checked=true]")`, 15000);
  await sleep(600);
  await js(`document.getElementById("set-reminder").scrollIntoView({ block: "start" }); window.scrollBy(0, -130); 1`);
  await sleep(700);
  screencap("and-settings-reminder");
  shots["and-settings-reminder"] = { panel: await box("#set-reminder") };
  // reminders off again: the demo date makes the planned times lie in the real past, so Android
  // would show them all at once — only the one notification below may appear in the shade
  await js(`document.querySelector("#set-reminder").parentElement.querySelector("[role=switch]").click(); 1`);
  await sleep(800);
  await js(`Capacitor.Plugins.LocalNotifications.removeAllDeliveredNotifications().then(() => 1)`);

  // ---------- CSV export (Saldo & data) — the real file goes to Download/SI-MAUNG
  await js(`document.getElementById("saldo").scrollIntoView({ block: "start" }); window.scrollBy(0, -130); 1`);
  await sleep(600);
  await clickText("#saldo button", "CSV");
  await sleep(1300);
  screencap("and-csv");
  shots["and-csv"] = { toast: await box(".toast"), panel: await box("#saldo") };
  log("android", `csv: ${await js(`[...document.querySelectorAll(".toast__message")].map((t) => t.textContent).join(" | ")`)}`);

  // ---------- the real reminder notification (same text as the scheduled ones)
  await js(`Capacitor.Plugins.LocalNotifications.schedule({ notifications: [{ id: 150, title: "Sudah catat hari ini?", body: "Ketuk untuk mencatat lewat suara. Cukup satu kalimat, misalnya “makan siang 25 ribu”.", channelId: "simaung-reminders", schedule: { at: new Date(Date.now() + 2500), allowWhileIdle: true }, isExactNotification: false, autoCancel: true, extra: { action: "capture" } }] }).then(() => 1)`);
  sh("input keyevent 3");
  await sleep(7000);
  sh("cmd statusbar expand-notifications");
  await sleep(1500);
  screencap("and-notif-shade");
  sh("cmd statusbar collapse");
} finally {
  ws?.close();
  demo("exit");
  sh("wm size reset", { ok: true });
  sh("wm density reset", { ok: true });
}
writeFileSync(shotsFile, `${JSON.stringify({ size: [W, H], top, dpr, shots }, null, 2)}\n`);
}

/* ------------------------------------------------------------ 3. the website popup (real production build, Android phone) */
log("android", "popup situs (build produksi, UA Android)");
// the app's own build (its plugins write relative to the app folder)
const web = spawnSync("npx", ["vite", "build", "--logLevel", "warn"], { cwd: APP, shell: process.platform === "win32", encoding: "utf8" });
if (web.status !== 0) throw new Error(`build situs gagal:\n${web.stdout}${web.stderr}`);
const server = await preview({ root: APP, preview: { port: 0, host: "127.0.0.1" }, logLevel: "warn" });
const url = server.resolvedUrls.local[0];
const browser = await puppeteer.launch({ executablePath: chromePath(), headless: "new", args: ["--no-sandbox", "--hide-scrollbars", "--force-color-profile=srgb"] });
try {
  const page = await browser.newPage();
  await page.setUserAgent("Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36");
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await page.evaluateOnNewDocument(() => {
    try {
      localStorage.setItem("simaung:prefs", JSON.stringify({ scene3d: "off" }));
      localStorage.setItem("simaung:theme", "light");
    } catch {
      /* ignore */
    }
  });
  await page.goto(url, { waitUntil: "load" });
  await page.waitForSelector(".apk-promo", { timeout: 20000 });
  await sleep(1200);
  await page.screenshot({ path: join(OUT, "web-popup.png") });
  const r = await page.$eval(".apk-promo", (e) => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; });
  shots["web-popup"] = { card: r.map((v) => Math.round(v * 3)), cta: await page.$eval(".apk-promo__cta", (e) => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.width, b.height].map((v) => Math.round(v * 3)); }) };
  log("android", "web-popup.png");
} finally {
  await browser.close();
  server.httpServer.close();
}
const saved = existsSync(shotsFile) ? JSON.parse(readFileSync(shotsFile, "utf8")) : { size: [W, H], top, dpr };
writeFileSync(shotsFile, `${JSON.stringify({ ...saved, shots: { ...saved.shots, ...shots } }, null, 2)}\n`);
if (!existsSync(join(OUT, "and-dash.png"))) throw new Error("tangkapan tidak lengkap");
log("android", "selesai");
