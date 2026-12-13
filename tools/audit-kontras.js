#!/usr/bin/env node
/* ============================================================================
   audit-kontras.js — Hitung rasio kontras WCAG 2.1 semua pasangan token per tema.
   Pakai:  node tools/audit-kontras.js          (tabel teks)
           node tools/audit-kontras.js --html   (baris <tr> untuk halaman)
   Exit code 1 bila ada pasangan yang gagal.
   ============================================================================ */
const fs = require('fs');
const path = require('path');

const css = fs.readFileSync(path.join(__dirname, '..', 'css', '00-tokens.css'), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '');

function blokTema(nama) {
  const re = new RegExp('(?:^|\\})\\s*(?::root\\s*,\\s*)?\\[data-theme="' + nama + '"\\]\\s*\\{([\\s\\S]*?)\\n\\}', 'm');
  const m = css.match(re);
  if (!m) throw new Error('Blok tema tidak ditemukan: ' + nama);
  const peta = {};
  m[1].replace(/--og-([a-z0-9-]+)\s*:\s*([^;]+);/g, (_, k, v) => { peta[k] = v.trim(); });
  return peta;
}

const TEMA = ['momiji', 'nila', 'sakura', 'sumi', 'washi'];
const LABEL_TEMA = { momiji: 'Momiji', nila: 'Nila', sakura: 'Sakura', sumi: 'Sumi', washi: 'Washi' };
const dasar = blokTema('momiji');

function resolve(peta, nama) {
  if (nama[0] === '#') return nama;
  let v = peta[nama] !== undefined ? peta[nama] : dasar[nama];
  const ref = v && v.match(/^var\(--og-([a-z0-9-]+)\)$/);
  if (ref) return resolve(peta, ref[1]);
  return v;
}

function hex2rgb(h) {
  h = h.replace('#', '');
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
}
function rgb2hex(rgb) {
  return '#' + rgb.map(x => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('');
}
function campurPutih(hex, alpha) {
  const [r, g, b] = hex2rgb(hex);
  return rgb2hex([r * (1 - alpha) + 255 * alpha, g * (1 - alpha) + 255 * alpha, b * (1 - alpha) + 255 * alpha]);
}
function campurHitam(hex, alpha) {
  const [r, g, b] = hex2rgb(hex);
  return rgb2hex([r * (1 - alpha), g * (1 - alpha), b * (1 - alpha)]);
}
function lum(h) {
  const [r, g, b] = hex2rgb(h).map(c => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function rasio(a, b) {
  const la = lum(a), lb = lum(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

const T = 4.5, N = 3.0;
const pasangan = [];
const add = (fg, bg, min, ket, opsi) => pasangan.push({ fg, bg, min, ket, ...(opsi || {}) });

/* Pasangan teks (>= 4,5:1) */
[['ink', 'paper'], ['ink', 'sheet'], ['ink', 'sheet-2'], ['ink', 'field-bg'], ['ink', 'primary-soft'],
 ['ink-2', 'sheet'], ['ink-2', 'paper'], ['ink-2', 'sheet-2'], ['ink-2', 'primary-soft'], ['ink-2', 'danger-soft'],
 ['ink-3', 'field-bg'], ['ink-3', 'sheet'], ['ink-3', 'paper'], ['ink-3', 'sheet-2'],
 ['primary-ink', 'sheet'], ['primary-ink', 'primary-soft'], ['primary-ink', 'sheet-2'], ['accent-ink', 'sheet'], ['accent-ink', 'accent-soft'],
 ['on-primary', 'primary'], ['on-primary', 'primary-strong'], ['on-accent', 'accent-strong'], ['on-danger', 'danger-strong'],
 ['violet-ink', 'violet-soft'], ['violet-ink', 'sheet'], ['on-violet', 'violet'],
 ['success-ink', 'success-soft'], ['warning-ink', 'warning-soft'], ['danger-ink', 'danger-soft'], ['info-ink', 'info-soft'], ['info-soft', 'info-ink'],
 ['st-hadir-ink', 'st-hadir-bg'], ['st-izin-ink', 'st-izin-bg'], ['st-sakit-ink', 'st-sakit-bg'], ['st-alpa-ink', 'st-alpa-bg'], ['st-libur-ink', 'st-libur-bg'],
 ['side-ink', 'side-bg'], ['side-ink-2', 'side-bg'], ['side-ink', 'side-hover'], ['side-ink-2', 'side-hover'],
 ['on-ribbon', 'ribbon-bg'], ['on-dark', 'dark-surface'], ['dark-surface', 'on-dark']
].forEach(([f, b]) => add(f, b, T, 'Teks'));

/* Warna cetak fisik (#11161A di atas #FFFFFF) */
add('#11161A', '#FFFFFF', T, 'Teks', { label: '<code>#11161A</code> / <code>#FFFFFF</code> (Cetak)' });

/* Pasangan non-teks: batas, fokus, tombol berisi, toast gelap, trek bar & seri grafik (>= 3,0:1) */
[['control-border', 'sheet'], ['control-border', 'sheet-2'], ['control-border', 'field-bg'], ['control-border', 'paper'],
 ['focus', 'sheet'], ['focus', 'paper'], ['focus', 'field-bg'], ['focus-dark', 'dark-surface'],
 ['primary', 'sheet'], ['primary', 'sheet-2'], ['primary', 'paper'], ['primary', 'paper-2'], ['primary', 'primary-soft'],
 ['accent', 'sheet'], ['accent-strong', 'sheet'], ['accent-strong', 'sheet-2'], ['accent-strong', 'paper'], ['accent-strong', 'paper-2'],
 ['danger', 'sheet'], ['danger-strong', 'sheet'], ['danger-strong', 'sheet-2'], ['danger-strong', 'paper'],
 ['violet', 'sheet'], ['violet', 'paper-2'],
 ['warning', 'sheet'], ['warning', 'line'], ['warning', 'paper-2'], ['success', 'sheet'], ['info', 'sheet'],
 ['dark-success', 'dark-surface'], ['dark-info', 'dark-surface'], ['dark-warning', 'dark-surface'], ['dark-danger', 'dark-surface'],
 ['on-dark', 'dark-surface'], ['sheet', 'ribbon-bg'],
 ['ribbon-bg', 'side-bg'], ['ribbon-bg', 'paper'],
 ['c1', 'sheet'], ['c2', 'sheet'], ['c3', 'sheet'], ['c4', 'sheet'], ['c5', 'sheet'], ['c6', 'sheet'],
 ['c1', 'paper-2'], ['c2', 'paper-2'], ['c3', 'paper-2']
].forEach(([f, b]) => add(f, b, N, 'Non-teks'));

/* Fokus aktif di sidebar: --og-focus-dark pada sidebar gelap (sumi, washi), --og-focus pada sidebar terang */
['side-bg', 'side-hover'].forEach(sb => {
  add('focus', sb, N, 'Non-teks', {
    fgByTheme: { sumi: 'focus-dark', washi: 'focus-dark' },
    label: 'Fokus sidebar aktif / <code>--og-' + sb + '</code>'
  });
});

/* Logo utama sidebar di atas --og-side-bg (gading --og-side-ink di Washi, --og-primary di tema lain) */
add('primary', 'side-bg', N, 'Non-teks', {
  fgByTheme: { washi: 'side-ink' },
  label: 'Logo sidebar / <code>--og-side-bg</code>'
});

/* Centang stepper selesai (--og-sheet di atas --og-success) */
add('sheet', 'success', N, 'Non-teks', { label: 'Centang stepper / <code>--og-success</code>' });

/* Simulasi separuh atas bar warning 2-nada (+7% putih di atas --og-warning terhadap --og-line & --og-paper-2) */
['line', 'paper-2'].forEach(bgTok => {
  add('warning', bgTok, N, 'Non-teks', {
    blendWhite: 0.07,
    label: '<code>--og-warning</code> (+7% lipatan) / <code>--og-' + bgTok + '</code>'
  });
});

/* Simulasi faset donat (+6% putih & +14% hitam di atas --og-c1..c3 terhadap --og-sheet) */
['c1', 'c2', 'c3'].forEach(c => {
  add(c, 'sheet', N, 'Non-teks', {
    blendWhite: 0.06,
    label: '<code>--og-' + c + '</code> (+6% putih) / <code>--og-sheet</code>'
  });
  add(c, 'sheet', N, 'Non-teks', {
    blendBlack: 0.14,
    label: '<code>--og-' + c + '</code> (+14% hitam) / <code>--og-sheet</code>'
  });
});

const html = process.argv.includes('--html');
let gagal = 0;
const hasil = {};
TEMA.forEach(t => {
  const peta = t === 'momiji' ? dasar : blokTema(t);
  hasil[t] = pasangan.map(p => {
    const fgKey = (p.fgByTheme && p.fgByTheme[t]) || p.fg;
    let fg = resolve(peta, fgKey), bg = resolve(peta, p.bg);
    if (!fg || !bg || fg[0] !== '#' || bg[0] !== '#') return { ...p, err: 'token tidak terbaca (' + fgKey + '/' + p.bg + ')' };
    if (p.blendWhite) fg = campurPutih(fg, p.blendWhite);
    if (p.blendBlack) fg = campurHitam(fg, p.blendBlack);
    const r = rasio(fg, bg);
    return { ...p, fg: fgKey, fg_hex: fg, bg_hex: bg, r, ok: r >= p.min };
  });
});

const fmtId = n => n.toFixed(2).replace('.', ',');

if (html) {
  pasangan.forEach((p, i) => {
    const sel = TEMA.map(t => {
      const h = hasil[t][i];
      return '<td data-label="' + LABEL_TEMA[t] + '">' + (h.ok ? fmtId(h.r) + ':1' : 'GAGAL ' + (h.r ? fmtId(h.r) : '')) + '</td>';
    }).join('');
    const lbl = p.label || ('<code>--og-' + p.fg + '</code> / <code>--og-' + p.bg + '</code>');
    console.log('<tr><th scope="row" data-label="Pasangan">' + lbl + '</th><td data-label="Jenis">' + p.ket + ' ≥ ' + p.min.toString().replace('.', ',') + '</td>' + sel + '</tr>');
  });
  process.exit(0);
}

TEMA.forEach(t => {
  console.log('\n== Tema ' + t + ' ==');
  hasil[t].forEach(h => {
    if (h.err) { gagal++; console.log('  ERROR  ' + h.err); return; }
    if (!h.ok) { gagal++; console.log('  GAGAL  ' + h.fg.padEnd(15) + ' di atas ' + h.bg.padEnd(15) + h.r.toFixed(2) + ' < ' + h.min + '  (' + h.fg_hex + ' / ' + h.bg_hex + ')'); }
  });
  const min = Math.min(...hasil[t].filter(h => h.r).map(h => h.r));
  console.log('  ' + hasil[t].length + ' pasangan, rasio terendah ' + min.toFixed(2));
});
console.log('\nTotal gagal: ' + gagal);
process.exit(gagal ? 1 : 0);
