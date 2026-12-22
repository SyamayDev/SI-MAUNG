# Storyboard & timing map — SI-MAUNG Product Reel v3 (no narration)

**Grid:** 120 BPM, 4/4, one bar = 2 s, 45 bars = 90.000 s, 30 fps, 2700 frames.
**Source of truth:**
- `src/timeline.js`: `B(bar, beat)`, `EVENTS`, `HEADLINES`
- `src/composition/film.js`: the seven acts
- `src/composition/engine3d.js`: the 3D stage
- `src/audio/score.js`: the music

**Layout:**
- Title zone: y 262–470.
- Hero zone: y 500–1500.
- Safe area for text, brand and QR: x 56–1024, y 210–1560.
- One headline at a time.
- 3D objects are projected to screen boxes and checked every frame.

**Motion blur:** 4–8 sub-frames on these fast moments:
- hook flights;
- the dive into the phone;
- the zoom through the screen;
- the flips;
- the whip pan;
- the carousel push;
- the city fly-through;
- the recap whips;
- the flight into the CTA.

| Time | Bars | Picture | Title | Music |
| --- | --- | --- | --- | --- |
| 0–2 | 0 | A gold coin spins in from deep space, coins rain, counter **+Rp3.500.000** | "Gajian *masuk!*" (slam) | Bright brass stabs, slap bass and drums from frame 0 |
| 2–4 | 1 | Eight expense cards rush past the camera (motion blur) on accelerating hits; each knocks coins off and the counter drains to Rp160.000; a vortex pulls everything in | "Uang ke mana, *ya?*" (slam at 3.0) | The groove stops; pizzicato falls with every hit; timpani roll and snare build |
| 4–8 | 2–3 | Flash, light rays, **SI MAUNG** lockup with a sheen; MAUNG jumps in (hop) and waves | "Catat. Pantau. *Kelola.*" on the beats | **Drop**: orchestra hit, brass hook |
| 7.5–8 | 3 | MAUNG's coin flies into the camera… | — | Fill |
| 8–11 | 4–5 | …it is the app's mic button: the camera pulls back and the 3D phone turns in, with a glass light sweep | "Ini SI-MAUNG, *pencatat keuanganmu.*" | Verse groove (slap bass, guitars, Rhodes, congas) |
| 11–14 | 5–6 | Exploded view: header, summary (Rp21.681.000), record button and nav lift off the screen; the camera orbits, then pushes in | "Saldo, masuk, keluar — *sekali lihat.*" | Verse |
| 14–18 | 7–8 | The layers snap back; MAUNG walks in, waves, cups his ear; tap "Catat dengan suara"; the camera dives into the screen | "Catat uang, *cukup ngomong.*" | Verse, filter closes |
| 18–24 | 9–11 | Voice card (real states: idle → listening → heard); silent rings pulse from the mic; MAUNG listening; the heard words lift off as chips | "Ketuk mic, *sebut transaksinya.*" | **Breakdown** (no kick), vibes, pad, riser, snare roll |
| 24–28 | 12–13 | **Flip** to the review form on the drop; chips fly into the fields ("tiga juta setengah" turns into Rp3.500.000); the focus walks type → amount → category → Simpan | "Langsung jadi *transaksi.*" | **Drop A** — brass hook + strings |
| 28–30 | 14 | Flip to **"Tercatat! +Rp3.500.000"**, coin burst, MAUNG cheers | — | Drop A |
| 30–32 | 15 | The card lands on the phone, the sheet closes, the balance layer pops out and rolls to **Rp25.181.000** | "Saldo langsung *diperbarui.*" | Drop A |
| 32–36 | 16–17 | Riwayat: four real rows fan out of the phone; whip pan | "Masuk & keluar, *tercatat rapi.*" | Fill, build |
| 36–40 | 18–19 | Arus card; its bars become solid 3D bars that grow; focus on "Selisih Rp2.852.000" | "Uangmu ke mana? *Kini kelihatan.*" | **Chorus** |
| 40–44 | 20–21 | Carousel push: category card + **3D donut** from the real shares (Tagihan & Langganan 59 % pops out) | "Lihat kategori *terbesarmu.*" | Chorus |
| 44–48 | 22–23 | **24 3D bars** (12 months, income/expense) grow; camera fly-through; they land on the real chart | "Tren hingga *12 bulan.*" | Chorus |
| 48–52 | 24–25 | Insight card, MAUNG thinking; fade to the dark | "Plus wawasan *dari catatanmu.*" | Chorus |
| 52–54 | 26 | A gold 3D ring is born in the dark, 0 → 40 % | (40 % in the ring) | **Break** |
| 54–58 | 27–28 | Flash; the ring lands on the real goal ring (Laptop baru); MAUNG holds a coin and tosses it in | "Punya tujuan? *Pantau progresnya.*" | **Key lift** (G → A) |
| 58–64 | 29–31 | Push to the deposit sheet (Rp 400.000) → Setor; coins pour into the ring, which pulses; the real card shows **45 %**; MAUNG cheers | "Setor rutin, *progres terpantau.*" | Lift |
| 64–68 | 32–33 | The phone with all goals; goal cards lift off the screen | "Semua tujuan, *satu layar.*" | Lift, fill |
| 68–76 | 34–37 | Whip cuts: **Catat.** (voice card), **Pantau.** (donut), **Atur.** (ring), "Semua di *SI-MAUNG.*" (the ideas orbit the phone) | as named | **Recap** — crash + cowbell on each cut |
| 76–78 | 38 | The phone spins and flies into the camera | — | Build |
| 78–90 | 39–44 | Flash into the CTA: lockup, "Scan QR untuk mencoba", **QR still from 80 s**, `si-maung.vercel.app`, MAUNG waves (cheers at 88) | — | Outro groove → IV–V → **I final hit at 88.0 s**; silence at 89.8 s |
