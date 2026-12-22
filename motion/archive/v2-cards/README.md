# SI-MAUNG Product Reel: a 90-second vertical video with no narration (`motion/`)

This is a video production workspace that is **separate from the app**. It
reads the app's code (`../src`): the MAUNG 3D model, colour tokens, fonts and
finance functions. It does not change that code, and it is not part of the
app's build or deploy (Vercel and GitHub Pages are untouched).

**Absolute rule:** this film has **no voice-over, narration, TTS or spoken
words**. All information is carried by moving type, real UI, the original
instrumental music and a few sound effects. The pipeline has no voice step.
QA proves that the MP4's audio is identical to the mix synthesized from code.

## Deliverables

| File | Contents |
| --- | --- |
| `renders/final/SI-MAUNG-Product-Reel-Final.mp4` | **Final video**: 1080×1920 (9:16, Instagram Reels), 30 fps CFR, 2700 frames, exactly 90 s, H.264 High yuv420p BT.709, two-pass ~16 Mbps, AAC 256 kb/s 48 kHz stereo, −14 LUFS |
| `renders/preview/SI-MAUNG-Product-Reel-Preview.mp4` | Light preview, 720×1280 (same frames and audio) |
| `renders/final/SI-MAUNG-Reel-Cover.png` | Reels cover, 1080×1920 |
| `renders/final/SI-MAUNG-Reel-Cover-Feed.png` | 4:5 feed cover (the middle band of the Reels cover) |
| `public/qr/SI-MAUNG-QR.png` | QR → `https://si-maung.vercel.app/` (large export, decoded and verified) |
| `public/audio/SI-MAUNG-Score.wav` / `-SFX.wav` / `-Mix.wav` | Original music "Uang Bergerak" (128 BPM), sound effects, final mix |
| `PRODUCTION_AUDIT.md` | Audit of v1: problems found and the v2 decisions |
| `ASSET_LICENSES.md` | Source and licence of every asset |
| `qa/storyboard.md` | Scene-by-scene timing map, transitions, motion tokens |
| `qa/scene-checklist.md` | Per-scene checklist and the creative test |
| `qa/layout-report.md` | Collision, safe-area and clipping check over all 2700 frames |
| `qa/render-report.md` | QA measured on the final file (format, audio, QR, URL contrast, no-speech proof) |
| `qa/contact-sheet/` | `overview.png` (one frame per bar), `transitions.png` (both sides of every transition), `cta.png` |
| `qa/audio-levels.json`, `qa/audio-cues.json` | Loudness measurements, song structure, SFX cue sheet |
| `archive/v1-voiceover/` | Previous version (with narration), kept for reference and **not used** |

## Running it again

Prerequisites:
- Node.js 20+ (tested on 22).
- Google Chrome installed.
- `npm install` in the **repo root** (the composition uses `three` and the fonts from the app) and in `motion/`.

```bash
cd motion
npm install
npm run inspect                 # check tools → qa/environment.json
npm run build:all               # everything below, in order; stops at the first failure
npm run build:all -- --no-capture   # same, reusing assets/ui
```

| Command | Step |
| --- | --- |
| `npm run capture` | Builds the real app with an in-memory demo backend (`capture/fakeSupabase.js`) and captures 39 screens at 390×844 @3x, with element boxes, into `project/asset-manifest.json`. The demo clock is Wed 28 Oct 2026, 10:00 WIB; the user "Rani Pratiwi" is fictional. |
| `npm run qr` | Local QR plus a decode check (the result must equal the URL exactly) → `public/qr/`, `qa/qr-validation.json`. |
| `npm run audio` | Original music and effects synthesized from code, mastered with two-pass loudnorm → `public/audio/`. **Reads no audio file.** |
| `npm run frames -- 3.5 22.8 44 --sheet` | Quick look at specific moments while editing (`.cache/preview/`). |
| `npm run layout` | Renders every frame and checks the real boxes for collisions, safe area and clipping → `qa/layout-report.*`. Use `-- --step 3` for a faster run. |
| `npm run sample` | Renders a short sample of the most complex transition (16–30 s) → `renders/samples/`. |
| `npm run render:preview` | Renders all 2700 frames → preview 720×1280. |
| `npm run render` | Renders all 2700 frames → preview + final (two-pass). A previous final is backed up to `renders/archive/`. `node scripts/render-video.mjs --encode-only` re-encodes without re-rendering the frames. |
| `npm run cover` | Reels and feed covers. |
| `npm run contact-sheet` | Contact sheets from the final MP4 → `qa/contact-sheet/`. |
| `npm run validate` | QA of the final file → `qa/render-report.*`. Exits with an error if a critical check fails. |

Typical durations on this machine (Ryzen 9, 32 threads):
- render 2700 frames: about 2.5 minutes;
- two-pass encode: about 2 minutes;
- full-frame layout QA: about 20 seconds.

## How it works
- **Real UI, not mock-ups.** `capture-ui.mjs` drives the real app, built with Vite and a fake Supabase, and saves screenshots plus the box of every important element (mic, amount field, every chart bar, the ring, buttons). The film uses those boxes so morphs, focus rings and taps land exactly on the real UI. Charts and rings are redrawn with the same geometry and colours (measured from the pixels) so they can grow from zero.
- **Deterministic, frame-accurate composition** (`src/composition/`):
  - `core.js`: grid, easing tokens, phone, cards (windows onto a capture), shape morph, focus ring, kinetic headlines, layout registry;
  - `reel.js`: the seven acts;
  - `maung3d.js`: the app's mascot, rendered live.

  Every value is a function of time `t`; `Math.random` is seeded.
- **Timeline** (`src/timeline.js`): every scene, headline and event is placed on the music's bar/beat grid (128 BPM, 48 bars = 90 s).
- **Audio** (`src/audio/`): `score.js` (composition and arrangement), `sfx.js` (effects), `cues.js` (effect cues), `dsp.js` (oscillators, filters, reverb, compressor, limiter).
- **Layout QA** (`validate-layout.mjs`): DOM elements are measured with `getBoundingClientRect`; canvas and WebGL items register their boxes. Overlap is only allowed between elements in the same "morph group".

## Notes
- `.tools/` still holds the v1 Piper environment and is **no longer used**. It can be deleted safely.
- `assets/ui/*.png`, `public/audio/*.wav` and `renders/**/*.mp4` are ignored by git (large and reproducible). Run the commands above to recreate them.
