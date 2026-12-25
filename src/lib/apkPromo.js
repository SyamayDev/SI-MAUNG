/**
 * When the website shows the "SI-MAUNG kini ada di Android" popup: never inside the app,
 * never on iPhone/iPad (an APK is useless there), and at most once every few days.
 */
import { isNativeApp } from "./native";

const KEY = "simaung.apkPromo"; // timestamp until which the popup stays hidden
const DAY = 86_400_000;

export const isAndroidBrowser = () => typeof navigator !== "undefined" && /Android/i.test(navigator.userAgent);
const isAppleMobile = () =>
  typeof navigator !== "undefined" && (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));

export function promoDue(now = Date.now()) {
  if (isNativeApp || isAppleMobile()) return false;
  try {
    return now >= Number(localStorage.getItem(KEY) || 0);
  } catch {
    return false; // no storage → it would show on every visit; better not at all
  }
}

/** Shown → quiet for 3 days; downloaded → quiet for 30. */
export function snoozePromo(days) {
  try {
    localStorage.setItem(KEY, String(Date.now() + days * DAY));
  } catch {
    /* ignore */
  }
}
