// GET /api/heartbeat — Vercel Cron harian (lihat "crons" di vercel.json) yang menjaga
// database Supabase tetap aktif. Dilindungi CRON_SECRET (Vercel mengirimnya otomatis).
import { isAuthorized, pingSupabase } from './_lib/heartbeat.js';

export const maxDuration = 30;

const json = (status, body) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });

export async function GET(request) {
  if (!isAuthorized(request, process.env.CRON_SECRET)) return json(401, { ok: false, error: 'Tidak diizinkan' });
  const result = await pingSupabase({ url: process.env.VITE_SUPABASE_URL, key: process.env.VITE_SUPABASE_PUBLISHABLE_KEY });
  if (!result.ok) console.error('[heartbeat] Supabase gagal dihubungi', result);
  // 502 membuat kegagalan terlihat di log & tab Cron Jobs Vercel.
  return json(result.ok ? 200 : 502, { ...result, at: new Date().toISOString() });
}
