#!/usr/bin/env node
/* ============================================================================
   audit-html.js — Audit statis menyeluruh HTML, GAS Index, CSS, JS, dan BOM (v1.1.1)
   Pakai: node tools/audit-html.js
   Exit code 1 bila ditemukan 1 galat saja.
   ============================================================================ */
const fs = require('fs');
const path = require('path');

const rootDir = path.join(__dirname, '..');
const cssDir = path.join(rootDir, 'css');
const indexHtmlPath = path.join(rootDir, 'index.html');
const gasHtmlPath = path.join(rootDir, 'gas', 'Index.html');
const jsPath = path.join(rootDir, 'js', 'origami.js');

const galat = [];
const peringatan = [];
const tambah = msg => galat.push(msg);

/* 1. Cek bebas UTF-8 BOM pada seluruh berkas teks di proyek */
function kumpulBerkas(dir, list = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) kumpulBerkas(p, list);
    else if (/\.(html|css|js|gs|md)$/i.test(ent.name)) list.push(p);
  }
  return list;
}
for (const f of kumpulBerkas(rootDir)) {
  const buf = fs.readFileSync(f);
  if (buf.length >= 3 && buf[0] === 0xEF && buf[1] === 0xBB && buf[2] === 0xBF) {
    tambah('BOM terdeteksi di ' + path.relative(rootDir, f));
  }
}

/* 2. Audit CSS: kurung seimbang, kesetaraan token tema, var() terdefinisi, 0 hex di 01..05 */
const cssFiles = fs.readdirSync(cssDir).filter(f => f.endsWith('.css')).sort();
let semuaCss = '';
const definisiToken = new Set();

for (const f of cssFiles) {
  const raw = fs.readFileSync(path.join(cssDir, f), 'utf8');
  const bersih = raw.replace(/\/\*[\s\S]*?\*\//g, '');
  semuaCss += '\n' + bersih;

  const buka = (bersih.match(/\{/g) || []).length;
  const tutup = (bersih.match(/\}/g) || []).length;
  if (buka !== tutup) tambah(`Kurung CSS tidak seimbang di css/${f} ({=${buka}, }=${tutup})`);

  let m;
  const reDef = /(--og-[a-z0-9-]+)\s*:/g;
  while ((m = reDef.exec(bersih))) definisiToken.add(m[1]);

  if (/^0[1-5]-/.test(f)) {
    const hexes = bersih.match(/#[0-9a-fA-F]{3,8}\b/g);
    if (hexes) tambah(`Hex mentah ditemukan di css/${f}: ${[...new Set(hexes)].join(', ')}`);
  }
}

/* Kesetaraan token antar 5 tema di 00-tokens.css */
const tokensCss = fs.readFileSync(path.join(cssDir, '00-tokens.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const temaNama = ['momiji', 'nila', 'sakura', 'sumi', 'washi'];
const petaTema = {};
for (const t of temaNama) {
  const re = new RegExp('(?:^|\\})\\s*(?::root\\s*,\\s*)?\\[data-theme="' + t + '"\\]\\s*\\{([\\s\\S]*?)\\n\\}', 'm');
  const m = tokensCss.match(re);
  if (!m) { tambah('Blok tema hilang: ' + t); continue; }
  const set = new Set();
  m[1].replace(/(--og-[a-z0-9-]+)\s*:/g, (_, k) => set.add(k));
  petaTema[t] = set;
}
if (petaTema.momiji) {
  for (const t of temaNama.slice(1)) {
    if (!petaTema[t]) continue;
    for (const k of petaTema.momiji) if (!petaTema[t].has(k)) tambah(`Token ${k} hilang di tema ${t}`);
    for (const k of petaTema[t]) if (!petaTema.momiji.has(k)) tambah(`Token ekstra ${k} di tema ${t}`);
  }
}

/* Cek tidak ada opacity < 1 pada .og-nav__link[aria-current="page"] .og-nav__num di 02-layout.css */
const layoutCss = fs.readFileSync(path.join(cssDir, '02-layout.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const reNavNum = /\.og-nav__link\[aria-current="page"\]\s+\.og-nav__num\s*\{([^}]*)\}/g;
let mNav;
while ((mNav = reNavNum.exec(layoutCss))) {
  const mOp = mNav[1].match(/opacity\s*:\s*([0-9.]+)/);
  if (mOp && parseFloat(mOp[1]) < 1) {
    tambah('css/02-layout.css menurunkan opacity < 1 pada .og-nav__link[aria-current="page"] .og-nav__num (' + mOp[1] + ')');
  }
}

/* Cek semua var(--og-*) terdefinisi */
let mv;
const reVar = /var\((--og-[a-z0-9-]+)/g;
const varHilang = new Set();
while ((mv = reVar.exec(semuaCss))) {
  if (!definisiToken.has(mv[1])) varHilang.add(mv[1]);
}
if (varHilang.size) tambah('Variabel CSS tak terdefinisi: ' + [...varHilang].join(', '));

/* Kumpulkan seluruh kelas .og-* dari CSS */
const kelasCss = new Set();
semuaCss.replace(/\.(og-[a-z0-9_-]+)/g, (_, c) => kelasCss.add(c));
const kelasTerpakai = new Set();

/* 3. Audit HTML (index.html & gas/Index.html) */
const VOID = new Set(['meta', 'link', 'img', 'input', 'hr', 'br', 'source', 'col', 'area', 'base', 'embed', 'param', 'track', 'wbr']);
let totalIdUnik = 0;

function auditDokumenHtml(labelBerkas, rawHtml, isGasTemplate) {
  const html = isGasTemplate ? rawHtml.replace(/<\?[\s\S]*?\?>/g, '') : rawHtml;

  if (/\{\{gen:/.test(html)) tambah(`[${labelBerkas}] Masih ada placeholder {{gen:...}}`);
  if (/\b(TODO|FIXME|Lorem ipsum)\b/i.test(html)) tambah(`[${labelBerkas}] Teks placeholder TODO/FIXME/Lorem ipsum terdeteksi`);

  /* Larang <input type="password"> di SPA agar tidak memicu dialog Save Password browser */
  if (/<input\b[^>]*\btype="password"/i.test(html)) {
    tambah(`[${labelBerkas}] Terdeteksi <input type="password"> yang dapat memicu pop-up Save Password saat navigasi SPA`);
  }

  /* Kumpulkan semua ID & cek duplikat */
  const idSet = new Set();
  const idDup = new Set();
  html.replace(/\bid="([^"]+)"/g, (_, id) => {
    if (idSet.has(id)) idDup.add(id);
    idSet.add(id);
  });
  if (idDup.size) tambah(`[${labelBerkas}] ID duplikat: ` + [...idDup].join(', '));
  if (!isGasTemplate) totalIdUnik = idSet.size;

  /* Cek rujukan ID */
  const cekRef = (re, ket) => {
    let m;
    while ((m = re.exec(html))) {
      const ids = m[1].trim().split(/\s+/);
      for (const id of ids) {
        if (!id || id === '#') continue;
        const clean = id.replace(/^#/, '');
        if (!idSet.has(clean)) tambah(`[${labelBerkas}] Rujukan ${ket} tidak ditemukan: "${id}"`);
      }
    }
  };
  cekRef(/\bfor="([^"]+)"/g, 'for');
  cekRef(/\baria-labelledby="([^"]+)"/g, 'aria-labelledby');
  cekRef(/\baria-controls="([^"]+)"/g, 'aria-controls');
  cekRef(/\baria-describedby="([^"]+)"/g, 'aria-describedby');
  cekRef(/\bdata-open-dialog="([^"]+)"/g, 'data-open-dialog');
  cekRef(/\bdata-popover="([^"]+)"/g, 'data-popover');
  cekRef(/\bdata-out="([^"]+)"/g, 'data-out');
  cekRef(/\bdata-copy-target="([^"]+)"/g, 'data-copy-target');
  cekRef(/\bdata-scroll-to="([^"]+)"/g, 'data-scroll-to');
  cekRef(/\bdata-toggle-secret="([^"]+)"/g, 'data-toggle-secret');
  cekRef(/<use\s+href="#([^"]+)"/g, 'SVG <use>');
  cekRef(/\bhref="#([^"]+)"/g, 'href="#..."');

  /* Semua <button> wajib punya type */
  html.replace(/<button\b([^>]*)>/g, (full, attrs) => {
    if (!/\btype="(button|submit|reset)"/.test(attrs)) tambah(`[${labelBerkas}] Tombol tanpa atribut type: ` + full.slice(0, 80));
  });

  /* Semua <img> wajib punya alt */
  html.replace(/<img\b([^>]*)>/g, (full, attrs) => {
    if (!/\balt=/.test(attrs)) tambah(`[${labelBerkas}] Gambar tanpa atribut alt: ` + full.slice(0, 80));
  });

  /* Semua role="progressbar" wajib punya aria-valuemin, aria-valuemax, aria-valuenow */
  html.replace(/<[^>]*\brole="progressbar"[^>]*>/g, full => {
    if (!/\baria-valuemin=/.test(full) || !/\baria-valuemax=/.test(full) || !/\baria-valuenow=/.test(full)) {
      tambah(`[${labelBerkas}] Progressbar tanpa atribut aria-value* lengkap: ` + full.slice(0, 90));
    }
  });

  /* Semua input/select/textarea non-hidden wajib berlabel */
  const labelForSet = new Set();
  html.replace(/\bfor="([^"]+)"/g, (_, id) => labelForSet.add(id));
  const htmlTanpaLabelWrap = html.replace(/<label\b[^>]*>[\s\S]*?<\/label>/g, '');
  htmlTanpaLabelWrap.replace(/<(input|select|textarea)\b([^>]*)>/g, (full, tag, attrs) => {
    if (tag === 'input' && /\btype="hidden"/.test(attrs)) return;
    if (/\baria-label=/.test(attrs) || /\baria-labelledby=/.test(attrs)) return;
    const mid = attrs.match(/\bid="([^"]+)"/);
    if (mid && labelForSet.has(mid[1])) return;
    tambah(`[${labelBerkas}] Kontrol formulir tanpa label: ` + full.slice(0, 90));
  });

  /* Keseimbangan tag HTML */
  const htmlStrip = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/g, '');
  const stack = [];
  const reTag = /<\/?([a-zA-Z][a-zA-Z0-9-]*)\b[^>]*\/?>/g;
  let mt;
  while ((mt = reTag.exec(htmlStrip))) {
    const full = mt[0], name = mt[1].toLowerCase();
    if (VOID.has(name) || full.endsWith('/>')) continue;
    if (full.startsWith('</')) {
      const top = stack.pop();
      if (top !== name) {
        tambah(`[${labelBerkas}] Tag penutup </${name}> tidak cocok dengan <${top || 'kosong'}>`);
        break;
      }
    } else {
      stack.push(name);
    }
  }
  if (stack.length) tambah(`[${labelBerkas}] Tag HTML tidak tertutup: ` + stack.join(', '));

  /* Semua kelas og-* yang dipakai di HTML harus terdefinisi di CSS */
  const kelasHilang = new Set();
  const htmlNoCode = html.replace(/<pre\b[^>]*>[\s\S]*?<\/pre>/g, '').replace(/<code\b[^>]*>[\s\S]*?<\/code>/g, '');
  htmlNoCode.replace(/\bclass="([^"]+)"/g, (_, cls) => {
    cls.split(/\s+/).forEach(c => {
      if (c.startsWith('og-')) {
        kelasTerpakai.add(c);
        if (!kelasCss.has(c)) kelasHilang.add(c);
      }
    });
  });
  if (kelasHilang.size) tambah(`[${labelBerkas}] Kelas og-* tak ada di CSS: ` + [...kelasHilang].join(', '));
}

auditDokumenHtml('index.html', fs.readFileSync(indexHtmlPath, 'utf8'), false);
if (fs.existsSync(gasHtmlPath)) {
  auditDokumenHtml('gas/Index.html', fs.readFileSync(gasHtmlPath, 'utf8'), true);
}

/* 4. Cek kelas og-* di origami.js (termasuk pola konkatenasi dinamis) */
const jsRaw = fs.readFileSync(jsPath, 'utf8');
const JS_NON_KELAS = new Set(['og-prefs', 'og-content', 'og-page-size', 'og-sidebar']);
const jsKelasHilang = new Set();

jsRaw.replace(/['"`]([^'"`\n\r]*og-[a-z0-9_-]+[^'"`\n\r]*)['"`]/g, (_, isi) => {
  const mPref = isi.match(/(og-[a-z0-9_-]+--?)$/);
  if (mPref) {
    const pref = mPref[1];
    let cocok = false;
    for (const c of kelasCss) {
      if (c.startsWith(pref)) { kelasTerpakai.add(c); cocok = true; }
    }
    if (!cocok) jsKelasHilang.add(pref + '*');
  }
  isi.replace(/\b(og-[a-z0-9_-]+)\b/g, (_, c) => {
    if (JS_NON_KELAS.has(c) || c.endsWith('-')) return;
    kelasTerpakai.add(c);
    if (!kelasCss.has(c)) jsKelasHilang.add(c);
  });
});
if (jsKelasHilang.size) tambah('Kelas og-* di js/origami.js tak ada di CSS: ' + [...jsKelasHilang].join(', '));

/* 5. Deteksi kelas CSS yatim/mati (.og-* di css/*.css yang tidak pernah dipakai) */
const kelasMati = [...kelasCss].filter(c => !kelasTerpakai.has(c)).sort();
if (kelasMati.length) {
  peringatan.push('Kelas CSS .og-* belum terpakai di demo (' + kelasMati.length + '): ' + kelasMati.join(', '));
}

if (galat.length) {
  console.log('AUDIT HTML/CSS GAGAL (' + galat.length + ' galat):');
  galat.forEach((g, i) => console.log('  ' + (i + 1) + '. ' + g));
  process.exit(1);
}
if (peringatan.length) {
  console.log('PERINGATAN:');
  peringatan.forEach((p, i) => console.log('  ' + (i + 1) + '. ' + p));
}
console.log('AUDIT HTML/CSS LULUS: 0 galat, ' + peringatan.length + ' peringatan (' + totalIdUnik + ' ID unik, ' + definisiToken.size + ' token, ' + kelasCss.size + ' kelas CSS; index.html + gas/Index.html).');
process.exit(0);
