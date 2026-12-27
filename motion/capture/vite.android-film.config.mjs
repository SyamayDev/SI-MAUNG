/**
 * The REAL SI-MAUNG app for the Android-update film's screen captures, built to be
 * packaged as a throwaway debug APK (scripts/capture-android.mjs): the demo backend
 * (fakeSupabase.js) plus a boot script that fixes "today" to the demo date, switches
 * the demo budget on, and replaces the microphone with a scripted one, so the film
 * shows the real native app UI with Rani's fictional data. Never shipped.
 */
import base from "./vite.capture.config.mjs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { DEMO_NOW_ISO } from "../src/data/demoData.js";

const here = fileURLToPath(new URL(".", import.meta.url));

// Runs before the app's modules (classic inline script in <head>).
const BOOT = `
(function () {
  var NOW = ${Date.parse(DEMO_NOW_ISO)};
  var RealDate = Date, offset = NOW - RealDate.now();
  class DemoDate extends RealDate {
    constructor(...a) { if (a.length === 0) super(RealDate.now() + offset); else super(...a); }
    static now() { return RealDate.now() + offset; }
  }
  DemoDate.UTC = RealDate.UTC; DemoDate.parse = RealDate.parse;
  window.Date = DemoDate;
  try {
    localStorage.setItem("demo:budget", "on");
    localStorage.setItem("simaung.micAsked", "1");
    if (!localStorage.getItem("simaung:prefs")) localStorage.setItem("simaung:prefs", JSON.stringify({ reminder: true, reminderTime: "20:00" }));
    if (!localStorage.getItem("simaung:theme")) localStorage.setItem("simaung:theme", "light");
  } catch (e) {}
  // Scripted microphone (the film shows the listening state; the page's own recogniser code runs).
  class ScriptedRecognition {
    constructor() { window.__rec = this; }
    start() { var s = this; setTimeout(function () { s.onstart && s.onstart(); }, 40); }
    stop() { var s = this; setTimeout(function () { s.onend && s.onend(); }, 40); }
    abort() {}
  }
  window.SpeechRecognition = ScriptedRecognition;
  window.__scriptedSpeech = true; // the app would otherwise use the native recogniser
  window.webkitSpeechRecognition = ScriptedRecognition;
  window.__say = function (text, final) { var r = [{ transcript: text }]; r.isFinal = !!final; window.__rec && window.__rec.onresult && window.__rec.onresult({ results: [r] }); };
  window.__endSpeech = function () { window.__rec && window.__rec.onend && window.__rec.onend(); };
})();
`;

export default {
  ...base,
  plugins: [
    ...base.plugins,
    {
      name: "film-boot",
      transformIndexHtml: (html) => html.replace("<head>", `<head><script>${BOOT}</script>`),
    },
  ],
  build: { ...base.build, outDir: resolve(here, "../.cache/app-android-film") },
};
