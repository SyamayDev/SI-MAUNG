# Production audit — SI-MAUNG Product Reel

Three versions, all kept:
- `archive/v1-voiceover/` — v1 (with narration; rejected by the new brief)
- `archive/v2-cards/` — v2 (no narration, flat cards; rejected by the owner)
- the current tree — **v3**

## v3 — why it was rebuilt again

Owner's review of v2, quoted:

> "animasinya terlalu monoton, sedikit sekali pergerakan, cuman kaya ada zoom dikit … ngambil gambarnya saat harimaunya lagi merem … musiknya juga kurang asik … intronya gajelas, semua semua gajelas"

The review was correct. Measured against v2:

| Problem in v2 | Cause | v3 decision |
| --- | --- | --- |
| Monotonous motion | 70 s of "flat card in the centre + headline". Motion was mostly container morphs and a 2 % camera push. The camera itself never moved. | A real **3D stage** in three.js on the GPU. The phone is a 3D object (metal body, glass with a moving light sweep, the real captures on the screen). The camera dollies, orbits, dives and whip-pans. **Motion blur** comes from sub-frame accumulation (up to 8 renders per frame on fast moves). UI layers lift off the screen into space (exploded views). The review card **flips** to the saved state. Data becomes 3D objects. |
| MAUNG with closed eyes in the phone screen | The app's mascot blinks every 2–5 s and the capture happened mid-blink | `capture-ui.mjs` now takes a burst of 9 screenshots wherever the live 3D scene is on screen. It keeps the frame with the most dark pupil pixels inside the 3D canvas (eyes open). |
| Music "kurang asik" | Pure oscillator synthesis sounds thin and toy-like. The kick was 12 dB above everything else (measured −12 vs −26…−38 LUFS per stem). | New original arrangement, funky house at 120 BPM. The notes are written in code and played by **sampled instruments** from the GeneralUser GS sound bank: slap bass, muted and clean guitar, Rhodes, brass section, strings, pizzicato, timpani, orchestra hit and GM percussion. Synthesized kick, clap and sub sit underneath. Stems were measured and rebalanced: kick −15.7, bass −16.9, brass −16.8, guitars/keys/strings/perc ≈ −21 LUFS. Arrangement contrasts: "drain" bar, breakdown, drops, key lift. |
| Unclear intro | A coin with "Rp" and the abstract question "Uang ke mana, ya?" on a navy screen | A story you read in 4 seconds: **"Gajian masuk!"** (gold coin, counter +Rp3.500.000). Eight expense cards fly in on the beats and drain the counter to Rp160.000 (the numbers add up). Then **"Uang ke mana, ya?"**, and on the drop a flash and the **SI MAUNG** logo with light rays. MAUNG jumps in. "Catat. Pantau. Kelola." lands on the beats. |
| "Semua gajelas" | Every feature looked the same: a flat card | Each act has its own visual idea (see §3). |

## v3 — what each act now does

| Act | Visual idea | Real data / real UI |
| --- | --- | --- |
| 1 Hook | Gold coin, coin rain, expense cards rushing past the camera with motion blur, draining counter, logo slam | Expense amounts are illustrative and consistent (they sum to 3.340.000) |
| 2 Product | MAUNG's coin flies into the camera and becomes the app's mic button; the camera pulls back to reveal the 3D phone. Exploded view: header, summary, record button and nav lift off the screen in depth while the camera orbits. MAUNG walks in and cups his ear. | Real dashboard capture |
| 3 Voice → transaction | The camera dives into the screen. The voice panel becomes a card; listening rings pulse from the mic (silent). The heard words lift off as chips and fly into the form while the card **flips** on the drop. The focus outline walks across real fields. Tap Simpan, flip again to "Tercatat!" with a coin burst while MAUNG cheers. The card lands back on the phone, the balance layer pops out and rolls Rp21.681.000 → Rp25.181.000, and history rows fan out. Whip pan out. | All real captures (idle, listening, heard, review, saved, before/after, history) |
| 4 Dashboard | The Arus card's two bars become solid 3D bars that grow. Carousel push to categories plus a **3D donut** extruded from the real category shares. A **city of 24 3D bars** from the 12-month series, a fly-through, then the bars land on the real chart's bars. Insight card, MAUNG thinking. | `summary.js` data (same numbers as the UI) |
| 5 Savings | A gold 3D ring is born in the dark (0 → 40 %) and lands on the real goal ring. MAUNG holds a coin and tosses it into the ring. Push to the deposit sheet (Rp 400.000). Coins pour into the ring, which pulses, and the card shows the real 45 %. The phone with all goals lifting off. | Real captures before and after the deposit |
| 6 Recap | Whip cuts on each bar: **Catat.** (voice card), **Pantau.** (donut), **Atur.** (ring), then "Semua di SI-MAUNG." with the ideas orbiting the phone | — |
| 7 CTA | Flash into the night stage with rays. Lockup, "Scan QR untuk mencoba", the QR (still from 80 s), the URL. MAUNG waves, then cheers on the final hit. | QR decoded from the final MP4 |

## Kept from v2 (still valid)
- **No voice.** No narration, no TTS, no vocal or choir programs (checked by QA).
- **One headline at a time** in the title zone; the Instagram safe area is respected.
- **Layout QA on every frame.** DOM boxes are measured directly, and 3D objects are projected to screen boxes. The final result is **0 accidental overlaps**; intentional overlaps share a morph group, and deliberate edge bleeds are marked.
- **Real UI only**, with fictional demo data.

## The original v1 audit (summary)
- **Narration and subtitles:** v1 had a Piper TTS narration with burned-in subtitles.
- **Music:** steady and low-energy.
- **Overlaps:** cluttered scenes (ring over phone, ghosted numbers, doubled UI at the theme flip, clipped header).
- **Readability:** UI was 360–470 px wide and tracked all-caps kickers were hard to read.
- **Morphs:** the "morph" was a garbled particle cloud.

The full v1 audit is in `archive/v1-voiceover/README.md` and the v2 audit in `archive/v2-cards/PRODUCTION_AUDIT.md`.

## Known limitations (honest)
- **I cannot listen to the music.** It was judged by structure and measurement: per-stem loudness, per-bar loudness, true peak. A human listen is still the final judge of "asik".
- **MAUNG blinks naturally in the film.** A paused frame can catch a blink (about 5 frames every few seconds). The phone screenshots no longer show closed eyes.
- **The listening transcript appears in real app states.** These are live-recognition states captured from a scripted Web Speech result; the rings are a silent picture-only cue.
