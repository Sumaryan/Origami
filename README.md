# Origami UI Kit v1.0

UI kit HTML & CSS murni bertema **Origami** (lipatan kertas sudut kanan atas, pita menu bertab aksen, grafik bersegi/facet, dan sudut tegas) tanpa framework dan tanpa *build tool*. Siap dipakai di proyek web standar maupun **Google Apps Script (`HtmlService`)**.

## Struktur Berkas

| Berkas | Fungsi |
|---|---|
| `index.html` | Demo interaktif lengkap: shell, 7 halaman, layar login, dan 11 dialog |
| `css/00-tokens.css` | Variabel `:root` (`--og-*`), 5 tema warna, 2 layout, 2 kerapatan |
| `css/01-base.css` | Reset, tipografi, fokus keyboard, dan kelas utilitas |
| `css/02-layout.css` | Bingkai sasis/layar penuh, sidebar pita, topbar, grid 12 kolom, login, bottom-nav |
| `css/03-components.css` | Kartu lipat, tombol, badge, alert, formulir, tabel, tab, akordeon, dokumen, kalender |
| `css/04-charts.css` | Grafik garis lipat, 6 seri, donat facet, gauge, batang, sparkline, heatmap, matriks |
| `css/05-overlays.css` | Dialog native `<dialog>`, drawer, bottom sheet, command palette, chat, toast |
| `css/06-print.css` | Pratinjau lembar A4 dan isolasi `@media print` |
| `js/origami.js` | JavaScript vanilla seperlunya (tema, router, dialog, toast, tabel, kalender, A4/CSV) |
| `gas/` | Template `Code.gs`, `Index.html`, dan `PANDUAN-GAS.md` untuk Google Apps Script |
| `tools/` | Skrip audit Node: `audit-kontras.js` (WCAG AA) dan `audit-html.js` (HTML/CSS statis) |

## Kustomisasi Cepat

Ubah atribut pada tag `<html>` atau klik tombol **Tampilan** di topbar:

- **Tema (`data-theme`)**: `momiji` (bawaan), `nila`, `sakura`, `sumi` (mode gelap), `washi` (kertas krem hangat & sidebar arang).
- **Layout (`data-layout`)**: `chassis` (sasis berbingkai, maks. 1480px) atau `full` (layar penuh).
- **Kerapatan (`data-density`)**: `comfortable` (nyaman) atau `compact` (ringkas).
- **Gaya Menu (`data-nav-style`)**: `ribbon` (pita runcing bawaan) atau `wrap` (pita bungkus 3D).
- **Mode Embed Google Sites (`?embed=1`)**: memaksa tampilan penuh tanpa bingkai luar dan menampilkan tombol **Buka Penuh** ke tab baru.

## Menjalankan Audit Mandiri

Dari dalam direktori proyek (`Origami UI Kit`):

```bash
node tools/audit-kontras.js
node tools/audit-html.js
node --check js/origami.js
```

Jika dijalankan dari direktori induk (mis. satu tingkat di atas folder proyek):

```bash
node "Origami UI Kit/tools/audit-kontras.js"
node "Origami UI Kit/tools/audit-html.js"
node --check "Origami UI Kit/js/origami.js"
```
