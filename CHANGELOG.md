# Changelog — Origami UI Kit

Seluruh perubahan penting pada proyek **Origami UI Kit** dicatat dalam berkas ini.

## [1.1.1] — 2026-12-14

### Perbaikan Kritis & Kontras WCAG 2.1 AA
- **Masking Login Lintas Browser (Termasuk Firefox):** Menambahkan handler `beforeinput` / `input` / `copy` / `cut` pada input `[data-secret-field]` (`js/origami.js`) sehingga masking karakter `•` berjalan penuh di Firefox, Chromium, dan Safari tanpa `type="password"` (bebas pop-up *Save Password*) serta mereset tombol **Tampilkan/Sembunyikan** saat keluar halaman login.
- **Pratinjau Lembar Laporan A4 Mobile:** Mengganti `max-width: 100%` pada `.og-a4-sheet` (`css/06-print.css`) menjadi `width: 210mm; min-width: 680px` agar proporsi lembar A4 terjaga dan menggulir mulus di dalam `.og-a4-wrap` pada layar HP (`<= 760px`), disertai aturan cetak bersih untuk `.og-login`.
- **Kontras Permukaan Gelap & Indikator Aktif (WCAG SC 1.4.11):**
  - Menambahkan token `--og-dark-success`, `--og-dark-info`, `--og-dark-warning`, dan `--og-dark-danger` di `css/00-tokens.css` untuk border kiri `.og-toast--*` (`>= 4,5:1` di atas `--og-dark-surface`).
  - Memperbaiki kontras tombol utama di `.og-savebar` dan badge `Online` di `.og-profile-pop__banner` (`12,6:1`–`16,65:1`).
  - Memperbaiki kontras garis bawah tab aktif (`.og-tab[aria-selected="true"]::after`), indikator `bottom-nav`, dan tab aksen pita aktif pada tema `sumi`.
- **Aksesibilitas Keyboard & Interaksi:** Mengubah bar skor kinerja per unit menjadi tombol `<button type="button" class="og-hbar og-hbar--interactive">`, menghubungkan legenda donat interaktif (`.og-donut-leg`), menyembunyikan callout grafik pada `mouseleave`/`Escape`/ganti rentang, menyinkronkan notifikasi dua arah antara Popover dan Drawer, mereset `#docFileInput.value` setelah unggah, menyelaraskan tanggal modal agenda + badge sidebar kalender, serta meneruskan parameter `density` & `nav-style` di `gas/Code.gs` dan `gas/Index.html`.
- **Kelengkapan Standar Repositori:** Menambahkan `.gitattributes`, `.gitignore`, dan `.nojekyll`.

## [1.1.0] — 2026-12-14

### Perbaikan & Peningkatan Utama
- Mengganti `<input type="password">` pada layar Pratinjau Login dengan input teks bermasking visual + isolasi DOM `hidden inert` & `disabled` saat berpindah ke **Cek Dokumen**.
- Mempertahankan pita menu aktif 3D (`overflow: visible` pada `.og-sidebar__inner`), menjaga `.og-topbar` tetap `sticky` di semua mode, dan melengkapi interaktivitas 7 halaman demo.
- Menambahkan `CHANGELOG.md` dan `LICENSE` (MIT).

## [1.0.0] — 2026-12-11

### Rilis Awal
- Arsitektur 7 berkas CSS modular tanpa dependensi (`css/00-tokens.css` s.d. `css/06-print.css`), 5 tema setara token (`momiji`, `nila`, `sakura`, `sumi`, `washi`), 7 halaman demo, 11 dialog native, Lembar Laporan A4, template GAS (`gas/`), dan skrip audit (`tools/`).
