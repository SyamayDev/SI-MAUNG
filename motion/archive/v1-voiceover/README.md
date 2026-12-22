# SI-MAUNG — Reel produk 90 detik (`motion/`)

Ruang kerja produksi video yang **terpisah dari aplikasi**. Folder ini membaca kode aplikasi (`../src`) — model MAUNG, komponen, token warna, font — tetapi tidak mengubahnya dan tidak ikut build/deploy aplikasi (Vercel & GitHub Pages tidak tersentuh).

Konsep: **“Uang Bergerak, Hidup Lebih Terarah”** — suara → gelombang → nominal → kartu transaksi → dasbor → arus uang → wawasan → tujuan tabungan → SI-MAUNG.

## Hasil

| File | Isi |
| --- | --- |
| `out/master/si-maung-reel-1080x1920.mp4` | Video final: 1080×1920, 30 fps CFR, 2700 frame, 90 dtk, H.264 High yuv420p (~16 Mbps), AAC 48 kHz stereo |
| `out/audio/si-maung-original-score.wav` | Musik orisinal (instrumental) |
| `out/audio/si-maung-voiceover.wav` | Narasi Bahasa Indonesia |
| `out/audio/si-maung-sfx.wav` | Efek suara |
| `out/audio/si-maung-final-mix.wav` | Mix akhir (−15 LUFS, true peak ≤ −1,5 dBTP) |
| `out/subtitles/si-maung-reel.id-ID.srt` | Subtitle Bahasa Indonesia (juga di-*burn-in* pada S02–S11) |
| `out/thumbnails/si-maung-reels-cover-1080x1920.png` | Sampul Reels |
| `out/thumbnails/si-maung-feed-cover-1080x1350.png` | Sampul feed 4:5 (pita tengah sampul Reels) |
| `out/stills/si-maung-qr.png` | QR → `https://si-maung.vercel.app/` (terverifikasi) |
| `out/stills/si-maung-contact-sheet.png` | Satu frame tiap 3 dtk |
| `out/captions/caption-instagram.txt` | Caption Instagram |
| `out/reports/qa-report.md` | Hasil QA terukur (stream, frame, loudness, QR dari video, subtitle, secret) |
| `project/` | `storyboard.json`, `voiceover-id.txt`, `timing.json`, `audio-cues.json`, `asset-manifest.json`, `subtitles.json` |

## Menjalankan ulang

Prasyarat: Node.js 20+ (diuji 22), Google Chrome terpasang, `npm install` di **root repo** (komposisi memakai `three`, `react`, font dari aplikasi) dan di `motion/`.

```bash
cd motion
npm install
npm run inspect        # cek alat; tulis out/reports/environment.json
npm run build:all      # semua langkah di bawah, berhenti pada kegagalan pertama
```

| Perintah | Langkah |
| --- | --- |
| `npm run capture` | Membangun aplikasi asli dengan backend demo in-memory (`capture/fakeSupabase.js`) dan menangkap 36 layar 390×844 @3x (jam demo: Rabu 28 Okt 2026 10:00 WIB). |
| `npm run voice` | Narasi Piper per adegan (di-cache), trim + EQ, penempatan & cek tabrakan, subtitle (batas cue di jeda ucapan nyata), `timing.json`, `vo-envelope.json`. |
| `npm run audio` | Musik orisinal + efek suara + ducking + mastering + loudnorm dua-pass. |
| `npm run qr` | QR lokal + validasi decode (harus persis sama dengan URL). |
| `npm run render` | Render 2700 frame (Chrome headless, frame demi frame) → encode dua-pass + mux audio. `node scripts/render-video.mjs --encode-only` mengulang encode saja. |
| `npm run thumbnail` | Sampul Reels & feed. |
| `npm run contact-sheet` | Contact sheet dari MP4 final. |
| `npm run validate` | QA; keluar dengan error bila pemeriksaan penting gagal. |
| `node scripts/preview-frames.mjs 3.5 16.4` | Lihat momen tertentu saat menyunting (`.cache/preview`). |

**Narasi (Piper TTS):** dipasang lokal, tidak global:

```bash
python -m venv .tools/venv
.tools/venv/Scripts/python -m pip install piper-tts==1.3.0     # Linux/macOS: .tools/venv/bin/python
# suara (± 63 MB) ke .tools/voices/:
#   https://huggingface.co/rhasspy/piper-voices/resolve/main/id/id_ID/news_tts/medium/id_ID-news_tts-medium.onnx
#   https://huggingface.co/rhasspy/piper-voices/resolve/main/id/id_ID/news_tts/medium/id_ID-news_tts-medium.onnx.json
```

Mengganti narasi dengan **rekaman manusia**: simpan WAV per adegan sebagai `assets/audio/voice/S01.wav` … `S12.wav` (teks di `project/voiceover-id.txt`), lalu `npm run build:all -- --no-capture`. Durasi dicek otomatis; bila sebuah kalimat terlalu panjang untuk slotnya, langkah narasi gagal dengan pesan yang jelas.

## Cara kerjanya

- **Satu linimasa** (`src/timeline.js`, 120 BPM: 1 ketukan = 0,5 dtk, 45 bar = 90 dtk) dipakai visual dan efek suara, jadi “simpan” berbunyi tepat pada frame “Tercatat!”.
- **Komposisi** (`src/composition/`): tiap frame adalah fungsi murni dari waktu `t` — ponsel berisi tangkapan layar asli (DOM), grafik & morf di canvas 2D, MAUNG 3D asli di WebGL. `Math.random` di-*seed*; animator MAUNG dijalankan berurutan, sehingga render ulang menghasilkan gambar yang sama.
- **Data**: semua angka grafik dihitung dari dataset sintetis yang sama dengan layar yang ditangkap, memakai fungsi ringkasan **milik aplikasi** (`src/lib/finance/summary.js`). `data.js` gagal bila angkanya tidak cocok dengan UI (saldo Rp21.681.000 → Rp25.181.000, Oktober +Rp4.750.000 / −Rp1.898.000, makan minggu ini Rp40.000).
- **Morf**: chip Rp → cincin → logo; tombol “Catat dengan suara” → mikrofon lembar suara; kata “tiga juta setengah” → partikel → “Rp3.500.000” → kolom Nominal; nominal tersimpan → (zoom) → saldo; batang pengeluaran → segmen kategori → baris → donat → kolom pencarian; kolom pencarian → chip saringan → field Kategori/Periode; batang Oktober → cincin tabungan → cincin di kartu; tema terang → gelap menyebar dari tombol “Gelap”; ponsel → cincin merek → kartu QR.
- **Musik** (`src/audio/score.js`): pop-funk orisinal, G mayor, 120 BPM, progresi IV–V–iii–vi (Cmaj7–D6–Bm7–Em7) dengan *voice leading* bertingkat, hook dalam rentang G4–G5 tanpa lompatan oktaf. Saat narasi, hook berganti ke frase lembut dengan kontur sama; lapisan masuk/keluar bertahap per bar; akhir IV–V–I lalu memudar halus. Loudness jangka pendek skor tetap −15,4…−16,9 LUFS sepanjang lagu (lompatan maks 0,4 LU/detik).
- **Efek suara** (`src/audio/sfx.js`, cue di `src/audio/cues.js`): disintesis, nadanya dalam G mayor, pendek dan lembut.

## Sumber & lisensi

- Musik, efek suara, grafik, animasi: dibuat di kode untuk proyek ini — tanpa sampel, loop, stok, atau unduhan.
- MAUNG, logo, warna, UI: aset aplikasi SI-MAUNG sendiri.
- Font: Fraunces & Manrope (SIL Open Font License 1.1), sama dengan aplikasi.
- Narasi: Piper TTS (MIT) dengan suara `id_ID-news_tts-medium` (rhasspy/piper-voices). **Catatan:** kartu model suara ini tidak menyatakan lisensi dataset dengan jelas — periksa sebelum dipakai untuk kampanye berbayar, atau ganti dengan rekaman manusia seperti di atas.
- Data: sintetis, pengguna fiktif (“Rani”); tidak ada data keuangan nyata, kredensial, atau token di video, skrip, atau log.

## Batasan yang diketahui

- Suara Piper medium terdengar seperti pembaca berita yang jelas, belum se-ekspresif penyiar muda manusia.
- Audio tidak bisa saya dengarkan langsung; kualitasnya diperiksa dengan pengukuran (loudness, true peak, keseimbangan pita frekuensi, kehalusan loudness per detik). Dengarkan sebelum mengunggah.
- Layar aplikasi ditangkap dari build lokal dengan backend demo (tanpa login ke akun nyata).
- File MP4 (± 180 MB) dan WAV tidak di-commit (`.gitignore`) — buat ulang dengan `npm run build:all`.
