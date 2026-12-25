# SI-MAUNG Product Reel — 90-second vertical video, no narration (`motion/`)

This is the video-production workspace, kept **separate from the app**. It reads the app's code (`../src`): MAUNG's 3D model, colour tokens, fonts and the finance functions. It does not change that code and is not part of the app's build or deploy.

**Absolute rule:** no voice-over, no narration, no TTS, no spoken words and no vocal or choir instruments. Everything is carried by kinetic type, the real UI in 3D, the original music and a few sound effects. QA proves the MP4's audio equals the mix rendered from the score and the effects.

## Deliverables

| File | Contents |
| --- | --- |
| `renders/final/SI-MAUNG-Product-Reel-Final.mp4` | **Final video**: 1080×1920 (9:16, Instagram Reels), 30 fps CFR, 2700 frames, exactly 90 s, H.264 High, yuv420p, BT.709, two-pass ~16 Mbps, AAC 256 kb/s 48 kHz stereo, −14 LUFS |
| `renders/preview/SI-MAUNG-Product-Reel-Preview.mp4` | Light preview, 720×1280 |
| `renders/final/SI-MAUNG-Reel-Cover.png` / `-Cover-Feed.png` | Reels cover 1080×1920 / feed cover 4:5 |
| `public/qr/SI-MAUNG-QR.png` | QR → `https://si-maung.vercel.app/`, verified by decoding |
| `public/audio/SI-MAUNG-Score.wav` / `-SFX.wav` / `-Mix.wav` | Music "Uang Bergerak" v3, effects, final mix |
| `PRODUCTION_AUDIT.md` | What was wrong in v1 and v2, and what v3 changed |
| `ASSET_LICENSES.md` | Sources and licences (incl. the GeneralUser GS sound bank) |
| `qa/storyboard.md`, `qa/scene-checklist.md` | Timing map and per-scene checklist |
| `qa/layout-report.md`, `qa/render-report.md` | Collision/safe-area check on all 2700 frames; measured QA of the final file |
| `qa/contact-sheet/` | `overview.png` (one frame per bar), `transitions.png`, `cta.png` |
| `archive/v1-voiceover/`, `archive/v2-cards/` | Earlier versions, kept for reference and not used |

## Running it again

**Prerequisites:**
- Node.js 20+ (tested on 22).
- Google Chrome. A GPU makes rendering faster, but WebGL also works in software.
- `npm install` in the **repo root** and in `motion/`.
- The sound bank:

```bash
cd motion
npm install
mkdir -p .tools/soundfonts
curl -L -o .tools/soundfonts/GeneralUser-GS.sf2 https://github.com/mrbumpy409/GeneralUser-GS/raw/main/GeneralUser-GS.sf2
curl -L -o .tools/soundfonts/GeneralUser-GS-LICENSE.txt https://raw.githubusercontent.com/mrbumpy409/GeneralUser-GS/main/documentation/LICENSE.txt
npm run build:all                    # every step below, in order; stops at the first failure
npm run build:all -- --no-capture    # reuse assets/ui
```

| Command | Step |
| --- | --- |
| `npm run capture` | Build the real app with the in-memory demo backend and capture 39 screens (390×844 @3x) with element boxes. Wherever MAUNG is live on screen, it takes a burst and keeps the frame with his eyes open. |
| `npm run qr` | Local QR + decode check → `public/qr/` |
| `npm run audio` | Render the score (notes → sampled band via spessasynth + synthesized drums), the effects, and the master → `public/audio/` |
| `npm run frames -- 4.3 24.2 45 --sheet` | Look at chosen moments while editing (`.cache/preview/`) |
| `npm run layout` | Render every frame and check the real boxes (DOM measured; 3D objects projected) → `qa/layout-report.*` |
| `npm run sample` | Short sample render (16–30 s) → `renders/samples/` |
| `npm run render:preview` / `npm run render` | All 2700 frames, with motion blur where marked → preview, or preview + final (the previous final is kept in `renders/archive/`) |
| `npm run cover` | Reels cover + feed cover |
| `npm run contact-sheet` | Contact sheets from the final MP4 |
| `npm run validate` | QA of the final file → `qa/render-report.*` (fails on any critical check) |

Timings on this machine (RTX 5070 Ti laptop, Ryzen 9):
- 2700 frames render in about 2.5 minutes;
- the two-pass encode takes about 1 minute;
- layout QA of every frame takes about 30 seconds.

## How it works
- **3D stage** (`src/composition/engine3d.js`): a single three.js scene renders on the GPU.
  - **Phone:** a rounded metal body; the screen is a shader with the real captures, wipes, slides, holes where layers lifted off, and rolling patches; a glass light sweep.
  - **UI cards:** cut from the captures, with a back face for flips, a focus outline and tap ripples drawn in the card's own plane.
  - **Props:** gold coins (instanced), data bars, the category donut, the savings ring, and MAUNG (the app's own model and animator).
  - **Motion blur:** sub-frames across a 180° shutter, averaged.
- **The film** (`src/composition/film.js`): seven acts. Every position is a function of time `t`, keyframed on the music's grid (`src/timeline.js`, 120 BPM, 2 s per bar).
- **Type:** DOM over the 3D (crisp text). It uses Fraunces + Manrope, the app's own fonts, bundled locally.
- **Music** (`src/audio/score.js`): an original funky-house arrangement written as notes and played by sampled GM instruments (GeneralUser GS via spessasynth_core), with a synthesized kick, clap, sub and risers. Every stem is measured and balanced. Effects are in `src/audio/sfx.js` and their cues in `src/audio/cues.js`.
- **QA**: `validate-layout.mjs` checks every frame; `validate-output.mjs` checks the delivered MP4.

## Notes
- `.tools/` (git-ignored) holds the sound bank. It also still holds the Piper environment from v1, which is **unused** and safe to delete.
- These files are git-ignored because they are large and reproducible: `assets/ui/*.png`, `public/audio/*.wav`, `renders/**/*.mp4`.

## Film 30 detik — “SI-MAUNG kini hadir di Android”

Video pembaruan 9:16, **tanpa narasi** (musik orisinal + efek sintesis). Memakai panggung 3D, ponsel, kartu, dan MAUNG yang sama dengan reel; semua layar ponsel adalah **aplikasi Android asli** yang ditangkap di emulator.

| File | Isi |
| --- | --- |
| `renders/final/SI-MAUNG-Android-Update-30s.mp4` | Final 1080×1920, 30 fps CFR, 900 frame = 30,000 dtk, H.264 High, ~16 Mbps, AAC 256 kb/s, −14 LUFS |
| `renders/preview/SI-MAUNG-Android-Update-30s-Preview.mp4` | Pratinjau 720×1280 |
| `renders/final/SI-MAUNG-Android-Update-Cover.png` | Sampul (frame 1,6 dtk) |
| `qa/android-render-report.json` | Resolusi, frame, durasi, audio, frame hitam, QR terbaca di 25,1 / 27 / 29,8 dtk |
| `qa/android-layout-report.md` | QA tabrakan & area aman di **900 dari 900 frame**: 0 temuan |

Alur (120 BPM, 15 bar — `src/timeline-android.js`): hook “Kini hadir di Android” (0–4 dtk) → pasang dari web, popup berubah menjadi aplikasi (4–8) → catat lewat suara (8–12) → tersimpan + peringatan anggaran → anggaran bulanan (12–18) → pengingat harian, notifikasi diketuk membuka Catat (18–22) → juga baru: CSV, sembunyikan saldo, sering dicatat (22–24) → logo + QR statis 5 dtk + URL (24–30).

```bash
cd motion
node scripts/capture-android.mjs        # emulator harus jalan (adb devices); → assets/ui-android/
node scripts/generate-audio-android.mjs # → public/audio/SI-MAUNG-Android-*.wav
node scripts/preview-frames.mjs --android 1 5 12 25 --sheet
node scripts/validate-layout.mjs --android --step 1
node scripts/render-android.mjs         # render + encode + QA (gagal bila ada pemeriksaan yang tidak lolos)
```

`capture-android.mjs` membuat APK debug sekali pakai (backend demo + tanggal demo 28 Okt 2026 + mikrofon skrip), menyetel layar emulator ke 1170×2532, memakai demo mode SystemUI untuk bilah status bersih, lalu menyalin kembali aset web asli ke proyek Android (`npx cap copy android`). Tidak menulis apa pun ke Supabase produksi.
