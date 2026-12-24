// Android app start-up (loaded only when isNativeApp, see main.jsx).
import { registerPlugin, SystemBars, SystemBarsStyle } from "@capacitor/core";
import { App } from "@capacitor/app";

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
