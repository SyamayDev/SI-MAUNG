/**
 * Daily reminder plan for the Android app (pure — scheduled by nativeReminders.js).
 * One notification per day for the next 7 days at the chosen time, skipping today
 * when the user already recorded something today or the time has passed. The plan
 * is rebuilt whenever the app opens or a transaction is saved, so the reminder never
 * nags on a day that is already recorded, and stops after a week of not opening the app.
 */
import { toLocalISODate } from "./finance/dates.js";

export const REMINDER_IDS = [101, 102, 103, 104, 105, 106, 107];
export const DEFAULT_REMINDER_TIME = "20:00";

/** "20:30" → [20, 30]; anything else → the default time. */
export function parseTime(value) {
  const m = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(String(value || "").trim());
  return m ? [Number(m[1]), Number(m[2])] : parseTime(DEFAULT_REMINDER_TIME);
}

/** "20:30" → "20.30" (Indonesian time notation). */
export const formatTime = (value) => parseTime(value).map((n) => String(n).padStart(2, "0")).join(".");

/** Did the user record anything on `day` ("YYYY-MM-DD", local)? Uses when it was saved, else its date. */
export function recordedOn(transactions, day) {
  return transactions.some((t) => (t.created_at ? toLocalISODate(new Date(t.created_at)) : String(t.transaction_date)) === day);
}

/** @returns {Date[]} the next `days` reminder times */
export function planReminders({ now = new Date(), time = DEFAULT_REMINDER_TIME, recordedToday = false, days = REMINDER_IDS.length } = {}) {
  const [h, m] = parseTime(time);
  const out = [];
  for (let i = 0; out.length < days; i++) {
    const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, h, m, 0, 0);
    if (i === 0 && (recordedToday || at <= now)) continue;
    out.push(at);
  }
  return out;
}
