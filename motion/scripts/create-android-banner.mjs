/**
 * Instagram images for the Android launch: the real app screen (captured by `npm run capture`),
 * the real logo and mascot art, and a real QR code for https://si-maung.vercel.app/ that is
 * decoded back from each finished PNG — the script fails if it does not read.
 *   renders/social/SI-MAUNG-Android-IG.png         1080×1350 (feed, 4:5)
 *   renders/social/SI-MAUNG-Android-IG-9x16.png    1080×1920 (9:16)
 */
import { baseCss, grain, image, phone, phoneIcon, qrCard, qrDataUrl, renderSocial } from "./lib/social.mjs";

const qr = await qrDataUrl(7); // 45 × 7 = 315 px

/* ---------- 4:5 feed post ---------- */
{
  const W = 1080;
  const H = 1350;
  const html = `<!doctype html><html lang="id"><head><meta charset="utf-8"><style>${baseCss(W, H)}
.brand { position: absolute; left: 72px; top: 104px; display: flex; align-items: center; gap: 14px; }
.brand img { width: 74px; height: auto; }
.brand b { font-family: "Fraunces"; font-weight: 800; font-size: 34px; letter-spacing: .01em; }
.brand b span { color: var(--amber-ink); }

.col { position: absolute; left: 72px; top: 244px; width: 470px; display: flex; flex-direction: column; align-items: flex-start; }
.kicker { display: inline-flex; align-items: center; gap: 10px;
  font-weight: 700; font-size: 22px; color: var(--navy); padding: 9px 18px 9px 14px; border: 2px solid var(--navy); border-radius: 999px; }
.kicker svg { width: 22px; height: 22px; }

h1 { margin: 30px 0 0 -4px; white-space: nowrap; font-family: "Fraunces"; font-weight: 800;
  font-size: 86px; line-height: 1; letter-spacing: -.02em; }
h1 em { font-style: italic; font-weight: 700; color: var(--amber-ink); }

.lead { margin-top: 30px; width: 460px; font-size: 26px; line-height: 1.42; color: var(--muted); font-weight: 500; }
.lead strong { color: var(--navy); font-weight: 700; }

.url { margin-top: 28px; font-weight: 800; font-size: 32px; letter-spacing: -.01em; }
.url span { display: block; font-weight: 600; font-size: 20px; color: var(--muted); margin-top: 4px; letter-spacing: 0; }

.foot { position: absolute; right: 52px; bottom: 56px; font-size: 19px; color: var(--muted); font-weight: 600; }
</style></head><body>
${grain(W, H)}
<div class="brand"><img src="${image("logo-simang.webp")}" alt=""><b>SI <span>MAUNG</span></b></div>

<div class="col">
<div class="kicker">${phoneIcon}Baru · Aplikasi Android</div>
<h1>SI-MAUNG<br>kini hadir<br>di <em>Android.</em></h1>
<p class="lead">Catat pemasukan dan pengeluaran <strong>cukup lewat suara</strong>, pantau saldo, dan atur tujuan tabungan.</p>
${qrCard(qr, "margin-top: 44px")}
<p class="url">si-maung.vercel.app<span>Gratis · Android 7.0 ke atas</span></p>
</div>

${phone("right: 52px; top: 225px; width: 452px")}
<p class="foot">Tampilan memakai data contoh</p>
</body></html>`;
  await renderSocial({ name: "SI-MAUNG-Android-IG", W, H, html });
}

/* ---------- 9:16 post: cream stage on top, navy floor the mascot stands on ---------- */
{
  const W = 1080;
  const H = 1920;
  const FLOOR = 1290; // top edge of the navy band
  const html = `<!doctype html><html lang="id"><head><meta charset="utf-8"><style>${baseCss(W, H)}
.floor { position: absolute; left: 0; right: 0; top: ${FLOOR}px; bottom: 0; background: var(--navy-2); }

.brand { position: absolute; left: 72px; top: 132px; display: flex; align-items: center; gap: 14px; }
.brand img { width: 78px; height: auto; }
.brand b { font-family: "Fraunces"; font-weight: 800; font-size: 36px; letter-spacing: .01em; }
.brand b span { color: var(--amber-ink); }
.kicker { position: absolute; right: 52px; top: 146px; display: inline-flex; align-items: center; gap: 10px;
  font-weight: 800; font-size: 23px; color: var(--navy); background: var(--amber); padding: 11px 22px 11px 16px; border-radius: 999px; }
.kicker svg { width: 23px; height: 23px; }

h1 { position: absolute; left: 66px; top: 262px; white-space: nowrap; font-family: "Fraunces"; font-weight: 800;
  font-size: 132px; line-height: .98; letter-spacing: -.025em; }
h1 em { font-style: italic; font-weight: 700; color: var(--amber-ink); position: relative; }
/* hand-drawn underline under "Android." */
h1 svg { position: absolute; left: 4px; right: 18px; bottom: -26px; width: calc(100% - 22px); height: 34px; overflow: visible; }

.lead { position: absolute; left: 72px; top: 724px; width: 450px; font-size: 31px; line-height: 1.38; color: var(--muted); font-weight: 500; }
.lead strong { color: var(--navy); font-weight: 800; }

.mascot { position: absolute; left: 70px; top: ${FLOOR - 416 + 14}px; width: 356px; height: auto; z-index: 2;
  filter: drop-shadow(0 14px 0 rgba(14,21,51,.18)); }

.qr-wrap { position: absolute; left: 72px; top: ${FLOOR + 66}px; }
.qr { box-shadow: none; }
.url { position: absolute; left: 72px; top: ${FLOOR + 66 + 339 + 30}px; color: var(--cream); font-weight: 800; font-size: 38px; letter-spacing: -.01em; }
.url span { display: block; font-weight: 600; font-size: 22px; color: #c9cbe0; margin-top: 6px; letter-spacing: 0; }

.phone.on-floor { box-shadow: 0 0 0 3px rgba(255,255,255,.16), 0 50px 90px -40px rgba(0,0,0,.6); }
.foot { position: absolute; right: 52px; bottom: 74px; font-size: 20px; color: #a9acc8; font-weight: 600; }
</style></head><body>
<div class="floor"></div>
${grain(W, H)}
<div class="brand"><img src="${image("logo-simang.webp")}" alt=""><b>SI <span>MAUNG</span></b></div>
<div class="kicker">${phoneIcon}Baru di Android</div>

<h1>SI-MAUNG<br>kini hadir<br>di <em>Android.<svg viewBox="0 0 400 34" preserveAspectRatio="none" aria-hidden="true"><path d="M4 22 C 90 6, 210 4, 396 14 M 40 30 C 150 20, 260 20, 360 24" fill="none" stroke="#f2a81d" stroke-width="7" stroke-linecap="round"/></svg></em></h1>

<p class="lead">Catat uang masuk &amp; keluar <strong>cukup lewat suara</strong>, langsung dari HP-mu.</p>

<img class="mascot" src="${image("onboarding-welcome.webp")}" alt="">

${phone("right: 52px; top: 716px; width: 478px", "on-floor")}

<div class="qr-wrap">${qrCard(qr)}</div>
<p class="url">si-maung.vercel.app<span>Gratis · Android 7.0 ke atas</span></p>
<p class="foot">Tampilan memakai data contoh</p>
</body></html>`;
  await renderSocial({ name: "SI-MAUNG-Android-IG-9x16", W, H, html });
}
