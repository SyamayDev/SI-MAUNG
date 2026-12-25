# Asset sources and licences — SI-MAUNG Product Reel (v3)

**There is no voice-over, narration, TTS, vocal sample or choir anywhere in the film.**
No stock footage, stock music or third-party song recordings are used.

| Asset | File(s) | Source | Licence |
| --- | --- | --- | --- |
| Music: "Uang Bergerak" v3, instrumental, 120 BPM | `public/audio/SI-MAUNG-Score.wav` | Original composition. The notes, harmony, hook, groove and arrangement are written in code for this film (`src/audio/score.js`). Instruments are sampled GM sounds from the **GeneralUser GS** sound bank by S. Christian Collins, played by **spessasynth_core** (npm, Apache-2.0). The kick, clap, sub bass, risers, impacts and reverse cymbals are synthesized in code (`src/audio/dsp.js`). No vocal or choir programs are used (GM 52, 53, 54, 85 and 91 are excluded; QA checks this). | Composition: owned by the SI-MAUNG project. GeneralUser GS licence: "You may use GeneralUser GS without restriction for your own music creation, private or commercial" (`.tools/soundfonts/GeneralUser-GS-LICENSE.txt`). |
| Sound effects (25 cues) | `public/audio/SI-MAUNG-SFX.wav` | Synthesized in code (`src/audio/sfx.js`), cue sheet `src/audio/cues.js` → `qa/audio-cues.json` | Owned by the SI-MAUNG project |
| Final mix | `public/audio/SI-MAUNG-Mix.wav` | Score + SFX, mastered by `scripts/generate-audio.mjs` (−14 LUFS, true peak ≤ −1 dBTP) | Owned by the SI-MAUNG project |
| App UI | `assets/ui/*.png` (39 captures) | The real SI-MAUNG app (`../src`, unchanged), built with an in-memory demo backend (`capture/fakeSupabase.js`). User "Rani Pratiwi" and all amounts are **fictional** (`src/data/demoData.js`). | Project's own UI |
| 3D phone, cards, coins, bars, donut, ring | generated at render time | three.js geometry and shaders written for this film (`src/composition/engine3d.js`). three.js is MIT-licensed. | Project's own work |
| Mascot MAUNG (3D) | rendered live | The app's own procedural model and animator (`../src/three/maung/`) | Project's own work |
| Logo and wordmark | `../public/images/logo-simang.webp`, "SI MAUNG" set in Fraunces | The app's official logo, not redesigned | Project's own work |
| Fonts | Fraunces Variable, Manrope Variable | `@fontsource-variable/*`, bundled locally | SIL Open Font License 1.1 |
| QR code | `public/qr/SI-MAUNG-QR.png`, `public/qr/si-maung-qr-video.png` | `qrcode` 1.5.4 (MIT) for exactly `https://si-maung.vercel.app/`, decoded with jsQR 1.4.0 (Apache-2.0) | Project's own |
| Tooling | FFmpeg (`ffmpeg-static`), ffprobe, puppeteer-core, Vite, pngjs, spessasynth_core | npm packages (see `package.json`) | Respective open-source licences; used to build the video, not distributed in it |

The sound bank (`GeneralUser-GS.sf2`, about 31 MB) is downloaded to `.tools/soundfonts/`, which is git-ignored, from the author's repository: https://github.com/mrbumpy409/GeneralUser-GS. The README has the exact command.

## Film 30 detik “SI-MAUNG kini hadir di Android”

- **Musik**: “Uang Bergerak — Android”, aransemen orisinal 30 dtk (`src/audio/score-android.js`) dari komposisi proyek sendiri, dimainkan bank suara GeneralUser GS lewat spessasynth_core — sama dengan reel di atas. Tanpa vokal, tanpa loop/rekaman pihak ketiga.
- **Efek suara**: disintesis di kode (`src/audio/sfx.js`), cue di `src/audio/cues-android.js`.
- **Layar UI**: tangkapan aplikasi Android SI-MAUNG asli di emulator (`scripts/capture-android.mjs`) dengan data demo fiktif (“Rani”); notifikasi pengingat adalah notifikasi Android asli dari aplikasi. Popup situs dari build produksi SI-MAUNG.
- **Narasi/voice-over**: tidak ada.
