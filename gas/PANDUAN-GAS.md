# Panduan Memasang Origami UI Kit di Google Apps Script (`HtmlService`)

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
- **Penyimpanan preferensi**: `origami.js` sudah membungkus akses `localStorage` dengan `try/catch` + cadangan memori, sehingga tidak akan galat ketika iframe memblokir penyimpanan lokal.
- **Parameter URL & keamanan**: Anda dapat membuka Web App dengan `?theme=washi&layout=chassis` (mendukung 5 tema: `momiji`, `nila`, `sakura`, `sumi`, `washi`). `Code.gs` memvalidasi nilai `theme` dan `layout` terhadap daftar aman (*whitelist*) serta menandai parameter URL eksplisit (`data-theme-url` / `data-layout-url`) sehingga preferensi tersimpan pengguna tetap bertahan saat halaman dimuat ulang tanpa parameter URL.
- **Mode embed Google Sites (`?embed=1`)**: tambahkan `?embed=1` saat menyematkan aplikasi di iframe Google Sites untuk otomatis mengaktifkan layout layar penuh tanpa bingkai dan menampilkan tombol **Buka Penuh** di topbar.

## 3. Publikasi Web App

1. Klik **Deploy → New deployment → Web app**.
2. Pilih **Execute as: Me** dan atur akses sesuai kebutuhan tim.
3. Buka URL Web App yang dihasilkan dan uji tombol **Muat Ringkasan Server**.
