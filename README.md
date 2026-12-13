# Origami UI Kit v1.1

UI kit HTML & CSS murni bertema **Origami** (lipatan kertas sudut kanan atas, pita menu bertab aksen, grafik bersegi/facet, dan sudut tegas) tanpa framework dan tanpa *build tool*. Siap dipakai di proyek web standar maupun **Google Apps Script (`HtmlService`)**.

## Pembaruan Utama di v1.1

- **Bebas Pop-up *Save Password* Browser:** Perbaikan menyeluruh pada layar Pratinjau Login (masking input visual non-kredensial + isolasi `inert`/`disabled` saat tidak aktif) sehingga peramban tidak lagi memunculkan dialog simpan sandi saat pengguna berpindah ke **Cek Dokumen**.
- **Topbar & Sidebar Presisi:** Topbar tetap menempel (*sticky*) di semua mode (`chassis`, `full`, `?embed=1`) dan tinggi sidebar menyatu penuh ke tepi bawah viewport tanpa celah.
- **Interaktivitas Lengkap di Seluruh 7 Halaman:** Callout titik grafik & *count-up* KPI pada Dasbor; mode Rahasia, kompresi gambar lokal `<canvas>`, dan manajemen lampiran + *Undo* pada Cek Dokumen; navigasi antar-bulan, filter kategori, 3 mode tampilan, & tambah/hapus agenda pada Kalender; drawer detail dinamis, paginasi aktif, pengurutan kolom + mobile sort, & stepper nyata pada Data & Formulir; serta popover Profil & Pusat Notifikasi pada topbar.
- **Audit WCAG 2.1 AA & Cetak Mode Gelap:** Cakupan 90+ pasangan warna per tema di `tools/audit-kontras.js` serta penyesuaian palet grafik & heatmap pada `@media print`.

## Struktur Berkas

| Berkas | Fungsi |
|---|---|
| `index.html` | Demo interaktif lengkap: shell, 7 halaman, layar login 2-tab, dan 12 dialog |
| `css/00-tokens.css` | Variabel `:root` (`--og-*`), 5 tema warna, 2 layout, 2 kerapatan |
| `css/01-base.css` | Reset, tipografi, fokus keyboard, dan kelas utilitas |
| `css/02-layout.css` | Bingkai sasis/layar penuh, sidebar pita, topbar, grid 12 kolom, login, bottom-nav |
| `css/03-components.css` | Kartu lipat, tombol, badge, alert, formulir, tabel, tab, akordeon, popover, dokumen, kalender |
| `css/04-charts.css` | Grafik garis lipat, callout titik, 6 seri, donat facet, gauge, batang, sparkline, heatmap, matriks |
| `css/05-overlays.css` | Dialog native `<dialog>`, drawer, bottom sheet, command palette, chat, toast |
| `css/06-print.css` | Pratinjau lembar A4 dan isolasi `@media print` |
| `js/origami.js` | JavaScript vanilla modular (tema, router, dialog, toast, tabel, kalender, dokumen, A4/CSV) |
| `gas/` | Template `Code.gs`, `Index.html`, dan `PANDUAN-GAS.md` untuk Google Apps Script |
| `tools/` | Skrip audit Node: `audit-kontras.js` (WCAG AA) dan `audit-html.js` (HTML/CSS statis) |

## Kustomisasi Cepat

Ubah atribut pada tag `<html>` atau klik tombol **Tampilan** di topbar:

- **Tema (`data-theme`)**: `momiji` (bawaan), `nila`, `sakura`, `sumi` (mode gelap), `washi` (kertas krem hangat & sidebar arang).
- **Layout (`data-layout`)**: `chassis` (sasis berbingkai, maks. 1480px) atau `full` (layar penuh).
- **Kerapatan (`data-density`)**: `comfortable` (nyaman) atau `compact` (ringkas).
- **Gaya Menu (`data-nav-style`)**: `ribbon` (menu bernomor, bawaan) atau `wrap` (menu berikon).
- **Mode Embed Google Sites (`?embed=1`)**: memaksa tampilan penuh tanpa bingkai luar dan menampilkan tombol **Buka Penuh** ke tab baru.

## Menjalankan Audit Mandiri

Dari dalam direktori proyek (`origami-ui-kit-v1.1`):

```bash
node tools/audit-kontras.js
node tools/audit-html.js
node --check js/origami.js
```
