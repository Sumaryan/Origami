# Panduan Memasang Origami UI Kit v1.1 di Google Apps Script (`HtmlService`)

Origami UI Kit dirancang dari awal agar bebas *build tool* dan berjalan mulus di dalam iframe `HtmlService` Google Apps Script.

## 1. Siapkan Berkas di Editor Apps Script

Buat 5 berkas di proyek Apps Script Anda:

1. **`Code.gs`** — salin isi dari `gas/Code.gs`.
2. **`Index.html`** — salin isi dari `gas/Index.html` (atau potong bagian halaman yang Anda perlukan dari `index.html`).
3. **`Tema.html`** — bungkus isi `css/00-tokens.css` di dalam tag `<style>...</style>`.
4. **`Gaya.html`** — bungkus isi `css/01-base.css` sampai `css/06-print.css` secara berurutan di dalam satu tag `<style>...</style>`.
5. **`Skrip.html`** — bungkus isi `js/origami.js` di dalam tag `<script>...</script>`.

## 2. Catatan Penting untuk Lingkungan `HtmlService`

- **Layout bawaan**: untuk aplikasi yang tertanam di iframe Web App, gunakan `data-layout="full"` agar ruang layar maksimal, atau `data-layout="chassis"` bila ingin tampilan berbingkai.
- **Penyimpanan preferensi**: `origami.js` sudah membungkus akses `localStorage` dengan `try/catch` + cadangan memori (`OG.storage`), sehingga tidak akan galat ketika iframe memblokir penyimpanan lokal.
- **Pemanggilan backend (`OG.fetch`)**: gunakan `OG.fetch('namaFungsiServer', arg1, ...)` untuk memanggil fungsi di `Code.gs` dengan dukungan `Promise`, *timeout* 15 detik otomatis, dan *mock* otomatis (`OG.mocks`) saat diuji secara lokal di luar Apps Script.
- **Parameter URL & keamanan**: Anda dapat membuka Web App dengan `?theme=washi&layout=chassis` (mendukung 5 tema: `momiji`, `nila`, `sakura`, `sumi`, `washi`). `Code.gs` memvalidasi nilai `theme` dan `layout` terhadap daftar aman (*whitelist*) serta menandai parameter URL eksplisit (`data-theme-url` / `data-layout-url`).
- **Mode embed Google Sites (`?embed=1`)**: tambahkan `?embed=1` saat menyematkan aplikasi di iframe Google Sites untuk otomatis mengaktifkan layout layar penuh tanpa bingkai dan menampilkan tombol **Buka Penuh** di topbar.

## 3. Pemecahan Masalah Umum (GAS & Iframe)

1. **`localStorage` ditolak (`SecurityError`):** Jangan panggil `localStorage` langsung; selalu gunakan `OG.storage.get()` / `OG.storage.set()`.
2. **Salin ke papan klip gagal di dalam `<dialog>` atau iframe:** Gunakan `OG.copy(teks, pesanToast)` yang otomatis memakai *fallback* `textarea` + `document.execCommand('copy')`.
3. **Permintaan `google.script.run` menggantung:** Bungkus dengan `OG.fetch()` agar otomatis dibatalkan setelah 15 detik dan menampilkan pesan galat yang jelas.
4. **Halaman gagal disematkan di Google Sites:** Pastikan `Code.gs` memanggil `.setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)` dan URL disematkan dengan `?embed=1`.

## 4. Publikasi Web App

1. Klik **Deploy → New deployment → Web app**.
2. Pilih **Execute as: Me** dan atur akses sesuai kebutuhan tim.
3. Buka URL Web App yang dihasilkan dan uji tombol **Muat Ringkasan Server**.
