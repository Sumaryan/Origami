/**
 * ============================================================================
 * Code.gs — Contoh Backend Google Apps Script untuk Origami UI Kit v1.1.1
 * ----------------------------------------------------------------------------
 * Cara pakai: salin berkas ini ke Code.gs di editor Apps Script, lalu buat
 * berkas HTML: Index.html, Tema.html, Gaya.html, dan Skrip.html.
 * ============================================================================
 */

/**
 * Menayangkan halaman web utama melalui HtmlService.
 * Mendukung parameter ?theme=..., ?layout=..., ?density=..., ?nav-style=..., & ?embed=1.
 */
function doGet(e) {
  var tpl = HtmlService.createTemplateFromFile('Index');
  var TEMA_VALID = ['momiji', 'nila', 'sakura', 'sumi', 'washi'];
  var LAYOUT_VALID = ['chassis', 'full'];
  var DENSITY_VALID = ['comfortable', 'compact'];
  var NAV_VALID = ['ribbon', 'wrap'];
  var p = (e && e.parameter) || {};
  var reqTema = p.theme ? String(p.theme) : '';
  var reqLayout = p.layout ? String(p.layout) : '';
  var reqDensity = p.density ? String(p.density) : '';
  var reqNav = p['nav-style'] ? String(p['nav-style']) : '';

  tpl.temaDariUrl = TEMA_VALID.indexOf(reqTema) >= 0;
  tpl.layoutDariUrl = LAYOUT_VALID.indexOf(reqLayout) >= 0;
  tpl.densityDariUrl = DENSITY_VALID.indexOf(reqDensity) >= 0;
  tpl.navDariUrl = NAV_VALID.indexOf(reqNav) >= 0;
  tpl.embedAwal = String(p.embed || '') === '1';

  tpl.temaAwal = tpl.temaDariUrl ? reqTema : 'momiji';
  tpl.layoutAwal = tpl.embedAwal ? 'full' : (tpl.layoutDariUrl ? reqLayout : 'full');
  tpl.densityAwal = tpl.densityDariUrl ? reqDensity : 'comfortable';
  tpl.navStyleAwal = tpl.navDariUrl ? reqNav : 'ribbon';

  var appUrl = '';
  try { appUrl = ScriptApp.getService().getUrl() || ''; } catch (err) { appUrl = ''; }
  tpl.appUrl = appUrl;

  return tpl.evaluate()
    .setTitle('Origami Workspace v1.1.1 — Contoh GAS')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * Helper untuk menyisipkan potongan HTML/CSS/JS ke dalam Index.html.
 * Contoh di Index.html: <?!= include('Tema'); ?>
 */
function include(namaBerkas) {
  return HtmlService.createHtmlOutputFromFile(namaBerkas).getContent();
}

/**
 * Contoh endpoint server (data dummy) yang dipanggil lewat google.script.run.
 */
function ambilRingkasanDummy() {
  return {
    diperbarui: new Date().toISOString(),
    anggotaAktif: 128,
    tingkatPenyelesaian: '94,6%',
    menungguTinjauan: 12,
    laporanTersimpan: 342
  };
}

/**
 * Contoh penyimpanan usulan dummy dari formulir HTML.
 */
function simpanUsulanDummy(payload) {
  var judul = payload && payload.judul ? String(payload.judul).trim() : '';
  var unit = payload && payload.unit ? String(payload.unit).trim() : 'Operasional';
  if (!judul) {
    throw new Error('Judul usulan wajib diisi.');
  }
  return {
    ok: true,
    kode: 'OG-' + Math.floor(1000 + Math.random() * 9000),
    pesan: 'Usulan "' + judul + '" untuk Unit ' + unit + ' diterima (simulasi).'
  };
}
