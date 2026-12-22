/**
 * Synthetic demonstration data for the SI-MAUNG reel. NOT a real person's
 * finances: a fictional user ("Rani") with a deterministic year of records,
 * generated from a fixed seed so every capture and every chart in the film
 * shows the same numbers.
 *
 * "Today" in the film is Wednesday 28 October 2026, 10:00 WIB.
 * The voice demo ("Gajian tiga juta setengah") records the October salary on
 * that day — scenario "pre-voice" leaves it out so the capture can save it.
 */

export const DEMO_NOW_ISO = "2026-10-28T10:00:00+07:00";
export const DEMO_USER = { id: "00000000-0000-4000-8000-000000000001", email: "rani@contoh.id", full_name: "Rani Pratiwi" };
export const VOICE_DEMO = { phrase: "Gajian tiga juta setengah", amount: 3_500_000, type: "income", category: "salary", description: "Gajian" };

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pad = (n) => String(n).padStart(2, "0");
const iso = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
const round = (n, step = 1000) => Math.round(n / step) * step;

// October 2026 — hand-written so the demo phrases and the assistant answer are exact.
const OCTOBER = [
  ["income", 1_250_000, "salary", "Proyek desain freelance", 12, "text"],
  ["expense", 900_000, "bills", "Bayar kos", 1, "manual"],
  ["expense", 150_000, "bills", "Token listrik", 2, "voice"],
  ["expense", 75_000, "bills", "Paket data", 3, "text"],
  ["expense", 50_000, "transportation", "Isi bensin", 4, "voice"],
  ["expense", 25_000, "food", "Nasi goreng", 5, "voice"],
  ["expense", 22_000, "food", "Kopi susu", 6, "voice"],
  ["expense", 30_000, "food", "Makan siang", 8, "text"],
  ["expense", 45_000, "education", "Buku", 9, "voice"],
  ["expense", 20_000, "food", "Bakso", 10, "voice"],
  ["expense", 120_000, "shopping", "Kaos", 11, "manual"],
  ["expense", 15_000, "food", "Sarapan", 13, "voice"],
  ["expense", 50_000, "transportation", "Isi bensin", 14, "voice"],
  ["expense", 32_000, "health", "Obat flu", 15, "text"],
  ["expense", 45_000, "food", "Martabak", 17, "voice"],
  ["expense", 48_000, "shopping", "Sabun & sampo", 18, "text"],
  ["expense", 50_000, "entertainment", "Nonton bioskop", 19, "voice"],
  ["expense", 5_000, "transportation", "Parkir", 20, "voice"],
  ["expense", 18_000, "food", "Kopi", 21, "voice"],
  ["expense", 23_000, "transportation", "Ojek online", 22, "text"],
  ["expense", 100_000, "gift", "Kado ulang tahun teman", 23, "manual"],
  ["expense", 35_000, "food", "Makan malam", 24, "voice"],
  ["expense", 12_000, "food", "Es teh & gorengan", 26, "voice"],
  ["expense", 28_000, "food", "Nasi padang", 27, "voice"],
];

// A believable rhythm for the previous 11 months (Nov 2025 – Sep 2026).
function earlierMonths(rand) {
  const rows = [];
  const foods = ["Makan siang", "Kopi", "Bakso", "Nasi goreng", "Sarapan", "Mie ayam", "Martabak", "Soto", "Es teh & gorengan", "Makan malam"];
  const trips = ["Isi bensin", "Ojek online", "Parkir", "Tiket KRL"];
  const shops = ["Kaos", "Sepatu", "Sabun & sampo", "Celana", "Charger"];
  const fun = ["Nonton bioskop", "Langganan musik", "Karaoke"];
  for (let k = 11; k >= 1; k--) {
    const date = new Date(2026, 9 - k, 1);
    const y = date.getFullYear();
    const m = date.getMonth() + 1;
    const days = new Date(y, m, 0).getDate();
    const day = (d) => iso(y, m, Math.min(days, d));
    rows.push(["income", 3_500_000, "salary", "Gaji", day(28), "manual"]);
    if ([2, 5, 8].includes(m)) rows.push(["income", [0, 0, 1_000_000, 0, 0, 750_000, 0, 0, 1_500_000][m], "salary", "Proyek desain freelance", day(14), "text"]);
    if (m === 3) rows.push(["income", 400_000, "family", "THR dari keluarga", day(30), "manual"]);
    rows.push(["expense", 900_000, "bills", "Bayar kos", day(1), "manual"]);
    rows.push(["expense", round(120_000 + rand() * 60_000, 5000), "bills", "Token listrik", day(2), "voice"]);
    rows.push(["expense", 75_000, "bills", "Paket data", day(3), "text"]);
    const nFood = 6 + Math.floor(rand() * 4);
    for (let i = 0; i < nFood; i++) rows.push(["expense", round(12_000 + rand() * 33_000), "food", foods[Math.floor(rand() * foods.length)], day(3 + Math.floor((i + 0.5) * (24 / nFood))), "voice"]);
    for (let i = 0; i < 3; i++) {
      const what = trips[Math.floor(rand() * trips.length)];
      const amount = what === "Parkir" ? 5_000 : what === "Isi bensin" ? 50_000 : round(15_000 + rand() * 15_000);
      rows.push(["expense", amount, "transportation", what, day(5 + i * 8), "voice"]);
    }
    rows.push(["expense", round(80_000 + rand() * 220_000, 5000), "shopping", shops[Math.floor(rand() * shops.length)], day(11), "text"]);
    if (rand() < 0.6) rows.push(["expense", round(45_000 + rand() * 80_000, 5000), "entertainment", fun[Math.floor(rand() * fun.length)], day(19), "voice"]);
    if (rand() < 0.35) rows.push(["expense", round(25_000 + rand() * 60_000, 1000), "health", "Obat & vitamin", day(16), "text"]);
    if (rand() < 0.3) rows.push(["expense", round(30_000 + rand() * 70_000, 5000), "education", "Buku", day(9), "voice"]);
    if (m === 12 || m === 6) rows.push(["expense", 300_000, "family", "Kirim ke ibu", day(20), "manual"]);
  }
  return rows;
}

let cache = null;

/** All demo transactions, newest first (rows shaped like the `transactions` table). */
export function demoTransactions({ includeVoiceDemo = true } = {}) {
  if (!cache) {
    const rand = mulberry32(20261028);
    const rows = [
      ...earlierMonths(rand),
      ...OCTOBER.map(([type, amount, category, description, d, source]) => [type, amount, category, description, iso(2026, 10, d), source]),
    ];
    cache = rows.map(([type, amount, category, description, date, source], i) => ({
      id: `00000000-0000-4000-9000-${String(i + 1).padStart(12, "0")}`,
      user_id: DEMO_USER.id,
      type,
      amount,
      category,
      description,
      transaction_date: date,
      notes: null,
      source,
      created_at: `${date}T${pad(8 + (i % 12))}:${pad((i * 7) % 60)}:00+07:00`,
      updated_at: `${date}T${pad(8 + (i % 12))}:${pad((i * 7) % 60)}:00+07:00`,
    }));
  }
  const voice = {
    id: "00000000-0000-4000-9000-999999999999",
    user_id: DEMO_USER.id,
    type: VOICE_DEMO.type,
    amount: VOICE_DEMO.amount,
    category: VOICE_DEMO.category,
    description: VOICE_DEMO.description,
    transaction_date: "2026-10-28",
    notes: null,
    source: "voice",
    created_at: "2026-10-28T09:58:00+07:00",
    updated_at: "2026-10-28T09:58:00+07:00",
  };
  const all = includeVoiceDemo ? [...cache, voice] : [...cache];
  return all.sort((a, b) => b.transaction_date.localeCompare(a.transaction_date) || b.created_at.localeCompare(a.created_at));
}

export const DEMO_GOALS = [
  { id: "00000000-0000-4000-a000-000000000001", user_id: DEMO_USER.id, name: "Laptop baru", target_amount: 8_000_000, current_amount: 3_200_000, deadline: "2027-06-30", created_at: "2026-05-02T09:00:00+07:00", updated_at: "2026-10-20T09:00:00+07:00" },
  { id: "00000000-0000-4000-a000-000000000002", user_id: DEMO_USER.id, name: "Liburan ke Bali", target_amount: 4_000_000, current_amount: 2_800_000, deadline: "2027-03-31", created_at: "2026-04-10T09:00:00+07:00", updated_at: "2026-10-15T09:00:00+07:00" },
  { id: "00000000-0000-4000-a000-000000000003", user_id: DEMO_USER.id, name: "Dana darurat", target_amount: 10_000_000, current_amount: 4_500_000, deadline: null, created_at: "2026-01-05T09:00:00+07:00", updated_at: "2026-10-01T09:00:00+07:00" },
];

export const DEMO_PROFILE = { id: DEMO_USER.id, full_name: DEMO_USER.full_name, onboarding_completed: true, created_at: "2025-11-01T09:00:00+07:00", updated_at: "2026-10-01T09:00:00+07:00" };
