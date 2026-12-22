import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isAuthorized, pingSupabase } from './heartbeat.js';

const reply = (status) => ({ ok: status >= 200 && status < 300, status, text: async () => '[]' });

test('pingSupabase: kueri REST ke profiles dengan apikey', async () => {
  let seen;
  const r = await pingSupabase({
    url: 'https://x.supabase.co/',
    key: 'sb_publishable_abc',
    fetchImpl: async (url, init) => ((seen = { url, init }), reply(200)),
  });
  assert.equal(r.ok, true);
  assert.equal(seen.url, 'https://x.supabase.co/rest/v1/profiles?select=id&limit=1');
  assert.equal(seen.init.headers.apikey, 'sb_publishable_abc');
});

test('pingSupabase: ulangi sekali bila 5xx / error jaringan', async () => {
  const calls = [];
  const r = await pingSupabase({
    url: 'https://x.supabase.co',
    key: 'k',
    delayMs: 0,
    fetchImpl: async () => {
      calls.push(1);
      if (calls.length === 1) throw new Error('ECONNRESET');
      return reply(200);
    },
  });
  assert.equal(calls.length, 2);
  assert.deepEqual([r.ok, r.attempt], [true, 2]);
});

test('pingSupabase: 4xx tidak diulang dan dilaporkan gagal', async () => {
  let n = 0;
  const r = await pingSupabase({ url: 'https://x.supabase.co', key: 'k', delayMs: 0, fetchImpl: async () => (n++, reply(401)) });
  assert.equal(n, 1);
  assert.deepEqual([r.ok, r.status], [false, 401]);
});

test('pingSupabase: env kosong → gagal tanpa memanggil jaringan', async () => {
  const r = await pingSupabase({ url: '', key: '', fetchImpl: async () => assert.fail('tidak boleh dipanggil') });
  assert.equal(r.ok, false);
});

test('isAuthorized: wajib CRON_SECRET yang cocok', () => {
  const req = (h) => new Request('https://a/api/heartbeat', { headers: h });
  assert.equal(isAuthorized(req({ authorization: 'Bearer s3cret' }), 's3cret'), true);
  assert.equal(isAuthorized(req({ authorization: 'Bearer salah' }), 's3cret'), false);
  assert.equal(isAuthorized(req({}), 's3cret'), false);
  assert.equal(isAuthorized(req({ authorization: 'Bearer ' }), ''), false); // secret belum diatur → tolak
});
