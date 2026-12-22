# Render report — SI-MAUNG Product Reel

Berkas: `renders/final/SI-MAUNG-Product-Reel-Final.mp4` (175 MB) · dibuat 2026-10-29T12:26:26.281Z

**Hasil: 32/32 pemeriksaan lolos.** Semua angka di bawah diukur dari berkas hasil render, bukan diasumsikan.

| Kelompok | Pemeriksaan | Hasil | Detail terukur |
| --- | --- | --- | --- |
| Berkas | Video final ada dan tidak terlalu kecil (> 40 MB) | ✔ | 175.0 MB |
| Video | Kontainer MP4 | ✔ | mov,mp4,m4a,3gp,3g2,mj2 |
| Video | Codec H.264 (High) | ✔ | h264 High L42 |
| Video | Resolusi 1080×1920 (9:16, Reels) | ✔ | 1080×1920, SAR 1:1 |
| Video | Tanpa metadata rotasi | ✔ | tidak ada |
| Video | Piksel yuv420p, BT.709 | ✔ | yuv420p, bt709/bt709/bt709 |
| Video | Frame rate konstan 30 fps | ✔ | r=30/1 avg=30/1 |
| Video | Jumlah frame 2700 | ✔ | 2700 |
| Video | Durasi 90 dtk (±1 frame) | ✔ | video 90.000 dtk, kontainer 90.000 dtk |
| Video | Bitrate tinggi (12–20 Mbps) | ✔ | 16.3 Mbps |
| Audio | Tepat satu stream audio (tidak ada trek narasi terpisah) | ✔ | 1 stream audio |
| Audio | AAC stereo 48 kHz | ✔ | aac LC 48000 Hz 2 ch 270 kb/s |
| Audio | Audio sinkron sejak 0 dtk | ✔ | video 0.000000, audio 0.000000 |
| Gambar | Tidak ada frame hitam/kosong | ✔ | tidak ada |
| Gambar | Tidak ada bagian yang tak sengaja membeku (≥ 1,2 dtk) sebelum layar akhir | ✔ | tidak ada |
| Gambar | Layout: 0 tabrakan, semua teks/QR di area aman (validate-layout) | ✔ | 2700 frame diperiksa, 0 temuan |
| Audio | Loudness media sosial −14 LUFS (±1) | ✔ | -14 LUFS, LRA 1.2 LU |
| Audio | True peak ≤ −1 dBTP (tanpa clipping) | ✔ | -1.4 dBTP |
| Audio | Tidak hening / tidak ada jeda mati (> 0,8 dtk) | ✔ | tidak ada (hanya ekor akhir setelah 89,3 dtk) |
| Tanpa suara manusia | Audio MP4 identik dengan mix sintesis (korelasi ≥ 0,99) | ✔ | 5s: r=0.9988, residu -26.1 dB; 22s: r=0.9988, residu -26.3 dB; 45s: r=0.9993, residu -28.5 dB; 60s: r=0.9990, residu -26.9 dB; 80s: r=0.9993, residu -28.3 dB |
| Tanpa suara manusia | Pipeline audio tidak membaca rekaman/WAV apa pun & tidak memanggil TTS | ✔ | musik = not dari score.js dimainkan instrumen GeneralUser GS + sintesis; efek = sfx.js; tidak ada TTS/Piper di scripts/ |
| Tanpa suara manusia | Tidak ada instrumen vokal/paduan suara di aransemen | ✔ | program GM dipakai: 4, 11, 27, 28, 36, 45, 47, 48, 55, 61, 62, 81, 89; vokal (52, 53, 54, 85, 91): tidak ada |
| QR | QR di video terbaca → URL persis (4 titik waktu) | ✔ | 80.30s: https://si-maung.vercel.app/; 84.00s: https://si-maung.vercel.app/; 86.50s: https://si-maung.vercel.app/; 89.95s: https://si-maung.vercel.app/ |
| QR | QR tetap terbaca di ukuran layar ponsel (frame diperkecil 50%) | ✔ | https://si-maung.vercel.app/ |
| QR | QR diam & tak tertutup 10.0 dtk (≥ 8 dtk) | ✔ | selisih piksel maks 16/255 antara 80.30s dan 89.95s |
| QR | URL si-maung.vercel.app kontras tinggi (≥ 4,5 : 1) | ✔ | rasio kontras ≈ 7.8 : 1 (teks 70 px) |
| QR | Berkas QR asli terbaca → URL persis | ✔ | https://si-maung.vercel.app/ |
| Deliverable | Preview 720×1280, 30 fps, 2700 frame, ada audio | ✔ | 720×1280, 2700 frame, 12.2 MB |
| Deliverable | Sampul 1080×1920 | ✔ | 1080×1920 |
| Deliverable | Dokumen produksi lengkap | ✔ | PRODUCTION_AUDIT.md, ASSET_LICENSES.md, README.md, qa/storyboard.md, qa/scene-checklist.md, qa/layout-report.md |
| Kebersihan | Tidak ada secret/kredensial di motion/ | ✔ | bersih |
| Kebersihan | Tidak ada label debug/placeholder di komposisi | ✔ | tidak ada |

Catatan: freezedetect melaporkan bagian diam yang disengaja hanya pada layar akhir (QR harus diam agar mudah dipindai).
