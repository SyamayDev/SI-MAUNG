# Asset sources and licences: SI-MAUNG Product Reel (v2)

No third-party stock footage, stock music, sample packs, sound libraries or
voices are used. **There is no voice-over, narration, TTS or vocal sample
anywhere in the film.**

| Asset | File(s) | Source | Licence |
| --- | --- | --- | --- |
| Music: "Uang Bergerak" (instrumental, 128 BPM) | `public/audio/SI-MAUNG-Score.wav` | Original composition, synthesized in code (`src/audio/score.js`, `src/audio/dsp.js`): oscillators and noise only. No samples, loops, vocals or recordings. Melody, chords and arrangement were written for this project; no existing song, artist or hook is imitated. | Owned by the SI-MAUNG project |
| Sound effects (20 cues) | `public/audio/SI-MAUNG-SFX.wav` | Synthesized in code (`src/audio/sfx.js`), cue sheet in `src/audio/cues.js` / `qa/audio-cues.json` | Owned by the SI-MAUNG project |
| Final mix | `public/audio/SI-MAUNG-Mix.wav` | Score + SFX, mastered by `scripts/generate-audio.mjs` | Owned by the SI-MAUNG project |
| App UI | `assets/ui/*.png` (39 captures) | The real SI-MAUNG app (`../src`, unchanged), built with an in-memory demo backend (`capture/fakeSupabase.js`). User "Rani Pratiwi" and all amounts are **fictional** (`src/data/demoData.js`). | Project's own UI |
| Mascot MAUNG (3D) | rendered live | The app's own procedural model and animator (`../src/three/maung/createMaung.js`, `animateMaung.js`) via three.js (MIT) | Project's own work |
| Logo mark and wordmark | `../public/images/logo-simang.webp`, "SI MAUNG" set in Fraunces | The app's official logo (same as the `Logo` component); not redesigned | Project's own work |
| Fonts | Fraunces Variable, Manrope Variable | `@fontsource-variable/*`, bundled locally by the app (no remote font at render time) | SIL Open Font License 1.1 |
| QR code | `public/qr/SI-MAUNG-QR.png`, `public/qr/si-maung-qr-video.png` | Generated locally with `qrcode` 1.5.4 (MIT) for exactly `https://si-maung.vercel.app/`; verified by decoding (jsQR 1.4.0, Apache-2.0) | Project's own |
| Tooling | FFmpeg (via `ffmpeg-static`), ffprobe, puppeteer-core, Vite, pngjs | npm packages (see `package.json`) | Respective open-source licences; used only to build the video, not distributed in it |

v1 (archived): the v1 narration was synthesized with Piper TTS and an
`id_ID` voice model. It is **not** used in v2 and exists only in
`archive/v1-voiceover/out/` for reference.
