# Production audit: SI-MAUNG reel v1 → v2

Written before the rebuild, then updated with the decisions that were taken.
The v1 render and all of its sources are kept, unchanged, in
`archive/v1-voiceover/`: the MP4 is in `out/master/`, and the scripts,
storyboard and captures sit next to it.

## 1. What was inspected

| Area | Found |
| --- | --- |
| App | React 19 + Vite 8, Supabase, the procedural 3D MAUNG (three.js, `src/three/maung`), app tokens in `src/styles/tokens.css`, Fraunces + Manrope fonts (`@fontsource-variable`, OFL), logo `public/images/logo-simang.webp`, production URL **https://si-maung.vercel.app/** (taken from `scripts/lib/qr.mjs` and the project memory, not guessed). |
| Real features (checked in code and captures) | Voice capture (Web Speech API → Indonesian parser → review → save), typed capture, history (search, filter, edit, delete), dashboard with 6 chapters (summary, in/out flow, categories, insights, savings), analytics (3/6/12 months, categories), savings goals (deposit/withdraw), assistant, light/dark theme. |
| v1 pipeline (`motion/`) | Real-app capture with an in-memory Supabase backend and a fictional user (`capture/fakeSupabase.js`), a deterministic frame-by-frame renderer (Vite + puppeteer-core → FFmpeg), a pure-JS audio synth, a Piper TTS narration, burned-in subtitles, and QA (24 checks). |
| v1 render | `out/master/si-maung-reel-1080x1920.mp4`: 1080×1920, 30 fps, 2700 frames, 16.2 Mbps, AAC. Inspected frame by frame at transition boundaries (contact sheet at `.cache/audit/old-sheet.png`). |
| Tools | Node 22.19, FFmpeg 6.0 (libx264, AAC, ebur128, loudnorm, blackdetect, silencedetect, xstack), Chrome 156 (puppeteer-core), Python 3.11 (no numpy/OpenCV). No speech-recognition tool is available locally. |

## 2. What v1 got wrong

### Audio
1. **Voice-over narration.** A Piper TTS voice (`id_ID-news_tts-medium`) read 26 lines over 90 s. It sounded like a flat newsreader, which is exactly what the new brief forbids.
2. **Low-energy music.** The 120 BPM score was deliberately "steady" so the narration stayed clear. Short-term loudness sat between −15.4 and −16.9 LUFS for the entire film, and the arrangement changed by less than 0.4 LU per second. There were no builds, no drops and no real hook, so the film felt sleepy.
3. **Music shaped around speech.** The lead switched to a "soft" phrase whenever the narrator spoke, and ducking pumped the music by up to −6.5 dB.

### Picture
4. **Subtitles everywhere.** The narration was burned in at the bottom (y ≈ 1500–1600). That sits inside Instagram's caption area and competed with the UI in every scene.
5. **Too many things at once.** A typical frame held a header, a phone, subtitles, chips, MAUNG and a waveform, so there was no single focal point.
6. **Accidental overlaps**, all visible in frames:
   - the savings ring was drawn over the phone (≈ 58–62 s);
   - "Rp25.181.000" ghosted over the header (≈ 62 s);
   - the dark-theme flip doubled the UI ("Ringkasan uangmu" appeared twice, ≈ 66–67 s);
   - floating chips and amounts crossed over the review card (≈ 20 s);
   - the "Sedikit demi sedikit" header was clipped at the top of the frame (≈ 51 s).
7. **The text "morph" was a garbled particle cloud.** "Gajian tiga juta setengah" → "Rp3.500.000" became unreadable for about a second (≈ 16.4 s).
8. **Crossfades posing as morphs.** Several transitions (≈ 8.3 s, ≈ 20.3 s) were plain dissolves that showed double images.
9. **UI too small.** The phone screen was only 360–470 px wide, so app text was about 12–16 px in the video and unreadable on a phone.
10. **Typography.** Upper-case kickers with 0.22em tracking, headers that changed every two seconds, and top text at y 120–165, under Instagram's header.

## 3. Decisions for v2

| Problem | Decision |
| --- | --- |
| Narration and TTS | No voice step at all. The Piper script was moved into the archive and `build:all` has no audio-from-file step. `generate-audio.mjs` reads no audio file. QA checks that the MP4's audio is identical (r ≥ 0.99) to the mix synthesized from the score and SFX. |
| Subtitles | None. All copy is kinetic type in a reserved title zone (y 262–462), one headline at a time. |
| Low energy | A new original score, **"Uang Bergerak"**: 128 BPM, 48 bars = exactly 90 s. It starts on the hook at the first beat. It has a breakdown while the app is "listening", a drop when the transaction lands, a build, a chorus, a break, a whole-step **key lift** for the savings act, a recap at peak energy, a lighter groove under the call to action, and a IV–V–I cadence whose final hit decays to silence by 89.8 s. Mastered to −14 LUFS with true peak ≤ −1 dBTP. The dips at the breakdowns are a measured 4–5 LU, not dead air. |
| Crowded scenes | A 9:16 grid (see `src/composition/core.js` `SAFE`): title zone y 262–462, hero zone y 500–1500, nothing important below y 1540 or outside x 56–1024. Every scene has one hero (phone or card) and one headline. |
| Accidental overlaps | Every element carries a layout role and a morph group. `scripts/validate-layout.mjs` measures the real boxes on all 2700 frames. Text, UI, QR and the mascot may only overlap when they share a group, which means a deliberate morph. Result: **0 findings**. |
| Bad morphs and crossfades | Transitions now explain a relationship, and each kind is used only where it means something (see §4). |
| Small UI | The phone is 540 px wide only for orientation. Detail moments lift the real UI out of the phone as a 900–960 px card cropped from the same capture, so app text is about 2.5× larger than in v1. |
| Typography | Fraunces + Manrope only (the app's own fonts, bundled locally). Sentence case, no artificial tracking, 88 px headlines with accent words in italic amber, and descender-safe masks. |
| Authenticity | Every screen is a real capture of the real app with fictional demo data (user "Rani Pratiwi"). Three new real captures were added: the 12-month bar chart with every bar's box, the savings goal after a deposit (45%), and history with money in and out. Charts and rings are redrawn **exactly** over the real ones (same geometry and colours, measured from the pixels) so they can grow from zero and then hand back to the real pixels. |

## 4. The transitions (what each one means)

| Moment | Technique | Meaning |
| --- | --- | --- |
| Hook coin → cream world (3.75 s) | The coin opens as a circular wipe with an amber rim | The money question opens into SI-MAUNG |
| Coin → app (7.5 s) | Match cut and scale: the coin lands exactly on the app's mic button, then the phone grows outward from that button | SI-MAUNG catches the money |
| Summary (11.25 s) | Lift: the real summary card leaves the phone and becomes a large card | Close-up without losing context |
| "Catat dengan suara" → mic (16.4 s) | Shape morph: the amber pill becomes the round mic while the sheet rises | The tap opens the voice sheet |
| Transcript → review (22.5 s, the drop) | Container morph, plus a **shared focus ring** that travels transcript → "Kamu bilang" → type → amount → category → Simpan | The words become a transaction |
| Review → "Tercatat!" (27.4 s) | Push inside the card (the new state rises) | Saved |
| "Tercatat!" → balance (28.1 s) | Reverse lift back into its real place on the phone; the sheet closes; the balance **rolls** from Rp21.681.000 to Rp25.181.000 | Balance updated (real before/after captures) |
| Two history rows → monthly flow (34.7 s) | The two transaction cards converge into the income and expense sections of the Arus card | Single transactions add up to the month |
| Bars (35.6 s, 39.4 s, 43.1 s) | Real bars redrawn and grown from their baseline, staggered by data | Data-aware motion |
| Categories → chart (43.1 s) | Directional push | Next view |
| Insight → amber disc → savings ring (50.6–55 s) | Shape morph (card collapses to a disc on the break, the disc becomes the app's progress ring and lands on the real ring), then a circular reveal of the goal card from the ring | Insight leads to a goal |
| Deposit (57.2–60.9 s) | Sheet push in and out; the ring animates 40% → 45% and matches the real "after" capture | Real progress |
| Recap (67.5–78.8 s) | Container morph with a content push on each downbeat | Rhythm |
| Recap → end card (77.8–79.4 s) | The card collapses to an amber disc, which opens the night stage (a bookend of the opening wipe) | Resolution |

## 5. Known limitations (honest)
- Voice capture is shown with real app states captured through a scripted
  Web Speech result. The app's live recognition depends on the browser, and
  the film does not claim more than the app does. The waveform is a silent
  visual cue with no spoken audio.
- No speech-recognition model is available locally. The "no speech" check
  therefore relies on provenance and correlation (the soundtrack is identical
  to the code-synthesized mix) rather than on a speech classifier.
- The 3D mascot is rendered live by three.js. Its pose depends on the order
  of the frames, so the renderer always renders frames in order.
