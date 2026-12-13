# Origami UI Kit v1.1.2

UI Kit antarmuka web berbasis HTML5, CSS murni (*zero-dependency*), dan Vanilla JavaScript dengan estetika **lipatan kertas Origami** (lipatan sudut *dog-ear*, pita menu bertab aksen 3D, grafik bersegi/facet, dan sudut tegas), **5 palet tema terkalibrasi WCAG 2.1 AA & SC 1.4.11**, serta dukungan cetak laporan A4 dan integrasi **Google Apps Script (`HtmlService`)**.

## Fitur Utama

- **5 Tema Warna Terkalibrasi WCAG 2.1 AA:** `momiji` (bawaan), `nila`, `sakura`, `sumi` (mode gelap), dan `washi` (kertas krem hangat + sidebar arang), diverifikasi pada **102 pasangan warna × 5 tema = 510 pengujian** (`tools/audit-kontras.js`).
- **Mode Layout, Gaya Menu & Kerapatan Ganda:** Pengalih instan antara layout **Sasis Bingkai (`chassis`)** dan **Layar Penuh (`full`)**, gaya menu **Nomor (`ribbon`)** dan **Ikon (`wrap`)**, kerapatan **Nyaman (`comfortable`)** dan **Ringkas (`compact`)**, serta mode penyematan **`?embed=1`** untuk Google Sites.
- **7 Modul Workspace Interaktif (`index.html`):**
  - `01 / Dasbor Utama`: KPI *count-up*, grafik garis lipat dengan *callout* titik interaktif, donat bersegi dengan legenda interaktif, skor unit aksesibel keyboard, distribusi layanan, dan linimasa.
  - `02 / Cek Dokumen`: *Drag-and-drop*, kompresi gambar lokal via `<canvas>`, hitung sidik SHA-256 di peramban, mode **Dokumen Rahasia / Terbatas**, manajemen lampiran + *Urungkan (Undo)*, dan pratinjau lembar dengan *zoom* & rotasi.
  - `03 / Kalender & Jadwal`: Navigasi antar-bulan, filter kategori, 3 mode tampilan (*Bulan*, *Agenda 7 Hari*, *Daftar*), kalender seluler dengan titik indikator warna, *Range Picker*, serta tambah/hapus agenda nyata + *Undo*.
  - `04 / Data & Formulir`: Tabel responsif + kartu seluler, pengurutan desktop & seluler, paginasi aktif, *drawer* detail dinamis, aksi massal + *Undo*, *Stepper* 3 langkah nyata, *tagbox*, dan *Sticky Save Bar*.
  - `05 / Grafik & Token`: Grafik garis 6 seri (pola garis + 6 bentuk marker), batang vertikal/horizontal berkelompok & bertumpuk, *semi-gauge* bersegi, *sparkline*, *heatmap* 16 pekan, matriks kehadiran `10 × 31`, dan tabel audit kontras otomatis.
  - `06 / Katalog UI Kit & Lembar Laporan A4`: Koleksi lengkap komponen Origami + pratinjau & cetak terisolasi kertas A4 (`portrait`/`landscape`), salin TSV, dan unduh CSV UTF-8 BOM.
  - `07 / Dokumentasi & Pratinjau Login`: Referensi API `window.OG`, panduan GAS, dan layar login 2-tab bermasking aman lintas browser (bebas pop-up *Save Password*).
- **Siap Produksi & Iframe GAS:** Tanpa *bundler/framework*, dilengkapi *fallback* `localStorage` (`OG.storage`), papan klip (`OG.copy`), dan adapter `google.script.run` dengan *timeout* 15 detik (`OG.fetch`).

## Struktur Berkas

```text
index.html                  # Aplikasi workspace & katalog UI kit lengkap (7 modul + login)
CHANGELOG.md                # Catatan riwayat perubahan tiap versi
LICENSE                     # Lisensi MIT
README.md                   # Dokumentasi utama repositori
.gitattributes              # Penyeragaman akhir baris LF lintas sistem operasi
.gitignore                  # Pengecualian berkas sementara & arsip ZIP
.nojekyll                   # Penayangan langsung tanpa proses Jekyll di GitHub Pages
css/
├── 00-tokens.css           # Variabel warna, spasi, z-index, tipografi & 5 tema
├── 01-base.css             # Reset, fokus keyboard, utilitas grid & forced-colors
├── 02-layout.css           # Bingkai sasis/full, sidebar pita 3D, topbar sticky & login
├── 03-components.css       # Kartu lipat, tombol, badge, formulir, tabel, popover & kalender
├── 04-charts.css           # Visualisasi data CSS/SVG bersegi & matriks kehadiran
├── 05-overlays.css         # Dialog native <dialog>, drawer, sheet, palette & toast
└── 06-print.css            # Pratinjau lembar A4 & aturan cetak @media print terisolasi
js/
└── origami.js              # Logika interaksi Vanilla JS (zero-dependency, window.OG)
gas/
├── Code.gs                 # Backend contoh Google Apps Script (doGet, include, endpoint)
├── Index.html              # Template siap pakai Google Apps Script HtmlService
└── PANDUAN-GAS.md          # Panduan integrasi & pemecahan masalah iframe GAS
tools/
├── audit-html.js           # Audit statis HTML, GAS Index, CSS, JS, dan bebas BOM
└── audit-kontras.js        # Audit rasio kontras WCAG 2.1 AA & SC 1.4.11 (510 uji)
```

## Cara Penggunaan

### 1. Menjalankan Secara Lokal

Ekstrak folder proyek dan buka langsung `index.html` di peramban modern, atau jalankan lewat *Live Server* (VS Code).

### 2. Mengatur Tema, Layout & Kerapatan Bawaan

Ubah atribut pada tag `<html>`:

```html
<html lang="id" data-theme="momiji" data-layout="chassis" data-density="comfortable" data-nav-style="ribbon">
```

- `data-theme`: `momiji` | `nila` | `sakura` | `sumi` | `washi`
- `data-layout`: `chassis` | `full`
- `data-density`: `comfortable` | `compact`
- `data-nav-style`: `ribbon` | `wrap`

### 3. Integrasi Google Apps Script (`HtmlService`)

1. Salin isi `gas/Code.gs` ke berkas `Code.gs` di editor Apps Script.
2. Salin isi `css/00-tokens.css` ke berkas `Tema.html` (dibungkus `<style>...</style>`).
3. Salin isi `css/01-base.css` sampai `css/06-print.css` ke berkas `Gaya.html` (dibungkus `<style>...</style>`).
4. Salin isi `js/origami.js` ke berkas `Skrip.html` (dibungkus `<script>...</script>`).
5. Panggil menggunakan `<?!= include('Tema'); ?>`, `<?!= include('Gaya'); ?>`, dan `<?!= include('Skrip'); ?>` pada `Index.html`. Lihat rincian lengkap di `gas/PANDUAN-GAS.md`.

### 4. Menjalankan Audit Mandiri

```bash
node tools/audit-kontras.js
node tools/audit-html.js
node --check js/origami.js
```

## Pintasan Keyboard

| Pintasan | Fungsi |
|---|---|
| `Ctrl + K` | Buka Command Palette |
| `←` / `→` | Navigasi tab atau titik grafik aktif |
| `?` | Tampilkan daftar pintasan |
| `Esc` | Tutup popover, laci menu, *callout* grafik, atau dialog |

## Riwayat Perubahan

Lihat [CHANGELOG.md](CHANGELOG.md) untuk rincian pembaruan versi `v1.1.2`.

## Lisensi

Dirilis di bawah lisensi [MIT](LICENSE).
