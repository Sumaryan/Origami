# Origami UI Kit v1.1.1

UI kit HTML & CSS murni bertema **Origami** (lipatan kertas sudut kanan atas, pita menu bertab aksen, grafik bersegi/facet, dan sudut tegas) tanpa framework dan tanpa *build tool*. Siap dipakai di proyek web standar maupun **Google Apps Script (`HtmlService`)**.

## Pembaruan Utama di v1.1.1

- **Bebas Pop-up *Save Password* Lintas Browser (Termasuk Firefox):** Masking karakter `•` berbasis JS + CSS pada input sensitif (`[data-secret-field]`) + isolasi `inert`/`disabled` saat keluar dari halaman login sehingga aman di Chrome, Edge, Safari, maupun Firefox.
- **Kontras WCAG 2.1 AA & SC 1.4.11 Teruji Penuh:** 100+ pasangan token dan komponen diuji di seluruh 5 tema, termasuk komponen di atas permukaan gelap (`--og-dark-surface`), indikator tab aktif, dan cetak dari mode gelap (`sumi`).
- **Tampilan Mobile & Cetak A4 Presisi:** Topbar adaptif hingga `320px`, indikator titik kalender seluler, pratinjau Lembar Laporan A4 proporsional yang dapat digulir, dan pita menu aktif 3D yang tetap utuh.
- **Interaktivitas Lengkap di Seluruh 7 Halaman:** Callout titik grafik + legenda donat interaktif & *count-up* KPI pada Dasbor; mode Rahasia, kompresi gambar lokal `<canvas>`, dan manajemen lampiran + *Undo* pada Cek Dokumen; navigasi antar-bulan, filter kategori, 3 mode tampilan, & tambah/hapus agenda pada Kalender; drawer detail dinamis, paginasi aktif, pengurutan kolom + mobile sort, & stepper nyata pada Data & Formulir; serta popover Profil & Pusat Notifikasi yang tersinkron dua arah.

## Struktur Berkas

| Berkas | Fungsi |
|---|---|
| `.gitattributes`, `.gitignore`, `.nojekyll` | Konfigurasi akhir baris LF Git, pengecualian arsip, dan GitHub Pages |
| `CHANGELOG.md` | Catatan riwayat perubahan versi (`v1.0.0` → `v1.1.1`) |
| `LICENSE` | Lisensi sumber terbuka MIT |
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

## Menjalankan Audit Mandiri

Dari dalam direktori proyek (`origami-ui-kit-v1.1.1`):

```bash
node tools/audit-kontras.js
node tools/audit-html.js
node --check js/origami.js
```
