/**
 * Daily "sudah catat hari ini?" reminders in the Android app, on
 * @capacitor/local-notifications. The plan itself (which days, what time) is
 * the pure reminderPlan.js; this file only talks to the plugin. Alarms are
 * inexact on purpose (isExactNotification: false): Android may deliver a reminder
 * somewhat late (it batches inexact alarms, up to about an hour), and it never has
 * to show its "Alarms & reminders" screen. Verified on Android 14: reminders fire
 * with the app closed, and tapping one opens "Catat dengan suara" (cold start too).
 */
import { DEFAULT_REMINDER_TIME, planReminders, recordedOn, REMINDER_IDS } from "./reminderPlan";
import { toLocalISODate } from "./finance/dates";

const TEST_ID = 199;
const CHANNEL = "simaung-reminders";

// Wrapped: a Capacitor plugin must never be the value a promise resolves to (see nativeSpeech.js).
const plugin = () => import("@capacitor/local-notifications").then(({ LocalNotifications }) => ({ ln: LocalNotifications }));

let channelReady = null;
async function ensureChannel(ln) {
  channelReady ??= ln
    .createChannel({ id: CHANNEL, name: "Pengingat mencatat", description: "Pengingat harian untuk mencatat pemasukan dan pengeluaran", importance: 3, visibility: 1 })
    .catch(() => {});
  return channelReady;
}

/** "granted" | "denied" | "prompt" | "prompt-with-rationale" */
export async function reminderPermission() {
  const { ln } = await plugin();
  return (await ln.checkPermissions()).display;
}

export async function requestReminderPermission() {
  const { ln } = await plugin();
  return (await ln.requestPermissions()).display;
}

const note = (id, at, body) => ({
  id,
  title: "Sudah catat hari ini?",
  body,
  channelId: CHANNEL,
  schedule: { at, allowWhileIdle: true },
  isExactNotification: false,
  autoCancel: true,
  extra: { action: "capture" },
});

const BODY = "Ketuk untuk mencatat lewat suara. Cukup satu kalimat, misalnya “makan siang 25 ribu”.";

/**
 * Replaces the scheduled reminders with a fresh 7-day plan (or removes them when off).
 * @returns {Promise<{ scheduled: number, blocked?: boolean }>}
 */
export async function syncReminders({ on, time = DEFAULT_REMINDER_TIME, transactions = [], now = new Date() }) {
  const { ln } = await plugin();
  await ln.cancel({ notifications: REMINDER_IDS.map((id) => ({ id })) });
  if (!on) return { scheduled: 0 };
  if ((await ln.checkPermissions()).display !== "granted") return { scheduled: 0, blocked: true };
  await ensureChannel(ln);
  const dates = planReminders({ now, time, recordedToday: recordedOn(transactions, toLocalISODate(now)) });
  await ln.schedule({ notifications: dates.map((at, i) => note(REMINDER_IDS[i], at, BODY)) });
  return { scheduled: dates.length };
}

/** A one-off reminder a few seconds from now, so the user can see what it looks like. */
export async function sendTestReminder(seconds = 5) {
  const { ln } = await plugin();
  await ensureChannel(ln);
  await ln.schedule({ notifications: [note(TEST_ID, new Date(Date.now() + seconds * 1000), "Begini pengingatnya nanti. " + BODY)] });
}

/** Tapping a reminder opens the capture sheet (see captureRequest.js). */
export async function onReminderTap(handler) {
  const { ln } = await plugin();
  return ln.addListener("localNotificationActionPerformed", (event) => {
    if (event?.notification?.extra?.action === "capture") handler();
  });
}
