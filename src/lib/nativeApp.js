// Android app start-up (loaded only when isNativeApp, see main.jsx).
import { registerPlugin, SystemBars, SystemBarsStyle } from "@capacitor/core";
import { App } from "@capacitor/app";
import { requestMicPermission } from "./nativeSpeech";
import { onReminderTap, syncReminders } from "./nativeReminders";
import { recordedOn } from "./reminderPlan";
import { financeStore } from "./financeStore";
import { getPreferences, subscribePreferences } from "./preferences";
import { requestCapture } from "./captureRequest";
import { toLocalISODate } from "./finance/dates";

const SystemColors = registerPlugin("SystemColors");

// Pages where "back" leaves the app instead of walking browser history.
const ROOTS = new Set(["/", "/login", "/dashboard"]);

// The bars follow the page theme: index.html / lib/theme.js keep <meta name="theme-color">
// on the page background (cream in light mode, navy in dark mode).
function syncBars() {
  const dark = document.documentElement.dataset.theme === "dark";
  const color = document.querySelector('meta[name="theme-color"]')?.content || (dark ? "#0d1436" : "#f9efdd");
  // Order matters: Capacitor's setStyle resets the window background, so the colour goes second.
  SystemBars.setStyle({ style: dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light })
    .catch(() => {})
    .then(() => SystemColors.setBackground({ color }))
    .catch(() => {});
}
syncBars();
new MutationObserver(syncBars).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

// First launch: ask for the microphone right away, so "Catat dengan suara" just works later.
// Asked once; if it is refused, the voice sheet offers "Izinkan mikrofon".
const MIC_ASKED = "simaung.micAsked";
try {
  if (!localStorage.getItem(MIC_ASKED)) {
    localStorage.setItem(MIC_ASKED, "1");
    setTimeout(() => requestMicPermission().catch(() => {}), 1200);
  }
} catch {
  /* storage unavailable: the voice sheet still asks on first use */
}

App.addListener("backButton", ({ canGoBack }) => {
  // An open sheet/dialog closes first, exactly like Escape on a keyboard.
  const dialog = document.querySelector('.dialog[role="dialog"]');
  if (dialog) {
    (document.activeElement || document).dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    return;
  }
  if (canGoBack && !ROOTS.has(window.location.pathname)) window.history.back();
  else App.minimizeApp(); // keep the session and the page as they are, like the home button
});

// Daily reminders: rebuilt when the app opens or returns to the foreground (the date may have
// changed), when a transaction is saved (today is then recorded) and when the setting changes.
// One sync at a time; signed out means no reminders.
let syncing = Promise.resolve();
let lastPlan = "";
function resyncReminders() {
  const { reminder, reminderTime } = getPreferences();
  const { userId, transactions, txStatus } = financeStore.getState();
  const on = reminder && Boolean(userId);
  if (on && txStatus !== "ready") return; // decide about today only once the records are in
  const today = toLocalISODate(new Date());
  const plan = [on, reminderTime, today, on && recordedOn(transactions, today)].join("|");
  if (plan === lastPlan) return;
  lastPlan = plan;
  syncing = syncing.then(() => syncReminders({ on, time: reminderTime, transactions })).catch(() => {});
}
financeStore.subscribe(resyncReminders);
subscribePreferences(resyncReminders);
App.addListener("resume", resyncReminders);
resyncReminders();
// A tapped reminder opens "Catat dengan suara".
onReminderTap(requestCapture).catch(() => {});
