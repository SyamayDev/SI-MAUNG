// The Android app (Capacitor) injects window.Capacitor before any page script runs,
// so this is known synchronously and the web build never loads native code.
export const isNativeApp = typeof window !== "undefined" && Boolean(window.Capacitor?.isNativePlatform?.());

/** Public web address (https://si-maung.vercel.app/) — set only in the Android build. */
export const publicWebUrl = import.meta.env.VITE_PUBLIC_WEB_URL || "";

/** Where the web serves the APK and its version info (see scripts/android-build.mjs). */
export const apkUrl = `${import.meta.env.BASE_URL}download/si-maung.apk`;
export const androidInfoUrl = `${publicWebUrl || import.meta.env.BASE_URL}download/android.json`;
