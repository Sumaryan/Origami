# Changelog — Origami UI Kit

Seluruh perubahan penting pada proyek **Origami UI Kit** dicatat dalam berkas ini.

## [1.1.2] — 2026-12-14

### Perbaikan Bug & Kualitas Antarmuka
- **Indikator Status Avatar Katalog (`B-01`):** Memisahkan teks inisial ke `<span id="katUserAvatarText">` agar titik status online hijau (`.og-avatar__status`) tetap utuh saat halaman dimuat maupun ketika profil pengguna disunting.
- **Tempel (`Ctrl+V` / Paste) Input PIN & Sandi Demo (`B-02`):** Menambahkan *handler* event `paste` khusus pada `[data-secret-field]` (`js/origami.js`) agar menempel teks dari papan klip bekerja penuh di Chrome, Edge, Safari, dan Firefox tanpa menyisipkan string kosong.
- **Tata Letak Footer Modal Sinkronisasi (`B-03`):** Menghapus `og-w-full` pada `#btnRunSync` di `#dlgSync` agar tombol **Tutup** dan **Mulai Sinkron** sejajar rapi dalam satu baris.
- **Perataan Legenda Donat Interaktif (`B-04`):** Menambahkan lebar penuh pada `.og-donut-wrap .og-legend--col` (`css/04-charts.css`) sehingga kolom persentase (`68%`, `24%`, `8%`) rata kanan vertikal.
- **Aksesibilitas Keyboard Drawer Notifikasi & Wadah Gulir (`B-05`, `B-09`):** Mengubah item notifikasi di `#dlgNotif` menjadi `<button type="button">` serta menambahkan `tabindex="0"` dan `role="region"` pada `.og-a4-wrap` dan tabel di `#dlgBesar`.
- **Reset Lengkap Cek Dokumen & *Callout* Grafik Sentuh (`B-06`, `B-07`):** Membersihkan `#docCloudUrl` dan status `.is-invalid` saat tombol **Reset** ditekan, serta menutup `.og-chart-tip` saat mengetuk area luar grafik pada layar sentuh.
- **Keseragaman Ukuran Tombol Ikon Topbar Mobile (`B-08`):** Menyeragamkan tombol Cari, Tampilan, dan Notifikasi pada layar `<= 760px` menjadi `32px × 32px`.

## [1.1.1] — 2026-12-14

### Perbaikan Kritis & Kontras WCAG 2.1 AA
- **Masking Login Lintas Browser (Termasuk Firefox):** Masking karakter `•` berbasis JS + CSS pada input `[data-secret-field]` tanpa `<input type="password">` (bebas pop-up *Save Password*) + reset tombol **Tampilkan/Sembunyikan** saat keluar halaman login.
- **Pratinjau Lembar Laporan A4 Mobile & Cetak:** Proporsi lembar A4 terjaga (`width: 210mm; min-width: 680px`) dan dapat digulir mulus di mobile, disertai aturan cetak bersih untuk `.og-login`.
- **Kontras Permukaan Gelap & Indikator Aktif (WCAG SC 1.4.11):** Penambahan token `--og-dark-success/info/warning/danger` untuk border kiri toast, perbaikan kontras tombol utama di `.og-savebar`, badge `Online` di banner profil, dan indikator aktif tab/bottom-nav (`102 pasangan × 5 tema = 510 pengujian lulus`).

## [1.1.0] — 2026-12-14

### Peningkatan Komponen & Interaktivitas
- Isolasi layar Pratinjau Login (`hidden inert` & `disabled`) saat berpindah ke **Cek Dokumen**.
- Pita menu aktif 3D (`overflow: visible` pada `.og-sidebar__inner`), topbar `sticky` di semua mode, serta interaktivitas penuh 7 halaman demo.

## [1.0.0] — 2026-12-11

### Rilis Awal
- Arsitektur 7 berkas CSS modular tanpa dependensi (`css/00-tokens.css` s.d. `css/06-print.css`), 5 tema setara token (`momiji`, `nila`, `sakura`, `sumi`, `washi`), 7 halaman demo, dialog native, Lembar Laporan A4, template GAS (`gas/`), dan skrip audit otomatis (`tools/`).
