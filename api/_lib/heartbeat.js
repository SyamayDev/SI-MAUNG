// Detak Supabase: satu kueri ringan ke Postgres lewat REST agar proyek free tier tidak dijeda
// karena dianggap tidak aktif (Supabase menjeda setelah ~7 hari tanpa aktivitas database).
// Tabel profiles dilindungi RLS, jadi kunci publishable hanya mendapat [] — tapi kuerinya tetap
// benar-benar dijalankan di database, dan itulah yang dihitung sebagai aktivitas.

const RETRY_DELAY_MS = 2000;

export async function pingSupabase({ url, key, fetchImpl = fetch, timeoutMs = 10000, attempts = 2, delayMs = RETRY_DELAY_MS }) {
  if (!url || !key) return { ok: false, error: 'VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY belum diatur' };
  const endpoint = `${url.replace(/\/+$/, '')}/rest/v1/profiles?select=id&limit=1`;
  let last = null;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    const started = Date.now();
    try {
      const res = await fetchImpl(endpoint, {
        headers: { apikey: key, Accept: 'application/json' },
        signal: AbortSignal.timeout(timeoutMs),
      });
      await res.text(); // habiskan body agar koneksi ditutup rapi
      last = { ok: res.ok, status: res.status, ms: Date.now() - started, attempt };
      if (res.ok) return last;
      if (res.status < 500 && res.status !== 429) return last; // 4xx = salah konfigurasi, ulangi tidak menolong
    } catch (error) {
      last = { ok: false, error: error?.name === 'TimeoutError' ? `timeout ${timeoutMs} ms` : (error?.message ?? String(error)), ms: Date.now() - started, attempt };
    }
    if (attempt < attempts) await new Promise((r) => setTimeout(r, delayMs));
  }
  return last;
}

// Vercel Cron mengirim "Authorization: Bearer <CRON_SECRET>" otomatis bila CRON_SECRET diatur.
export function isAuthorized(request, secret) {
  return Boolean(secret) && request.headers.get('authorization') === `Bearer ${secret}`;
}
