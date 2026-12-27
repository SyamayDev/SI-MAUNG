/**
 * "Cara pakai" answers for the assistant: how to do things in SI-MAUNG itself
 * ("bagaimana cara mengosongkan saldo?", "hapus transaksi gimana?", "mic tidak
 * bisa"). Checked before the finance questions, so a how-to question that
 * happens to contain "saldo" is not answered with the balance. Every answer
 * describes a feature that exists and links to the page where it lives;
 * things the app cannot do are said plainly.
 */
import { normalizeText } from "./text.js";

// Asking how/where/whether, or wanting to do something.
const ASK_RE =
  /\b(cara|caranya|gimana|gmn|bagaimana|bgmn|gimana sih|dimana|di mana|letak|tempat|bisa|bisakah|apakah bisa|bisa ga|bisa gak|bisa nggak|mau|ingin|pengen|pingin|tolong|bantu|kok|kenapa|knp|mengapa|nggak bisa|gak bisa|ga bisa|tidak bisa|tak bisa|gagal|error)\b/;

// Wiping the balance or all records — clear enough without a question word.
const RESET_RE =
  /\b(kosongkan|kosongin|kosongi|mengosongkan|dikosongkan|reset|direset|mereset|nolkan|nolin|menolkan|dinolkan|bersihkan|bersihin|membersihkan|hapus semua|menghapus semua|hapus seluruh|menghapus seluruh|mulai dari nol|mulai dari awal|ulang dari awal|ulang dari nol)\b|\bsaldo (jadi|menjadi|ke) (0|nol)\b|\bjadi(kan)? (0|nol)\b/;

const ADJUST_RE =
  /\b(sesuaikan|menyesuaikan|samakan|menyamakan|koreksi|mengoreksi|atur|mengatur|ubah|mengubah|ganti|mengganti|set|setel|edit|benerin|betulkan|membetulkan)\b.*\bsaldo\b|\bsaldo\b.*\b(tidak|nggak|gak|ga|tak|belum) (sesuai|cocok|sama|pas|benar|bener)\b|\bsaldo awal\b/;

const DELETE_RE = /\b(hapus|menghapus|dihapus|buang|membuang|hilangkan|menghilangkan|batalkan|membatalkan|delete)\b/;
const EDIT_RE = /\b(edit|ubah|mengubah|diubah|ganti|mengganti|koreksi|mengoreksi|perbaiki|memperbaiki|benerin|betulkan|salah)\b/;
const RECORD_RE = /\b(catat|mencatat|dicatat|tambah|menambah|tambahkan|menambahkan|input|masukin|masukkan|memasukkan|isi|simpan|menyimpan)\b/;
const TX_WORD_RE = /\b(transaksi|catatan|pengeluaran|pemasukan|nominal|kategori|tanggal|keterangan|data)\b/;
const GOAL_WORD_RE = /\b(tabungan|celengan|tujuan|target|nabung|menabung)\b/;

const SETTINGS_SALDO = { to: "/settings#saldo", label: "Buka Saldo & data" };

/**
 * A how-to answer wins over a parsed transaction only for these: "atur saldo jadi 500 ribu"
 * or "atur anggaran 2 juta" is a setting, not a new expense.
 */
export const GUIDE_OVER_TRANSACTION = new Set(["guide-reset", "guide-adjust", "guide-budget"]);

/**
 * @param {string} input
 * @param {{ native?: boolean }} options native: running inside the Android app
 * @returns {null | { handled: true, answer: string, items?: string[], link?: {to: string, label: string}, kind: string }}
 */
export function answerGuide(input, { native = false } = {}) {
  // "saldoku" → "saldo", "transaksinya" → "transaksi"
  const text = normalizeText(input).replace(/\b(saldo|uang|duit|transaksi|catatan|tabungan|data|akun|riwayat|nama|tema)(ku|mu|nya)\b/g, "$1");
  if (!text) return null;
  const asks = ASK_RE.test(text);
  const guide = (kind, answer, items, link) => ({ handled: true, kind: `guide-${kind}`, answer, ...(items ? { items } : {}), ...(link ? { link } : {}) });

  // Emptying the balance / starting over
  if (RESET_RE.test(text) && (/\b(saldo|uang|duit|transaksi|catatan|data|riwayat|semua|seluruh|awal|nol|0)\b/.test(text))) {
    return guide(
      "reset",
      "Bisa! Saldo di SI-MAUNG adalah total pemasukan dikurangi pengeluaran dari semua catatanmu. Ada dua cara mengosongkannya di Pengaturan → Saldo & data:",
      [
        "Sesuaikan saldo: isi saldo sebenarnya (misalnya 0). MAUNG menambah satu transaksi “Penyesuaian saldo”, riwayatmu tetap utuh.",
        "Hapus semua transaksi: saldo jadi Rp0 dan seluruh riwayat transaksi terhapus permanen. Tujuan tabungan tidak ikut terhapus.",
      ],
      SETTINGS_SALDO
    );
  }

  // Balance does not match / set a starting balance
  if (ADJUST_RE.test(text)) {
    return guide(
      "adjust",
      "Kalau saldo di SI-MAUNG beda dengan uangmu yang sebenarnya, buka Pengaturan → Saldo & data, lalu isi “Saldo sebenarnya”. MAUNG menambah satu transaksi “Penyesuaian saldo” sebesar selisihnya, jadi saldonya langsung cocok tanpa menghapus riwayat.",
      ["Untuk saldo awal: catat sebagai pemasukan, misalnya “saldo awal dua juta”."],
      SETTINGS_SALDO
    );
  }

  if (/\bsaldo\b/.test(text) && /\b(minus|negatif|kurang dari nol)\b/.test(text)) {
    return guide(
      "negative",
      "Saldo minus berarti pengeluaran yang tercatat lebih besar dari pemasukannya. Biasanya karena uang yang sudah kamu punya sebelum memakai SI-MAUNG belum dicatat. Catat sebagai pemasukan (“saldo awal dua juta”), atau samakan lewat Pengaturan → Saldo & data.",
      null,
      SETTINGS_SALDO
    );
  }

  // Monthly budget — how to set it (the numbers themselves are answered by questions.js)
  if (/\b(anggaran|budget|bujet|jatah|limit|batas belanja|batas pengeluaran)\b/.test(text) && /\b(cara|caranya|atur|mengatur|set|setel|bikin|buat|membuat|ubah|mengubah|ganti|hapus|menghapus|tetapkan|menetapkan|pasang)\b/.test(text)) {
    return guide(
      "budget",
      "Buka Analitik → Anggaran, lalu ketuk “Atur anggaran”. Isi batas total per bulan, per kategori, atau keduanya. Kolom yang dikosongkan berarti tanpa batas.",
      [
        "“Isi dari rata-rata” mengisi angkanya dari pengeluaranmu 3 bulan terakhir.",
        "MAUNG memberi tahu saat anggaran 80% terpakai dan saat terlampaui, plus sisa per hari sampai akhir bulan.",
      ],
      { to: "/analytics#anggaran", label: "Buka Anggaran" }
    );
  }

  // Daily reminder (Android app)
  if (/\b(pengingat|reminder|notifikasi|ingatkan|diingatkan|alarm)\b/.test(text)) {
    return guide(
      "reminder",
      native
        ? "Buka Pengaturan → Pengingat harian, nyalakan “Ingatkan aku mencatat”, lalu pilih jamnya. Hari ketika kamu sudah mencatat, pengingatnya tidak muncul. Ketuk notifikasinya untuk langsung mencatat lewat suara."
        : "Pengingat harian ada di aplikasi Android SI-MAUNG: Pengaturan → Pengingat harian. Di website belum tersedia.",
      null,
      { to: "/settings", label: "Buka Pengaturan" }
    );
  }

  // Hiding the amounts on the first screen
  if (/\b(sembunyi|sembunyikan|menyembunyikan|tutupi|samarkan|privasi|privat|rahasia)\b/.test(text) && /\b(saldo|uang|duit|nominal|angka|jumlah)\b/.test(text)) {
    return guide("privacy", "Ketuk ikon mata di sebelah “Saldo tercatat” di Beranda. Saldo dan arus bulan ini tampil sebagai “Rp ••••••” sampai kamu ketuk lagi. Bisa juga lewat Pengaturan → Tampilan.", null, {
      to: "/dashboard",
      label: "Buka Beranda",
    });
  }

  // Repeated transactions
  if (/\b(rutin|berulang|sering|catat lagi|sama lagi|tiap hari|setiap hari)\b/.test(text) && TX_WORD_RE.test(text)) {
    return guide(
      "repeat",
      "Transaksi yang sering kamu catat dengan nominal yang sama (misalnya ongkos atau kopi) muncul di “Sering kamu catat” saat membuka jendela Catat. Sekali ketuk, formulirnya terisi untuk hari ini, tinggal simpan."
    );
  }

  // Microphone / voice input
  if (/\b(suara|mikrofon|microphone|mic|mik|ngomong|bicara|voice|rekam)\b/.test(text) && (asks || /\b(izin|ijin|permission|aktif|aktifkan|nyala|nyalakan|mati|ditolak)\b/.test(text))) {
    return guide(
      "voice",
      native
        ? "Ketuk tombol mikrofon oranye di tengah bawah, lalu ucapkan transaksinya, misalnya “beli kopi dua puluh lima ribu”. Saat pertama kali, Android meminta izin mikrofon: pilih “Izinkan”. Kalau dulu sempat ditolak, ketuk “Izinkan mikrofon” di jendela Catat dengan suara. MAUNG akan membukakan halaman izin SI-MAUNG, cukup nyalakan Mikrofon. Kalau pengenal suara di HP tidak bisa dipakai di latar, MAUNG otomatis membuka dialog suara bawaan Android (“Bicara sekarang”); bila masih gagal, ketuk “Buka izin pengenal suara” dan nyalakan Mikrofon untuk aplikasi Google."
        : "Ketuk tombol mikrofon oranye, lalu ucapkan transaksinya, misalnya “beli kopi dua puluh lima ribu”. Browser akan meminta izin mikrofon: pilih “Izinkan”. Pengenalan suara paling lancar di Chrome; di Firefox, ketik saja kalimatnya. Di HP Android, aplikasi SI-MAUNG memakai pengenal suara bawaan HP.",
      ["Kalau suara tidak tertangkap: bicara lebih dekat ke mikrofon dan pastikan internet menyala."]
    );
  }

  // Savings goals: create, deposit, withdraw, delete
  if (GOAL_WORD_RE.test(text) && (/\b(cara|caranya|bikin|buat|membuat|tambah|menambah|setor|menyetor|isi|mengisi|tarik|menarik|ambil|mengambil|hapus|menghapus|ubah|mengubah)\b/.test(text))) {
    return guide(
      "savings",
      "Tujuan tabungan ada di menu Tabungan:",
      [
        "Ketuk “Tujuan baru”, isi nama dan target, lalu simpan.",
        "Ketuk “Setor / tarik” di kartu tujuan untuk menambah atau mengambil dana.",
        "Ikon pensil untuk mengubah, ikon tempat sampah untuk menghapus tujuan.",
      ],
      { to: "/savings", label: "Buka Tabungan" }
    );
  }

  // Deleting or editing one transaction
  if (DELETE_RE.test(text) && TX_WORD_RE.test(text)) {
    return guide(
      "delete",
      "Buka Riwayat, cari transaksinya (bisa pakai kolom cari atau saringan), lalu ketuk ikon tempat sampah di baris itu dan pilih Hapus. Transaksi yang baru saja disimpan juga bisa dibatalkan langsung dari layar “Tercatat!”.",
      ["Mau mengosongkan semuanya sekaligus? Pakai Pengaturan → Saldo & data."],
      { to: "/transactions", label: "Buka Riwayat" }
    );
  }
  if (EDIT_RE.test(text) && TX_WORD_RE.test(text)) {
    return guide(
      "edit",
      "Buka Riwayat, lalu ketuk ikon pensil di baris transaksinya. Nominal, jenis, kategori, tanggal, dan keterangan bisa diubah, lalu simpan.",
      null,
      { to: "/transactions", label: "Buka Riwayat" }
    );
  }
  if (asks && RECORD_RE.test(text) && TX_WORD_RE.test(text)) {
    return guide(
      "record",
      "Ada tiga cara mencatat transaksi:",
      [
        "Suara: ketuk tombol mikrofon oranye, lalu ucapkan “beli bensin lima puluh ribu”.",
        "Ketik: tulis kalimat biasa di sini atau di jendela Catat, misalnya “gajian 3 juta”.",
        "Manual: pilih “Isi formulir manual” untuk mengisi nominal, kategori, dan tanggal sendiri.",
      ]
    );
  }

  // Finding records
  if (asks && /\b(cari|mencari|filter|saring|menyaring|riwayat|histori|history)\b/.test(text)) {
    return guide("history", "Semua transaksi ada di Riwayat. Pakai kolom cari untuk keterangan, dan saringan untuk jenis, kategori, atau rentang tanggal.", null, {
      to: "/transactions",
      label: "Buka Riwayat",
    });
  }
  if (asks && /\b(grafik|analitik|statistik|chart|diagram|laporan)\b/.test(text)) {
    return guide("analytics", "Grafik pemasukan, pengeluaran, dan kategori ada di halaman Analitik (di HP: menu Lainnya → Analitik).", null, { to: "/analytics", label: "Buka Analitik" });
  }

  // Account & display
  if (/\b(tema|mode gelap|dark mode|mode terang|light mode|gelap|terang)\b/.test(text) && (asks || /\b(ubah|ganti|pakai|aktifkan)\b/.test(text))) {
    return guide("theme", "Ketuk ikon matahari/bulan di kanan atas, atau buka Pengaturan → Tampilan → Tema warna.", null, { to: "/settings", label: "Buka Pengaturan" });
  }
  if (/\b(ganti|ubah|mengganti|mengubah|edit)\b.*\bnama\b/.test(text)) {
    return guide("name", "Buka Pengaturan → Profil, ubah Nama tampilan, lalu ketuk Simpan nama.", null, { to: "/settings", label: "Buka Pengaturan" });
  }
  if (/\b(kata sandi|password|sandi|pin)\b/.test(text)) {
    return guide(
      "password",
      /\b(lupa|hilang|reset)\b/.test(text)
        ? "Keluar dulu, lalu di halaman Masuk ketuk “Lupa kata sandi?”. Tautan untuk membuat kata sandi baru akan dikirim ke emailmu."
        : "Buka Pengaturan → Keamanan, isi kata sandi baru dua kali, lalu ketuk Ganti kata sandi.",
      null,
      { to: "/settings", label: "Buka Pengaturan" }
    );
  }
  if (/\b(logout|log out|sign out|signout)\b|\bkeluar (dari )?(akun|aplikasi)\b/.test(text)) {
    return guide("logout", "Buka Pengaturan, lalu ketuk “Keluar dari akun” di bagian Keamanan.", null, { to: "/settings", label: "Buka Pengaturan" });
  }
  if (/\b(hapus|menghapus|tutup|menutup)\b.*\bakun\b/.test(text)) {
    return guide(
      "account",
      "Menghapus akun belum bisa dilakukan dari dalam aplikasi. Yang bisa kamu lakukan sekarang: hapus semua transaksi di Pengaturan → Saldo & data, dan hapus tujuan tabungan satu per satu di halaman Tabungan.",
      null,
      SETTINGS_SALDO
    );
  }
  if (/\b(ekspor|export|excel|csv|spreadsheet|sheets|unduh data|download data|backup|cadangkan)\b/.test(text)) {
    return guide(
      "export",
      `Bisa! Di Riwayat, ketuk “Unduh CSV”: yang diunduh adalah transaksi sesuai saringan yang aktif. Semua transaksi sekaligus ada di Pengaturan → Saldo & data. Filenya bisa dibuka di Excel atau Google Sheets${native ? " dan tersimpan di folder Download/SI-MAUNG" : ""}.`,
      ["Ekspor PDF belum tersedia."],
      { to: "/transactions", label: "Buka Riwayat" }
    );
  }
  if (/\b(android|apk|aplikasi hp|aplikasi android|play store|playstore)\b/.test(text) || (asks && /\b(install|instal|pasang|download|unduh)\b/.test(text))) {
    return guide(
      "android",
      native
        ? "Kamu sudah memakai aplikasi Android SI-MAUNG. Pembaruan bisa dicek di Pengaturan → Aplikasi Android."
        : "SI-MAUNG ada aplikasi Androidnya! Buka si-maung.vercel.app di HP Android, ketuk “Unduh aplikasi Android (APK)”, lalu pasang. Masuk dengan akun yang sama, semua catatanmu ikut.",
      native ? null : ["Android akan meminta izin “instal aplikasi tidak dikenal” karena aplikasinya dipasang di luar Play Store."],
      { to: "/settings", label: native ? "Buka Pengaturan" : "Unduh di Pengaturan" }
    );
  }
  return null;
}
