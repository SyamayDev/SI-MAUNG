# Storyboard and timing map: SI-MAUNG Product Reel (v2, no narration)

**Grid:** 128 BPM, 4/4, one bar = 1.875 s, 48 bars = 90.000 s, 30 fps, 2700 frames.
**Source of truth:** `src/timeline.js`, which holds `B(bar, beat)`, `HEADLINES`, `EVENTS` and `ACTS`. Scenes live in `src/composition/reel.js`; music in `src/audio/score.js`.

**Layout:**
- Title zone: y 262–462.
- Hero zone: y 500–1500.
- Safe area for text and QR: x 56–1024, y 210–1560.
- One hero and one headline at a time.

## Motion tokens

| Token | Value |
| --- | --- |
| Quick (focus ring jump, tap) | 0.28–0.40 s, `inOutCubic` |
| Move or lift | 0.55–0.70 s, `inOutCubic` |
| Container or shape morph | 0.62–0.80 s, `inOutCubic` |
| Background circle wipe | 0.62 s |
| Headline in | Words rise from masks, 0.6 s `outQuint`, 0.05 s stagger |
| Headline out | 0.3 s `inCubic`; the next headline starts 0.28 s later, so they never overlap |
| Grow (bars, ring) | 0.5–0.8 s `outCubic` |

## Scenes

| Time (s) | Bars | Hero | Supporting | Headline (title zone) | Transition out | Music |
| --- | --- | --- | --- | --- | --- | --- |
| 0.00–3.75 | 0–1 | "Uang ke mana, *ya?*", word by word on the beat (night stage) | A coin that shrinks as three fictional expenses fly off it (Nasi padang −Rp28.000, Es teh & gorengan −Rp12.000, Makan malam −Rp35.000) | (the hero is the line itself) | The coin opens as a circular wipe into the cream world | The hook starts on frame 0 |
| 3.75–7.50 | 2–3 | MAUNG, the app's own 3D model, waving | — | "Kenalan dengan" / **SI MAUNG** / "Catat. Pantau. *Kelola.*" on the beats | MAUNG drops out, a coin lands on the app's mic button | Hook, fill and riser |
| 7.50–11.25 | 4–5 | The real app (dashboard, demo user) grows from the mic button; slow push-in | — | "Pencatat keuangan *pribadimu.*" | Lift | Verse groove |
| 11.25–15.00 | 6–7 | Summary card (Rp21.681.000; Masuk +Rp1.250.000; Keluar −Rp1.898.000) | Focus ring: balance → in → out | "Saldo & arus, *sekali lihat.*" | Card returns into the phone | Verse |
| 15.00–17.81 | 8–9 | Phone | Focus ring on "Catat dengan suara", then a tap | "Catat uang, *cukup ngomong.*" (the app's own tagline) | The pill morphs into the mic while the sheet rises | Verse; filter closes |
| 17.81–22.50 | 9–11 | Voice panel card: tap mic → "Mendengarkan…" → live transcript "gajian tiga juta" → "gajian tiga juta setengah" | Silent waveform beside the mic (picture only, no audio) | (unchanged) | Container morph into the review screen | **Breakdown** (no kick, no bass), riser |
| 22.50–27.66 | 12–14 | Review card: "Kamu bilang", Pemasukan, **Rp 3.500.000**, Gaji & Honor, then Simpan transaksi | One focus ring travels across each real field on the beats | "Langsung jadi *transaksi.*" | Push to the saved state | **Drop A**; the hook returns |
| 27.66–28.13 | 14 | "Tercatat! +Rp 3.500.000" | Chime | (unchanged) | Reverse lift into the phone | Drop A |
| 28.13–30.94 | 15–16 | Phone: tap Selesai, the sheet closes, the balance rolls Rp21.681.000 → **Rp25.181.000** and Masuk rolls to +Rp4.750.000 | Focus ring on the balance | "Saldo ikut *diperbarui.*" | Tap Riwayat, the screen slides | Drop A |
| 30.94–34.69 | 16–18 | Two real history rows lifted: Gajian +Rp3.500.000, Nasi padang −Rp28.000 | Focus ring: in → out | "Masuk & keluar, *tercatat rapi.*" | The rows converge into the Arus card | Build (snare roll) |
| 35.63–39.38 | 19–20 | Arus Oktober card; bars grow (in 100%, out 40%) | Focus on "Selisih Rp 2.852.000" | "Uangmu ke mana? *Kini kelihatan.*" (answers the hook) | Container morph and content push | **Chorus** |
| 39.38–43.13 | 21–22 | Categories card; 4 real bars grow (59%, 13%, 9%, 7%) | — | "Lihat kategori *terbesarmu.*" | Directional push | Chorus |
| 43.13–46.88 | 23–24 | 12-month bar chart: 24 real bars grow from the baseline, month by month | — | "Tren hingga *12 bulan.*" | Scale-through | Chorus |
| 46.88–50.63 | 25–26 | Insight card ("Tagihan & Langganan paling banyak…") | — | "Plus wawasan *dari catatanmu.*" | The card folds into an amber disc | Chorus |
| 50.63–52.50 | 27 | Amber disc, pulsing on the beats | — | (none: a breath) | The disc becomes a ring | **Break**, riser |
| 52.50–57.19 | 28–30 | The app's progress ring draws 0 → 40%, lands on the real goal card (Laptop baru, Rp3.200.000 / Rp8.000.000), and the card is revealed from the ring | Focus on "Setor / tarik", then a tap | "Punya tujuan? *Pantau progresnya.*" | Sheet push | **Key lift** (G → A) |
| 57.19–61.88 | 30–32 | Deposit sheet (Rp 400.000, then Setor), then back to the card at **45%** (Rp3.600.000) | Focus ring: amount → Setor → new total | "Setor rutin, *progres terpantau.*" | Reverse lift into the phone | Lift |
| 61.88–66.56 | 33–35 | Phone: all goals (45%, 70%) | Focus ring: goal 1 → goal 2 | "Semua tujuan, *satu layar.*" | The phone drops out and the recap card rises | Lift, fill |
| 67.50–77.81 | 36–41 | Recap card: voice panel → categories → goal | Waveform pulse, bars, ring re-grow | "Catat *transaksi.*" / "Pantau *pengeluaran.*" / "Atur tujuan *tabungan.*" | The card collapses to an amber disc | **Recap**, accents on each cut |
| 78.75–90.00 | 42–47 | End card on the night stage: logo lockup, "Scan QR untuk mencoba", **QR 481 px (fully still from 80.6 s)**, **si-maung.vercel.app** | MAUNG waves below (never over the QR or the URL), cheers on the final hit | — | Clean final frame | Outro groove → IV–V → **I final hit at 88.125 s**, decays to silence by 89.8 s |

## Sound-effect cues (20)
See `qa/audio-cues.json` for the generated sheet. All cues are soft, in key and on
picture events: three blips for the leaks, whooshes for 4 transitions, taps on
every on-screen tap, mic-on, digits on the amount, the "saved" chime, the
progress plucks, the deposit chime and the end-card bell.
