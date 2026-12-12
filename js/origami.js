/* ============================================================================
   origami.js — JS vanilla seperlunya untuk demo & komponen interaktif Origami
   ----------------------------------------------------------------------------
   Semua handler memakai event delegation di document. Tanpa library.
   Di Google Apps Script: salin ke Skrip.html (dibungkus <script>).
   Namespace publik: window.OG
   ============================================================================ */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var OG = window.OG = window.OG || {};

  /* ---------- Helper ringkas ---------- */
  function $(sel, ctx) { return (ctx || doc).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  OG.$ = $; OG.$$ = $$; OG.esc = esc;

  /* ---------- Penyimpanan aman (iframe GAS / Google Sites bisa memblokir localStorage) ---------- */
  var memori = {};
  OG.storage = {
    get: function (k) { try { var v = window.localStorage.getItem(k); return v === null ? (memori[k] || null) : v; } catch (e) { return memori[k] || null; } },
    set: function (k, v) { memori[k] = String(v); try { window.localStorage.setItem(k, v); } catch (e) { /* abaikan */ } }
  };

  /* ---------- Preferensi: tema, layout, kerapatan, gaya menu ---------- */
  var PREF_KEYS = ['theme', 'layout', 'density', 'nav-style'];
  var PREF_OK = {
    theme: ['momiji', 'nila', 'sakura', 'sumi', 'washi'],
    layout: ['chassis', 'full'],
    density: ['comfortable', 'compact'],
    'nav-style': ['ribbon', 'wrap']
  };
  function bacaPrefs() { try { return JSON.parse(OG.storage.get('og-prefs') || '{}'); } catch (e) { return {}; } }
  function tandaiPrefs() {
    PREF_KEYS.forEach(function (k) {
      var val = root.getAttribute('data-' + k);
      $$('[data-set-' + k + ']').forEach(function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-set-' + k) === val ? 'true' : 'false');
      });
    });
  }
  OG.setPref = function (k, v, simpan) {
    if (PREF_OK[k].indexOf(v) < 0) return;
    root.setAttribute('data-' + k, v);
    if (simpan !== false) { var p = bacaPrefs(); p[k] = v; OG.storage.set('og-prefs', JSON.stringify(p)); }
    tandaiPrefs();
  };
  function initPrefs() {
    var p = bacaPrefs();
    var qs = new URLSearchParams(window.location.search);
    PREF_KEYS.forEach(function (k) {
      var q = qs.get(k);
      if (q && PREF_OK[k].indexOf(q) >= 0) {
        root.setAttribute('data-' + k, q);
      } else if (root.hasAttribute('data-' + k + '-url') && root.hasAttribute('data-' + k)) {
        /* Pertahankan preferensi yang dikirim eksplisit lewat parameter URL di server Code.gs */
      } else if (p[k] && PREF_OK[k].indexOf(p[k]) >= 0) {
        root.setAttribute('data-' + k, p[k]);
      }
    });
    if (qs.get('embed') === '1') {
      root.setAttribute('data-embed', '1');
      root.setAttribute('data-layout', 'full');
      try {
        var u = new URL(window.location.href);
        u.searchParams.delete('embed');
        $$('.og-embed-open').forEach(function (a) { a.setAttribute('href', u.toString()); });
      } catch (err) { /* abaikan bila URL tidak dapat diurai */ }
    }
    tandaiPrefs();
  }

  /* ---------- Router halaman (tanpa reload) ---------- */
  var RUTE = ['dasbor', 'dokumen', 'kalender', 'data', 'grafik', 'katalog', 'dokumentasi', 'login'];
  var rutePertama = true;
  OG.go = function (rute, opsi) {
    opsi = opsi || {};
    if (RUTE.indexOf(rute) < 0) rute = 'dasbor';
    if (rute === 'login') {
      root.setAttribute('data-view', 'login');
      closeNav();
      closePopovers();
      closeMenus();
      var l = $('#page-login'); if (l) { l.classList.add('is-active'); }
      doc.title = 'Pratinjau Login — Origami UI Kit';
      setHash('login', opsi);
      var u = $('#loginUser'); if (u && !rutePertama) u.focus();
      rutePertama = false;
      return;
    }
    root.removeAttribute('data-view');
    $$('.og-page').forEach(function (p) { p.classList.toggle('is-active', p.getAttribute('data-page') === rute); });
    var halaman = $('#page-' + rute);
    $$('[data-route]').forEach(function (a) {
      if (!a.classList.contains('og-nav__link') && !a.classList.contains('og-bottomnav__link')) return;
      if (a.getAttribute('data-route') === rute) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    var judul = halaman ? halaman.getAttribute('data-title') : '';
    var crumb = $('#crumbCurrent'); if (crumb) crumb.textContent = judul;
    doc.title = judul + ' — Origami UI Kit v1.0';
    closeNav();
    closePopovers();
    closeMenus();
    setHash(rute, opsi);
    var target = opsi.scrollTo ? doc.getElementById(opsi.scrollTo) : null;
    if (target) { target.scrollIntoView({ block: 'start' }); }
    else { window.scrollTo(0, 0); }
    if (!rutePertama && halaman && !target) { var h = $('h1', halaman); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } }
    rutePertama = false;
    $$('[data-on-show]', halaman).forEach(function () { /* pengait untuk komponen malas */ });
    doc.dispatchEvent(new CustomEvent('og:route', { detail: { route: rute } }));
  };
  function setHash(rute, opsi) {
    if (opsi && opsi.noHistory) return;
    try { window.history.replaceState(null, '', '#page-' + rute); } catch (e) { /* iframe: abaikan */ }
  }
  function ruteDariUrl() {
    var qs = new URLSearchParams(window.location.search);
    var q = qs.get('page');
    if (q && RUTE.indexOf(q) >= 0) return q;
    var m = String(window.location.hash || '').match(/^#page-([a-z]+)$/);
    return m && RUTE.indexOf(m[1]) >= 0 ? m[1] : 'dasbor';
  }

  /* ---------- Navigasi seluler ---------- */
  function openNav() {
    root.setAttribute('data-nav-open', '');
    var b = $('#btnNav'); if (b) b.setAttribute('aria-expanded', 'true');
    var f = $('.og-nav__link[aria-current]') || $('.og-nav__link'); if (f) f.focus();
  }
  function closeNav() {
    if (!root.hasAttribute('data-nav-open')) return;
    root.removeAttribute('data-nav-open');
    var b = $('#btnNav'); if (b) b.setAttribute('aria-expanded', 'false');
  }
  OG.openNav = openNav; OG.closeNav = closeNav;

  /* ---------- Popover (menu Tampilan, dsb.) ---------- */
  function closePopovers(kecuali) {
    $$('.og-popover:not([hidden])').forEach(function (p) {
      if (p === kecuali) return;
      p.hidden = true;
      var t = $('[data-popover="' + p.id + '"]'); if (t) t.setAttribute('aria-expanded', 'false');
    });
  }
  function closeMenus(kecuali) {
    $$('details.og-menu[open]').forEach(function (m) {
      if (m !== kecuali) m.removeAttribute('open');
    });
  }
  OG.closePopovers = closePopovers;
  OG.closeMenus = closeMenus;

  /* ---------- Dialog native <dialog> ---------- */
  OG.openDialog = function (id) {
    var d = doc.getElementById(id); if (!d) return;
    closeNav(); closePopovers();
    if (typeof d.showModal === 'function') { if (!d.open) d.showModal(); } else { d.setAttribute('open', ''); }
  };
  OG.closeDialog = function (d) {
    if (!d) return;
    if (typeof d.close === 'function') d.close(); else d.removeAttribute('open');
  };

  /* ---------- Toast (maks. 3, jeda saat hover/fokus, di top layer) ---------- */
  var IKON_TOAST = { success: 'i-check-circle', info: 'i-info', warning: 'i-alert', danger: 'i-alert' };
  OG.toast = function (pesan, opsi) {
    opsi = opsi || {};
    var wadah = $('#ogToasts'); if (!wadah) return;
    /* Promosikan ulang wadah toast ke puncak Top Layer agar tampil di atas dialog modal */
    if (typeof wadah.hidePopover === 'function' && typeof wadah.showPopover === 'function') {
      try { wadah.hidePopover(); } catch (e) { /* abaikan */ }
      try { wadah.showPopover(); } catch (e) { /* abaikan */ }
    }
    var tipe = opsi.type || 'success';
    var el = doc.createElement('div');
    el.className = 'og-toast og-toast--' + tipe;
    el.setAttribute('role', tipe === 'danger' ? 'alert' : 'status');
    el.innerHTML = '<svg class="og-icon" aria-hidden="true"><use href="#' + (IKON_TOAST[tipe] || 'i-info') + '"/></svg>' +
      '<span class="og-toast__msg">' + esc(pesan) + '</span>' +
      (opsi.undo ? '<button type="button" class="og-btn og-btn--xs og-toast__undo">Urungkan</button>' : '') +
      '<button type="button" class="og-toast__close" aria-label="Tutup notifikasi"><svg class="og-icon" aria-hidden="true"><use href="#i-x"/></svg></button>';
    wadah.appendChild(el);
    while (wadah.children.length > 3) wadah.removeChild(wadah.firstChild);
    var sisa = opsi.duration || 4500, mulai = Date.now(), timer = null;
    function tutup() { clearTimeout(timer); if (el.parentNode) { el.classList.add('is-leaving'); setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 160); } }
    function jalan() { mulai = Date.now(); timer = setTimeout(tutup, sisa); }
    function jeda() { clearTimeout(timer); sisa -= Date.now() - mulai; if (sisa < 800) sisa = 800; }
    el.addEventListener('mouseenter', jeda); el.addEventListener('mouseleave', jalan);
    el.addEventListener('focusin', jeda); el.addEventListener('focusout', jalan);
    el.querySelector('.og-toast__close').addEventListener('click', tutup);
    var u = el.querySelector('.og-toast__undo');
    if (u) u.addEventListener('click', function () { tutup(); if (opsi.onUndo) opsi.onUndo(); else OG.toast('Tindakan diurungkan.', { type: 'info' }); });
    jalan();
    return el;
  };

  /* ---------- Delegasi klik utama ---------- */
  doc.addEventListener('click', function (e) {
    var t = e.target;
    if (!(t instanceof Element)) return;

    /* Tutup menu dropdown (<details class="og-menu">) otomatis */
    var menuItem = t.closest('.og-menu__item');
    if (menuItem) {
      var mParent = menuItem.closest('details.og-menu');
      if (mParent) mParent.removeAttribute('open');
    } else {
      var mSum = t.closest('details.og-menu > summary');
      if (mSum) closeMenus(mSum.parentElement);
      else if (!t.closest('details.og-menu')) closeMenus();
    }

    if (t.closest('#btnNav')) { root.hasAttribute('data-nav-open') ? closeNav() : openNav(); return; }
    if (t.closest('[data-open-nav]')) { openNav(); return; }
    if (t.closest('.og-scrim')) { closeNav(); return; }

    /* Popover */
    var pb = t.closest('[data-popover]');
    if (pb) {
      var pop = doc.getElementById(pb.getAttribute('data-popover'));
      var buka = pop.hidden;
      closePopovers(buka ? pop : null);
      pop.hidden = !buka; pb.setAttribute('aria-expanded', buka ? 'true' : 'false');
      return;
    }
    if (!t.closest('.og-popover')) closePopovers();

    /* Preferensi (tidak langsung return agar bisa digabung dengan data-close-dialog) */
    PREF_KEYS.forEach(function (k) {
      var b = t.closest('[data-set-' + k + ']');
      if (b) OG.setPref(k, b.getAttribute('data-set-' + k));
    });

    /* Buka dialog */
    var od = t.closest('[data-open-dialog]');
    if (od) { OG.openDialog(od.getAttribute('data-open-dialog')); return; }

    /* Klik backdrop dialog */
    if (t.tagName === 'DIALOG' && t.classList.contains('og-dialog')) {
      var rc = t.getBoundingClientRect();
      if (e.clientX < rc.left || e.clientX > rc.right || e.clientY < rc.top || e.clientY > rc.bottom) OG.closeDialog(t);
      return;
    }

    /* Kombinasi aman: data-close-dialog + data-route + data-toast pada satu tombol */
    var cd = t.closest('[data-close-dialog]');
    var r = t.closest('[data-route]');
    var tt = t.closest('[data-toast]');
    if (cd) { OG.closeDialog(cd.closest('dialog')); }
    if (r) {
      e.preventDefault();
      var sc = r.getAttribute('data-scroll-to');
      OG.go(r.getAttribute('data-route'), { scrollTo: sc || null });
    }
    if (tt) {
      OG.toast(tt.getAttribute('data-toast'), { type: tt.getAttribute('data-toast-type') || 'success', undo: tt.hasAttribute('data-toast-undo') });
    }
    if (cd || r || tt) return;
  });

  /* ---------- Keyboard global ---------- */
  doc.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (root.hasAttribute('data-nav-open')) { closeNav(); var b = $('#btnNav'); if (b) b.focus(); }
      var openPop = $('.og-popover:not([hidden])');
      if (openPop) {
        var trigPop = $('[data-popover="' + openPop.id + '"]');
        closePopovers();
        if (trigPop) trigPop.focus();
      } else {
        closePopovers();
      }
      var openMenu = $('details.og-menu[open]');
      if (openMenu) {
        var sum = $('summary', openMenu);
        closeMenus();
        if (sum) sum.focus();
      }
    }
    if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); OG.openDialog('dlgPalette'); return; }
    var tag = (e.target && e.target.tagName) || '';
    var mengetik = /INPUT|TEXTAREA|SELECT/.test(tag) || (e.target && e.target.isContentEditable);
    if (e.key === '?' && !mengetik && !e.ctrlKey && !e.metaKey) { OG.openDialog('dlgPintasan'); }
  });

  /* ---------- Inisialisasi (bagian modul lain mendaftar lewat OG.init) ---------- */
  var pengait = [];
  OG.init = function (fn) { pengait.push(fn); };
  function mulai() {
    initPrefs();
    var wadah = $('#ogToasts');
    if (wadah && typeof wadah.showPopover === 'function') { try { wadah.showPopover(); } catch (e) { /* sudah terbuka */ } }
    pengait.forEach(function (fn) { try { fn(); } catch (err) { if (window.console) console.error(err); } });
    /* Hanya jalankan router SPA bila halaman memiliki section .og-page (aman untuk gas/Index.html) */
    if ($$('.og-page').length > 0) {
      OG.go(ruteDariUrl(), { noHistory: false });
      window.addEventListener('hashchange', function () { var r = ruteDariUrl(); if (r) OG.go(r, { noHistory: true }); });
    }
  }
  OG._mulai = mulai;
})();


/* ============================================================================
   MODUL INTERAKTIF ORIGAMI — Grafik, Tab, Tagbox, Form, Tabel, Dokumen,
   Kalender, Heatmap, Matriks, Palette, Asisten, Sinkronisasi, & Laporan A4
   ============================================================================ */
(function () {
  'use strict';

  var doc = document;
  var OG = window.OG;
  if (!OG) return;
  var $ = OG.$, $$ = OG.$$, esc = OG.esc;

  /* ---------- Salin teks ke papan klip (fallback untuk file:// & iframe) ---------- */
  function salinTeks(teks, pesan) {
    function selesai() { OG.toast(pesan || 'Disalin ke papan klip.', { type: 'info' }); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(teks).then(selesai).catch(fallback);
    } else { fallback(); }
    function fallback() {
      var ta = doc.createElement('textarea');
      ta.value = teks; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.opacity = '0';
      doc.body.appendChild(ta); ta.select();
      try { doc.execCommand('copy'); } catch (e) { /* abaikan */ }
      doc.body.removeChild(ta); selesai();
    }
  }
  OG.copy = salinTeks;

  /* ---------- 1. Delegasi klik untuk komponen interaktif ---------- */
  var confirmTimers = new WeakMap();

  doc.addEventListener('click', function (e) {
    var t = e.target;
    if (!(t instanceof Element)) return;

    /* Toggle rentang grafik (7 Hari / 6 Bulan) + footer dinamis */
    var cr = t.closest('[data-chart-range]');
    if (cr) {
      var val = cr.getAttribute('data-chart-range');
      var grup = cr.closest('.og-segmented');
      if (grup) $$('[data-chart-range]', grup).forEach(function (b) { b.setAttribute('aria-pressed', b === cr ? 'true' : 'false'); });
      var kartu = cr.closest('.og-card') || doc;
      $$('[data-chart-pane]', kartu).forEach(function (p) { p.hidden = p.getAttribute('data-chart-pane') !== val; });
      var foot = $('#trenFoot', kartu);
      if (foot) {
        foot.innerHTML = val === '6'
          ? 'Rata-rata Periode: <b>85,5%</b><span class="og-sep">|</span>Puncak Capaian: <b>95% (Des)</b><span class="og-sep">|</span>Ambang Target SLA: <b>85,0%</b>'
          : 'Rata-rata Periode: <b>88,9%</b><span class="og-sep">|</span>Puncak Capaian: <b>96% (Sab)</b><span class="og-sep">|</span>Ambang Target SLA: <b>85,0%</b>';
      }
      return;
    }

    /* Toggle keadaan grafik (Normal / Memuat / Kosong / Galat) */
    var cs = t.closest('[data-chart-state]');
    if (cs) {
      var st = cs.getAttribute('data-chart-state');
      var seg = cs.closest('.og-segmented');
      if (seg) $$('[data-chart-state]', seg).forEach(function (b) { b.setAttribute('aria-pressed', b === cs ? 'true' : 'false'); });
      var card = cs.closest('.og-card') || doc;
      $$('[data-state-pane]', card).forEach(function (p) { p.hidden = p.getAttribute('data-state-pane') !== st; });
      return;
    }

    /* Konfirmasi 2-klik untuk tindakan berbahaya */
    var c2 = t.closest('[data-confirm2]');
    if (c2) {
      if (c2.getAttribute('data-armed') === '1') {
        clearTimeout(confirmTimers.get(c2));
        c2.removeAttribute('data-armed');
        if (c2.dataset.origLabel) c2.textContent = c2.dataset.origLabel;
        OG.toast(c2.getAttribute('data-confirm2') || 'Tindakan dikonfirmasi.', { type: 'warning', undo: true });
      } else {
        c2.dataset.origLabel = c2.textContent;
        c2.setAttribute('data-armed', '1');
        c2.textContent = 'Klik sekali lagi untuk konfirmasi';
        var tm = setTimeout(function () {
          c2.removeAttribute('data-armed');
          if (c2.dataset.origLabel) c2.textContent = c2.dataset.origLabel;
        }, 3500);
        confirmTimers.set(c2, tm);
      }
      return;
    }

    /* Tab aksesibel (klik) */
    var tab = t.closest('.og-tab[role="tab"]');
    if (tab) { aktifkanTab(tab); return; }

    /* Hapus tag di dalam tagbox (+ tandai form dirty) */
    var rmTag = t.closest('.og-tag button');
    if (rmTag) {
      var tag = rmTag.closest('.og-tag');
      var fwTag = rmTag.closest('form[data-dirty-watch]');
      if (tag && tag.parentNode) tag.parentNode.removeChild(tag);
      if (fwTag) { var sbTag = $('#saveBar'); if (sbTag) sbTag.hidden = false; }
      return;
    }

    /* Interaksi chip filter contoh & btn-group non-preferensi di Katalog */
    var chipBtn = t.closest('button.og-chip:not(.og-chip--static)');
    if (chipBtn && chipBtn.parentElement) {
      $$('button.og-chip:not(.og-chip--static)', chipBtn.parentElement).forEach(function (c) {
        var on = c === chipBtn;
        c.classList.toggle('is-active', on);
        c.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      return;
    }
    var grpBtn = t.closest('.og-btn-group > .og-btn');
    if (grpBtn && !grpBtn.hasAttribute('data-set-theme') && !grpBtn.hasAttribute('data-set-layout') && !grpBtn.hasAttribute('data-set-density') && !grpBtn.hasAttribute('data-set-nav-style')) {
      var bgWrap = grpBtn.closest('.og-btn-group');
      if (bgWrap && $('[aria-pressed]', bgWrap)) {
        $$('.og-btn', bgWrap).forEach(function (b) { b.setAttribute('aria-pressed', b === grpBtn ? 'true' : 'false'); });
        return;
      }
    }

    /* Salin kode / teks */
    var cpTarget = t.closest('[data-copy-target]');
    if (cpTarget) {
      var el = doc.getElementById(cpTarget.getAttribute('data-copy-target'));
      if (el) salinTeks(el.textContent.trim(), 'Cuplikan kode disalin.');
      return;
    }
    var cpText = t.closest('[data-copy-text]');
    if (cpText) { salinTeks(cpText.getAttribute('data-copy-text')); return; }

    /* Stepper pindah langkah */
    var sg = t.closest('[data-step-go]');
    if (sg) { pindahLangkah(parseInt(sg.getAttribute('data-step-go'), 10)); return; }

    /* Urutkan kolom tabel */
    var sortBtn = t.closest('[data-sort-col]');
    if (sortBtn) { urutkanTabel(sortBtn); return; }

    /* Aksi massal tabel (hanya pada baris terlihat & tercentang) */
    var bulkBtn = t.closest('[data-bulk-action]');
    if (bulkBtn) {
      var aksi = bulkBtn.getAttribute('data-bulk-action');
      var terpilih = $$('#tblLogBody tr[data-row]:not([hidden]) .js-row-check:checked');
      var jml = terpilih.length;
      terpilih.forEach(function (c) { c.checked = false; });
      perbaruiBulkBar();
      OG.toast(jml + ' baris: ' + aksi + '.', { type: 'info', undo: true });
      return;
    }

    /* Muat contoh surat pada Cek Dokumen */
    if (t.closest('[data-doc-sample]')) { muatContohDokumen(); return; }

    /* Reset form dirty (termasuk output slider & tagbox awal) */
    if (t.closest('[data-dirty-reset]')) {
      var f = $('form[data-dirty-watch]');
      if (f) {
        f.reset();
        $$('input.og-range[data-out]', f).forEach(function (rng) {
          var out = doc.getElementById(rng.getAttribute('data-out'));
          if (out) out.textContent = rng.value + (rng.getAttribute('data-unit') || '');
        });
        $$('[data-tagbox]', f).forEach(function (box) { pulihkanTagbox(box); });
        $$('.og-field.is-invalid', f).forEach(function (x) { x.classList.remove('is-invalid'); });
        var sb = $('#saveBar'); if (sb) sb.hidden = true;
        OG.toast('Perubahan formulir dibatalkan.', { type: 'info' });
      }
      return;
    }

    /* Toggle skeleton di Katalog */
    if (t.closest('#btnToggleSkeleton')) {
      var sk = $('#demoSkeleton'), rl = $('#demoRealCard');
      if (sk && rl) {
        var muat = sk.hidden;
        sk.hidden = !muat; rl.hidden = muat;
      }
      return;
    }

    /* Orientasi laporan A4 */
    var a4o = t.closest('[data-a4-orient]');
    if (a4o) {
      var orient = a4o.getAttribute('data-a4-orient');
      var grp = a4o.closest('.og-segmented');
      if (grp) $$('[data-a4-orient]', grp).forEach(function (b) { b.setAttribute('aria-pressed', b === a4o ? 'true' : 'false'); });
      var sheet = $('#a4Sheet');
      if (sheet) sheet.classList.toggle('og-a4-sheet--landscape', orient === 'landscape');
      var stPage = $('#og-page-size');
      if (stPage) stPage.textContent = '@page { size: A4 ' + (orient === 'landscape' ? 'landscape' : 'portrait') + '; margin: 14mm; }';
      return;
    }

    /* Cetak, TSV, CSV laporan A4 */
    if (t.closest('#btnPrintA4')) { cetakA4(); return; }
    if (t.closest('#btnCopyTSV')) { salinTSV(); return; }
    if (t.closest('#btnDownloadCSV')) { unduhCSV(); return; }

    /* Jalankan simulasi sinkronisasi */
    if (t.closest('#btnRunSync')) { jalankanSync(); return; }

    /* Tandai semua notifikasi sudah dibaca */
    if (t.closest('#btnReadAllNotif')) {
      $$('#dlgNotif .og-notif-item.is-unread').forEach(function (n) { n.classList.remove('is-unread'); });
      OG.toast('Semua notifikasi ditandai sudah dibaca.', { type: 'info' });
      return;
    }
  });

  /* ---------- 2. Tab aksesibel (keyboard) ---------- */
  function aktifkanTab(tab) {
    var list = tab.closest('[role="tablist"]');
    if (!list) return;
    var tabs = $$('[role="tab"]', list);
    tabs.forEach(function (b) {
      var aktif = b === tab;
      b.setAttribute('aria-selected', aktif ? 'true' : 'false');
      b.setAttribute('tabindex', aktif ? '0' : '-1');
      var panel = doc.getElementById(b.getAttribute('aria-controls'));
      if (panel) panel.hidden = !aktif;
    });
  }
  doc.addEventListener('keydown', function (e) {
    var tab = e.target && e.target.closest ? e.target.closest('.og-tab[role="tab"]') : null;
    if (tab) {
      var list = tab.closest('[role="tablist"]');
      var tabs = $$('[role="tab"]', list);
      var idx = tabs.indexOf(tab);
      if (e.key === 'ArrowRight') { e.preventDefault(); var n = tabs[(idx + 1) % tabs.length]; n.focus(); aktifkanTab(n); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); var p = tabs[(idx - 1 + tabs.length) % tabs.length]; p.focus(); aktifkanTab(p); }
      else if (e.key === 'Home') { e.preventDefault(); tabs[0].focus(); aktifkanTab(tabs[0]); }
      else if (e.key === 'End') { e.preventDefault(); tabs[tabs.length - 1].focus(); aktifkanTab(tabs[tabs.length - 1]); }
      return;
    }

    /* Tagbox: Enter / koma menambah tag, Backspace menghapus terakhir */
    var ti = e.target && e.target.classList && e.target.classList.contains('og-tagbox__input') ? e.target : null;
    if (ti) {
      var box = ti.closest('[data-tagbox]');
      var fwTi = ti.closest('form[data-dirty-watch]');
      if ((e.key === 'Enter' || e.key === ',') && ti.value.trim()) {
        e.preventDefault();
        var teks = ti.value.replace(/,/g, '').trim();
        if (teks && box) {
          var sp = doc.createElement('span');
          sp.className = 'og-tag';
          sp.innerHTML = esc(teks) + '<button type="button" aria-label="Hapus tag ' + esc(teks) + '">&times;</button>';
          box.insertBefore(sp, ti);
          ti.value = '';
          if (fwTi) { var sb1 = $('#saveBar'); if (sb1) sb1.hidden = false; }
        }
      } else if (e.key === 'Backspace' && !ti.value && box) {
        var tags = $$('.og-tag', box);
        if (tags.length) {
          tags[tags.length - 1].remove();
          if (fwTi) { var sb2 = $('#saveBar'); if (sb2) sb2.hidden = false; }
        }
      }
    }
  });

  /* ---------- 3. Slider output, dirty savebar, & validasi formulir ---------- */
  doc.addEventListener('input', function (e) {
    var t = e.target;
    if (!(t instanceof Element)) return;
    if (t.matches('input.og-range[data-out]')) {
      var out = doc.getElementById(t.getAttribute('data-out'));
      if (out) out.textContent = t.value + (t.getAttribute('data-unit') || '');
    }
    var fw = t.closest('form[data-dirty-watch]');
    if (fw) {
      var sb = $('#saveBar'); if (sb) sb.hidden = false;
      var fld = t.closest('.og-field'); if (fld) fld.classList.remove('is-invalid');
    }
    if (t.id === 'logSearch') filterTabel();
    if (t.id === 'paletteInput') filterPalette(t.value);
    if (t.id === 'docNumber' || t.id === 'docTitle' || t.id === 'docSigner' || t.id === 'docDate' || t.id === 'docNotes') perbaruiPratinjauDokumen();
  });

  doc.addEventListener('change', function (e) {
    var t = e.target;
    if (!(t instanceof Element)) return;
    var fwCh = t.closest('form[data-dirty-watch]');
    if (fwCh) {
      var sbCh = $('#saveBar'); if (sbCh) sbCh.hidden = false;
      var fldCh = t.closest('.og-field'); if (fldCh) fldCh.classList.remove('is-invalid');
    }
    if (t.id === 'logStatus' || t.id === 'logUnit') filterTabel();
    if (t.id === 'logCheckAll') {
      $$('#tblLogBody tr[data-row]:not([hidden]) .js-row-check').forEach(function (c) { c.checked = t.checked; });
      perbaruiBulkBar();
    }
    if (t.classList.contains('js-row-check')) perbaruiBulkBar();
    if (t.id === 'docUnit') perbaruiPratinjauDokumen();
    if (t.id === 'docNoNumber') {
      var num = $('#docNumber');
      if (num) { num.disabled = t.checked; if (t.checked) num.value = ''; }
      perbaruiPratinjauDokumen();
    }
    if (t.id === 'docWatermarkToggle') {
      var wm = $('#docWatermark');
      if (wm) wm.hidden = !t.checked;
    }
    if (t.id === 'docFileInput' && t.files && t.files[0]) prosesBerkasDokumen(t.files[0]);
  });

  function pulihkanTagbox(box) {
    if (!box || !box._initialTags) return;
    var inp = $('.og-tagbox__input', box);
    $$('.og-tag', box).forEach(function (x) { x.remove(); });
    box._initialTags.forEach(function (teks) {
      var sp = doc.createElement('span');
      sp.className = 'og-tag';
      sp.innerHTML = esc(teks) + '<button type="button" aria-label="Hapus tag ' + esc(teks) + '">&times;</button>';
      box.insertBefore(sp, inp || null);
    });
  }

  doc.addEventListener('submit', function (e) {
    var f = e.target;
    if (!(f instanceof HTMLFormElement)) return;
    if (f.hasAttribute('data-dirty-watch')) {
      e.preventDefault();
      var gagal = null;
      $$('input, select, textarea', f).forEach(function (inp) {
        if (inp.disabled) return;
        var fld = inp.closest('.og-field');
        var wajibOk = !inp.required || (inp.type === 'checkbox' ? inp.checked : String(inp.value || '').trim() !== '');
        var validOk = typeof inp.checkValidity !== 'function' || inp.checkValidity();
        var ok = wajibOk && validOk;
        if (fld) fld.classList.toggle('is-invalid', !ok);
        if (!ok && !gagal) gagal = inp;
      });
      if (gagal) {
        gagal.focus();
        OG.toast('Periksa kembali kolom wajib yang ditandai.', { type: 'danger' });
      } else {
        var sb = $('#saveBar'); if (sb) sb.hidden = true;
        OG.toast('Perubahan formulir berhasil disimpan.', { type: 'success' });
      }
      return;
    }
    if (f.id === 'formStepperSubmit') {
      e.preventDefault();
      OG.toast('Usulan 3 langkah berhasil dikirim (simulasi).', { type: 'success' });
      pindahLangkah(1);
      f.reset();
      return;
    }
    if (f.id === 'formFilterDlg') {
      e.preventDefault();
      var s1 = $('#fltStatus'), s2 = $('#logStatus');
      var u1 = $('#fltUnit'), u2 = $('#logUnit');
      if (s1 && s2) s2.value = s1.value;
      if (u1 && u2) u2.value = u1.value;
      filterTabel();
      OG.closeDialog($('#dlgFilter'));
      OG.toast('Filter lanjutan diterapkan.', { type: 'info' });
      return;
    }
    if (f.id === 'chatForm') {
      e.preventDefault();
      var inp = $('#chatInput'), log = $('#chatLog');
      if (!inp || !log || !inp.value.trim()) return;
      var q = inp.value.trim();
      tambahPesanChat(q, true);
      inp.value = '';
      var balas = 'Ringkasan Origami: capaian saat ini 94,6% dengan 12 item menunggu tinjauan. Gunakan Ctrl+K untuk berpindah halaman cepat.';
      if (/tema|warna|gelap|sumi|washi|menu|pita/i.test(q)) balas = 'Origami menyediakan 5 tema (Momiji, Nila, Sakura, Sumi gelap, dan Washi hangat) serta 2 gaya menu (Pita Runcing / Pita Bungkus) lewat tombol Tampilan atau Katalog UI Kit.';
      else if (/layout|sasis|penuh|embed/i.test(q)) balas = 'Origami mendukung layout Sasis (chassis), Layar Penuh (full), dan mode ?embed=1 untuk penyematan di Google Sites.';
      else if (/gas|apps script/i.test(q)) balas = 'Folder gas/ berisi Code.gs, Index.html, dan PANDUAN-GAS.md siap salin untuk Google Apps Script HtmlService.';
      setTimeout(function () { tambahPesanChat(balas, false); }, 260);
      return;
    }
    if (f.id === 'loginForm') {
      e.preventDefault();
      var u = $('#loginUser');
      var nama = (u && u.value.trim()) ? u.value.trim() : 'Budi Santoso';
      OG.go('dasbor');
      OG.toast('Selamat datang kembali, ' + nama + '.', { type: 'success' });
    }
  });

  function tambahPesanChat(teks, dariUser) {
    var log = $('#chatLog'); if (!log) return;
    var d = doc.createElement('div');
    d.className = 'og-chat-msg' + (dariUser ? ' og-chat-msg--user' : '');
    d.textContent = teks;
    log.appendChild(d);
    log.scrollTop = log.scrollHeight;
  }

  /* ---------- 4. Stepper 3 langkah ---------- */
  function pindahLangkah(n) {
    var wrap = $('#formStepper'); if (!wrap) return;
    if (n < 1) n = 1; if (n > 3) n = 3;
    $$('.og-step', wrap).forEach(function (s, i) {
      var idx = i + 1;
      s.classList.toggle('is-active', idx === n);
      s.classList.toggle('is-done', idx < n);
      s.setAttribute('aria-current', idx === n ? 'step' : 'false');
    });
    $$('[data-step-pane]').forEach(function (p) {
      p.hidden = parseInt(p.getAttribute('data-step-pane'), 10) !== n;
    });
    if (n === 3) {
      var j = $('#stepJudul'), u = $('#stepUnit'), c = $('#stepCatatan');
      var rj = $('#revJudul'), ru = $('#revUnit'), rc = $('#revCatatan');
      if (rj && j) rj.textContent = j.value.trim() || 'Usulan Digitalisasi Arsip Q4';
      if (ru && u) ru.textContent = u.value || 'Unit Operasional';
      if (rc && c) rc.textContent = c.value.trim() || 'Tanpa catatan tambahan.';
    }
  }

  /* ---------- 5. Tabel Data: filter, sort, bulk ---------- */
  function filterTabel() {
    var body = $('#tblLogBody'); if (!body) return;
    var q = ($('#logSearch') ? $('#logSearch').value : '').trim().toLowerCase();
    var st = $('#logStatus') ? $('#logStatus').value : '';
    var un = $('#logUnit') ? $('#logUnit').value : '';
    var semua = $$('tr[data-row]', body);
    var tampil = 0;
    semua.forEach(function (tr) {
      var cocokQ = !q || tr.textContent.toLowerCase().indexOf(q) >= 0;
      var cocokS = !st || tr.getAttribute('data-status') === st;
      var cocokU = !un || tr.getAttribute('data-unit') === un;
      var show = cocokQ && cocokS && cocokU;
      tr.hidden = !show;
      if (show) tampil++;
    });
    $$('tr.og-table__group', body).forEach(function (g) { g.hidden = tampil === 0; });
    var empty = $('#tblLogEmpty');
    if (empty) empty.hidden = tampil > 0;
    var cnt = $('#logCount');
    if (cnt) cnt.textContent = 'Menampilkan ' + tampil + ' dari ' + semua.length + ' catatan aktivitas';
    perbaruiBulkBar();
  }
  function urutkanTabel(btn) {
    var col = parseInt(btn.getAttribute('data-sort-col'), 10);
    var th = btn.closest('th');
    var arah = th && th.getAttribute('aria-sort') === 'ascending' ? 'descending' : 'ascending';
    $$('#tblLog thead th').forEach(function (h) { h.removeAttribute('aria-sort'); });
    if (th) th.setAttribute('aria-sort', arah);
    var body = $('#tblLogBody'); if (!body) return;
    var rows = $$('tr[data-row]', body);
    rows.sort(function (a, b) {
      var ta = (a.children[col] ? a.children[col].textContent : '').trim().toLowerCase();
      var tb = (b.children[col] ? b.children[col].textContent : '').trim().toLowerCase();
      return arah === 'ascending' ? ta.localeCompare(tb, 'id') : tb.localeCompare(ta, 'id');
    });
    var empty = $('#tblLogEmpty');
    rows.forEach(function (r) { body.insertBefore(r, empty || null); });
  }
  function perbaruiBulkBar() {
    var bar = $('#logBulkBar'); if (!bar) return;
    var vis = $$('#tblLogBody tr[data-row]:not([hidden]) .js-row-check');
    var cek = vis.filter(function (c) { return c.checked; });
    var n = cek.length;
    bar.hidden = n === 0;
    var txt = $('#logBulkCount'); if (txt) txt.textContent = n + ' baris dipilih';
    var all = $('#logCheckAll');
    if (all) {
      all.checked = vis.length > 0 && n === vis.length;
      all.indeterminate = n > 0 && n < vis.length;
    }
  }

  /* ---------- 6. Cek Dokumen (preview, zoom, rotasi, hash SHA-256) ---------- */
  var docState = { page: 1, zoom: 100, rot: 0 };
  function terapkanTransformDok() {
    var paper = $('#docPaper'), canvas = $('#docCanvas');
    if (paper) {
      var scale = docState.zoom / 100;
      var rotNorm = ((docState.rot % 360) + 360) % 360;
      if (docState.zoom === 100 && rotNorm === 0) {
        paper.style.transform = '';
        if (canvas) { canvas.style.width = ''; canvas.style.height = ''; }
      } else {
        paper.style.transform = 'scale(' + scale + ') rotate(' + docState.rot + 'deg)';
        if (canvas && paper.offsetWidth > 0) {
          var w = paper.offsetWidth;
          var h = paper.offsetHeight;
          var miring = (rotNorm === 90 || rotNorm === 270);
          canvas.style.width = Math.ceil((miring ? h : w) * scale) + 'px';
          canvas.style.height = Math.ceil((miring ? w : h) * scale) + 'px';
        }
      }
    }
    var zl = $('#docZoomLabel'); if (zl) zl.textContent = docState.zoom + '%';
    var pl = $('#docPageLabel'); if (pl) pl.textContent = 'Hal ' + docState.page + ' / 2';
    var p1 = $('#docPage1'), p2 = $('#docPage2');
    if (p1 && p2) { p1.hidden = docState.page !== 1; p2.hidden = docState.page !== 2; }
    var prev = $('#docPagePrev'), next = $('#docPageNext');
    if (prev) prev.disabled = docState.page <= 1;
    if (next) next.disabled = docState.page >= 2;
  }
  function perbaruiPratinjauDokumen() {
    var noNum = $('#docNoNumber') && $('#docNoNumber').checked;
    var num = $('#docNumber') ? $('#docNumber').value.trim() : '';
    var ttl = $('#docTitle') ? $('#docTitle').value.trim() : '';
    var sgn = $('#docSigner') ? $('#docSigner').value.trim() : '';
    var dt = $('#docDate') ? $('#docDate').value : '';
    var un = $('#docUnit') ? $('#docUnit').value : '';
    var nt = $('#docNotes') ? $('#docNotes').value.trim() : '';
    var pn = $('#pvDocNumber'), pt = $('#pvDocTitle'), ps = $('#pvDocSigner'), pd = $('#pvDocDate'), pu = $('#pvDocUnit'), pnt = $('#pvDocNotes');
    if (pn) pn.textContent = noNum ? '(Dokumen tanpa nomor surat)' : (num || '042/OG-OPS/XII/2026');
    if (pt) pt.textContent = ttl || 'Surat Tugas Verifikasi Arsip Digital Triwulan IV';
    if (ps) ps.textContent = sgn || 'Budi Santoso';
    if (pd) pd.textContent = dt || '2026-12-11';
    if (pu) pu.textContent = 'Unit ' + (un || 'Operasional');
    if (pnt) pnt.textContent = nt || '—';
  }
  function muatContohDokumen() {
    var fNum = $('#docNumber'), fNo = $('#docNoNumber'), fTtl = $('#docTitle'), fSgn = $('#docSigner'), fDt = $('#docDate'), fUn = $('#docUnit'), fNt = $('#docNotes');
    if (fNo) fNo.checked = false;
    if (fNum) { fNum.disabled = false; fNum.value = '042/OG-OPS/XII/2026'; }
    if (fTtl) fTtl.value = 'Surat Tugas Verifikasi Arsip Digital Triwulan IV';
    if (fSgn) fSgn.value = 'Budi Santoso';
    if (fDt) fDt.value = '2026-12-11';
    if (fUn) fUn.value = 'Operasional';
    if (fNt) fNt.value = 'Tanda tangan, tanggal, dan kode verifikasi sesuai dengan catatan arsip.';
    var fn = $('#docFileName'); if (fn) fn.textContent = 'surat-tugas-verifikasi-q4-2026.pdf (184 KB)';
    var fh = $('#docHash'); if (fh) fh.textContent = 'SHA-256: 7f8a9c2e41b0d5a6c3e8f1a29b4d70e1c6a8b5f9d2e4c7a1b3d5e7f902468ace';
    docState.page = 1; docState.zoom = 100; docState.rot = 0;
    var wmTgl = $('#docWatermarkToggle'); if (wmTgl) wmTgl.checked = true;
    var wmEl = $('#docWatermark'); if (wmEl) wmEl.hidden = false;
    perbaruiPratinjauDokumen();
    terapkanTransformDok();
    OG.toast('Contoh dokumen berhasil dimuat.', { type: 'success' });
  }
  function prosesBerkasDokumen(file) {
    if (file.size > 10 * 1024 * 1024) {
      var fi = $('#docFileInput'); if (fi) fi.value = '';
      OG.toast('Ukuran berkas melebihi batas maksimal 10 MB.', { type: 'danger' });
      return;
    }
    var fn = $('#docFileName');
    if (fn) fn.textContent = file.name + ' (' + Math.max(1, Math.round(file.size / 1024)) + ' KB)';
    var fh = $('#docHash');
    if (fh) fh.textContent = 'Menghitung SHA-256...';
    if (window.crypto && crypto.subtle && file.arrayBuffer) {
      file.arrayBuffer().then(function (buf) { return crypto.subtle.digest('SHA-256', buf); }).then(function (hashBuf) {
        var arr = Array.prototype.slice.call(new Uint8Array(hashBuf));
        var hex = arr.map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
        if (fh) fh.textContent = 'SHA-256: ' + hex;
      }).catch(function () {
        if (fh) fh.textContent = 'SHA-256 (lokal): ' + hashFallback(file.name + ':' + file.size);
      });
    } else if (fh) {
      fh.textContent = 'SHA-256 (lokal): ' + hashFallback(file.name + ':' + file.size);
    }
    OG.toast('Berkas "' + file.name + '" siap diverifikasi.', { type: 'info' });
  }
  function hashFallback(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    var hex = (h >>> 0).toString(16).padStart(8, '0');
    return (hex + hex + hex + hex + hex + hex + hex + hex).slice(0, 64);
  }

  /* ---------- 7. Kalender Desember 2026, Mini Kalender & Range Picker ---------- */
  var AGENDA_DES = [
    { tgl: 3,  jam: '09:00–10:30', judul: 'Rapat Evaluasi SLA Unit Operasional', unit: 'Operasional', warna: 'primary' },
    { tgl: 5,  jam: '13:30–15:00', judul: 'Audit Arsip Digital Triwulan IV', unit: 'Arsip', warna: 'violet' },
    { tgl: 8,  jam: '10:00–11:30', judul: 'Verifikasi Berkas Keuangan Bulanan', unit: 'Keuangan', warna: 'primary' },
    { tgl: 11, jam: '08:30–10:00', judul: 'Koordinasi Tim & Tinjauan 12 Berkas', unit: 'Layanan', warna: 'accent' },
    { tgl: 11, jam: '14:00–15:30', judul: 'Sinkronisasi Skema Data Unit TI', unit: 'TI', warna: 'violet' },
    { tgl: 14, jam: '09:30–11:00', judul: 'Penyusunan Target Semester I 2027', unit: 'Perencanaan', warna: 'primary' },
    { tgl: 18, jam: '13:00–15:00', judul: 'Tenggat Unggah Rekap Kinerja Unit', unit: 'Operasional', warna: 'accent' },
    { tgl: 22, jam: '10:00–12:00', judul: 'Uji Cetak Laporan A4 Akhir Tahun', unit: 'Keuangan', warna: 'violet' },
    { tgl: 28, jam: '09:00–11:00', judul: 'Penutupan Buku & Pengarsipan 2026', unit: 'Arsip', warna: 'primary' }
  ];
  var calSelected = 11;
  var rangeStart = 8, rangeEnd = 14;

  function renderKalender() {
    var grid = $('#calGrid');
    if (grid) {
      /* 1 Des 2026 = Selasa (offset 1 jika pekan mulai Senin) */
      var html = '<button type="button" class="og-cal__day is-muted" disabled aria-label="30 November"><span class="og-cal__num">30</span></button>';
      for (var d = 1; d <= 31; d++) {
        var evs = AGENDA_DES.filter(function (a) { return a.tgl === d; });
        var cls = 'og-cal__day' + (d === 11 ? ' is-today' : '') + (d === calSelected ? ' is-selected' : '');
        var pills = evs.slice(0, 2).map(function (a) {
          var pc = a.warna === 'accent' ? ' og-cal__pill--accent' : (a.warna === 'violet' ? ' og-cal__pill--violet' : '');
          return '<span class="og-cal__pill' + pc + '">' + esc(a.judul) + '</span>';
        }).join('');
        html += '<button type="button" class="' + cls + '" data-cal-day="' + d + '" aria-pressed="' + (d === calSelected ? 'true' : 'false') + '" aria-label="' + d + ' Desember 2026' + (evs.length ? ', ' + evs.length + ' agenda' : '') + '"><span class="og-cal__num">' + d + '</span>' + pills + '</button>';
      }
      /* Lengkapi sisa grid menjadi 35 sel */
      for (var n = 1; n <= 3; n++) {
        html += '<button type="button" class="og-cal__day is-muted" disabled aria-label="' + n + ' Januari"><span class="og-cal__num">' + n + '</span></button>';
      }
      grid.innerHTML = html;
    }
    renderAgenda(calSelected);
  }
  function renderAgenda(hari) {
    var list = $('#calAgendaList'); if (!list) return;
    var items = hari ? AGENDA_DES.filter(function (a) { return a.tgl === hari; }) : AGENDA_DES;
    var lbl = $('#calAgendaLabel');
    if (lbl) lbl.textContent = hari ? ('Agenda ' + hari + ' Desember 2026') : 'Semua Agenda Desember 2026';
    if (!items.length) {
      list.innerHTML = '<div class="og-empty"><svg class="og-icon" aria-hidden="true"><use href="#i-calendar"/></svg><b>Tidak ada agenda</b><p>Tidak ada jadwal tercatat pada tanggal ' + hari + ' Desember 2026.</p></div>';
      return;
    }
    list.innerHTML = items.map(function (a) {
      var ac = a.warna === 'accent' ? ' og-agenda-item--accent' : (a.warna === 'violet' ? ' og-agenda-item--violet' : '');
      return '<div class="og-agenda-item' + ac + '"><span class="og-agenda-item__time">' + a.tgl + ' Des · ' + esc(a.jam) + '</span><div><b>' + esc(a.judul) + '</b><p class="og-hint">Unit ' + esc(a.unit) + '</p></div></div>';
    }).join('');
  }
  function renderMiniDanRange() {
    var mini = $('#calMiniGrid');
    if (mini) {
      var mh = '<span class="og-cal__day is-muted" aria-hidden="true"><span class="og-cal__num">30</span></span>';
      for (var d = 1; d <= 31; d++) {
        mh += '<button type="button" class="og-cal__day' + (d === 11 ? ' is-today' : '') + (d === calSelected ? ' is-selected' : '') + '" data-cal-day="' + d + '" aria-label="' + d + ' Desember 2026" aria-pressed="' + (d === calSelected ? 'true' : 'false') + '"><span class="og-cal__num">' + d + '</span></button>';
      }
      for (var x = 1; x <= 3; x++) mh += '<span class="og-cal__day is-muted" aria-hidden="true"><span class="og-cal__num">' + x + '</span></span>';
      mini.innerHTML = mh;
    }
    var rg = $('#calRangeGrid');
    if (rg) {
      var a = Math.min(rangeStart, rangeEnd || rangeStart);
      var b = Math.max(rangeStart, rangeEnd || rangeStart);
      var rh = '<span class="og-cal__day is-muted" aria-hidden="true"><span class="og-cal__num">30</span></span>';
      for (var i = 1; i <= 31; i++) {
        var edge = (i === a || i === b);
        var mid = (i > a && i < b);
        var rc = 'og-cal__day' + (edge ? ' is-range-edge' : (mid ? ' is-in-range' : ''));
        rh += '<button type="button" class="' + rc + '" data-range-day="' + i + '" aria-label="Pilih rentang ' + i + ' Desember 2026" aria-pressed="' + ((edge || mid) ? 'true' : 'false') + '"><span class="og-cal__num">' + i + '</span></button>';
      }
      for (var y = 1; y <= 3; y++) rh += '<span class="og-cal__day is-muted" aria-hidden="true"><span class="og-cal__num">' + y + '</span></span>';
      rg.innerHTML = rh;
      var out = $('#calRangeOut');
      if (out) out.textContent = a + ' Des 2026 – ' + b + ' Des 2026 (' + (b - a + 1) + ' hari)';
    }
  }

  /* ---------- 8. Heatmap 16x7 & Matriks Kehadiran 10x31 (deterministik) ---------- */
  function prng(seed) {
    var s = seed >>> 0;
    return function () { s = (Math.imul(1664525, s) + 1013904223) >>> 0; return s / 4294967296; };
  }
  function renderHeatmapDanMatriks() {
    var hm = $('#ogHeatmap');
    if (hm && !hm.children.length) {
      var rnd = prng(20261211);
      var frag = '';
      for (var w = 0; w < 16; w++) {
        for (var d = 0; d < 7; d++) {
          var r = rnd();
          var lv = d >= 5 ? (r > 0.72 ? 1 : 0) : (r < 0.14 ? 0 : r < 0.36 ? 1 : r < 0.64 ? 2 : r < 0.86 ? 3 : 4);
          frag += '<span class="og-heat__cell" data-l="' + lv + '" title="Pekan ' + (w + 1) + ', Hari ' + (d + 1) + ': level ' + lv + '"></span>';
        }
      }
      hm.innerHTML = frag;
    }
    var mh = $('#ogMatrixHead'), mb = $('#ogMatrixBody');
    if (mh && mb && !mb.children.length) {
      var headHtml = '<tr><th scope="col">Anggota Tim</th>';
      for (var t = 1; t <= 31; t++) {
        /* 1 Des 2026 Selasa: Sabtu = 5,12,19,26; Minggu = 6,13,20,27 */
        var wk = (t % 7 === 5 || t % 7 === 6);
        headHtml += '<th scope="col" class="' + (wk ? 'og-wk' : '') + '">' + String(t).padStart(2, '0') + '</th>';
      }
      headHtml += '</tr>';
      mh.innerHTML = headHtml;

      var anggota = [
        'Budi Santoso', 'Sari Wulandari', 'Dimas Pratama', 'Nadia Kusuma', 'Raka Wijaya',
        'Citra Lestari', 'Hendra Saputra', 'Maya Putri', 'Fajar Nugroho', 'Lestari Dewi'
      ];
      var rnd2 = prng(987654);
      var rowsHtml = anggota.map(function (nama) {
        var cells = '<tr><th scope="row">' + esc(nama) + '</th>';
        for (var day = 1; day <= 31; day++) {
          var wk = (day % 7 === 5 || day % 7 === 6);
          var kode = 'H', cls = 'og-presence--h';
          if (wk) { kode = 'L'; cls = 'og-presence--l'; }
          else {
            var v = rnd2();
            if (v > 0.96) { kode = 'A'; cls = 'og-presence--a'; }
            else if (v > 0.90) { kode = 'S'; cls = 'og-presence--s'; }
            else if (v > 0.82) { kode = 'I'; cls = 'og-presence--i'; }
          }
          cells += '<td class="' + (wk ? 'og-wk' : '') + '"><span class="' + cls + '" title="' + esc(nama) + ' · ' + day + ' Des: ' + kode + '">' + kode + '</span></td>';
        }
        return cells + '</tr>';
      }).join('');
      mb.innerHTML = rowsHtml;
    }
  }

  /* ---------- 9. Command Palette (filter & navigasi keyboard) ---------- */
  function filterPalette(q) {
    var list = $('#paletteList'); if (!list) return;
    var k = String(q || '').trim().toLowerCase();
    var pertama = true;
    var jmlCocok = 0;
    $$('.og-palette__item', list).forEach(function (item) {
      var cocok = !k || item.textContent.toLowerCase().indexOf(k) >= 0;
      item.hidden = !cocok;
      item.classList.toggle('is-active', cocok && pertama);
      if (cocok) { pertama = false; jmlCocok++; }
    });
    var emp = $('#paletteEmpty');
    if (emp) emp.hidden = jmlCocok > 0;
  }

  /* ---------- 10. Simulasi Sinkronisasi (terkendali & aman saat ditutup) ---------- */
  var syncTimer = null;
  function hentiSync(aktifkanBtn) {
    if (syncTimer) { clearInterval(syncTimer); syncTimer = null; }
    var btn = $('#btnRunSync');
    if (btn && aktifkanBtn !== false) btn.disabled = false;
  }
  function jalankanSync() {
    var fill = $('#syncFill'), lbl = $('#syncStatus'), btn = $('#btnRunSync');
    if (!fill || !lbl) return;
    hentiSync(false);
    if (btn) btn.disabled = true;
    var pct = 0;
    lbl.textContent = 'Menyinkronkan data unit... 0%';
    fill.style.setProperty('--v', '0');
    fill.setAttribute('aria-valuenow', '0');
    syncTimer = setInterval(function () {
      pct += 25;
      fill.style.setProperty('--v', String(pct));
      fill.setAttribute('aria-valuenow', String(pct));
      lbl.textContent = pct < 100 ? ('Menyinkronkan data unit... ' + pct + '%') : 'Sinkronisasi selesai (100%).';
      if (pct >= 100) {
        hentiSync(true);
        OG.toast('Sinkronisasi data berhasil diperbarui.', { type: 'success' });
      }
    }, 240);
  }

  /* ---------- 11. Laporan A4: Cetak, TSV, CSV (UTF-8 BOM + sanitasi) ---------- */
  function cetakA4() {
    doc.body.classList.add('og-print-a4');
    var mql = window.matchMedia ? window.matchMedia('print') : null;
    var bersih = function () {
      doc.body.classList.remove('og-print-a4');
      window.removeEventListener('afterprint', bersih);
      if (mql && onMql) {
        if (mql.removeEventListener) mql.removeEventListener('change', onMql);
        else if (mql.removeListener) mql.removeListener(onMql);
      }
    };
    var onMql = function (ev) { if (!ev.matches) bersih(); };
    window.addEventListener('afterprint', bersih, { once: true });
    if (mql) {
      if (mql.addEventListener) mql.addEventListener('change', onMql);
      else if (mql.addListener) mql.addListener(onMql);
    }
    window.print();
  }
  function barisTabelA4() {
    var tbl = $('#a4Table'); if (!tbl) return [];
    return $$('tr', tbl).map(function (tr) {
      return $$('th, td', tr).map(function (c) { return c.textContent.replace(/\s+/g, ' ').trim(); });
    });
  }
  function salinTSV() {
    var rows = barisTabelA4();
    var tsv = rows.map(function (r) { return r.join('\t'); }).join('\n');
    salinTeks(tsv, 'Tabel A4 disalin dalam format TSV (siap tempel ke Spreadsheet).');
  }
  function unduhCSV() {
    var rows = barisTabelA4();
    var csv = '\uFEFF' + rows.map(function (r) {
      return r.map(function (sel) {
        /* Sanitasi formula injection untuk Excel */
        var aman = /^[=+\-@]/.test(sel) ? ("'" + sel) : sel;
        return '"' + aman.replace(/"/g, '""') + '"';
      }).join(';');
    }).join('\r\n');
    var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var a = doc.createElement('a');
    a.href = url; a.download = 'rekap-kinerja-origami-des-2026.csv';
    doc.body.appendChild(a); a.click(); doc.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    OG.toast('Berkas CSV (pemisah ;) diunduh.', { type: 'success' });
  }

  /* ---------- Inisialisasi modul saat halaman siap ---------- */
  OG.init(function () {
    /* Kontrol toolbar Cek Dokumen */
    var bind = function (id, fn) { var el = doc.getElementById(id); if (el) el.addEventListener('click', fn); };
    bind('docZoomIn', function () { docState.zoom = Math.min(130, docState.zoom + 10); terapkanTransformDok(); });
    bind('docZoomOut', function () { docState.zoom = Math.max(70, docState.zoom - 10); terapkanTransformDok(); });
    bind('docRotateL', function () { docState.rot = (docState.rot - 90) % 360; terapkanTransformDok(); });
    bind('docRotateR', function () { docState.rot = (docState.rot + 90) % 360; terapkanTransformDok(); });
    bind('docPagePrev', function () { docState.page = 1; terapkanTransformDok(); });
    bind('docPageNext', function () { docState.page = 2; terapkanTransformDok(); });
    bind('calShowAll', function () { calSelected = null; renderKalender(); renderMiniDanRange(); });

    /* Drag & drop dropzone dokumen */
    var dz = $('#docDropzone');
    if (dz) {
      ['dragenter', 'dragover'].forEach(function (ev) {
        dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.add('is-over'); });
      });
      ['dragleave', 'drop'].forEach(function (ev) {
        dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.remove('is-over'); });
      });
      dz.addEventListener('drop', function (e) {
        if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) prosesBerkasDokumen(e.dataTransfer.files[0]);
      });
    }

    /* Klik tanggal pada kalender, mini kalender, & pemilih rentang */
    doc.addEventListener('click', function (e) {
      var t = e.target;
      if (!(t instanceof Element)) return;
      var cd = t.closest('[data-cal-day]');
      if (cd) {
        calSelected = parseInt(cd.getAttribute('data-cal-day'), 10);
        renderKalender(); renderMiniDanRange();
        return;
      }
      var rd = t.closest('[data-range-day]');
      if (rd) {
        var day = parseInt(rd.getAttribute('data-range-day'), 10);
        if (!rangeEnd || rangeStart !== rangeEnd) { rangeStart = day; rangeEnd = day; }
        else { rangeEnd = day; }
        renderMiniDanRange();
      }
    });

    /* Navigasi keyboard di dalam Command Palette */
    var pi = $('#paletteInput');
    if (pi) {
      pi.addEventListener('keydown', function (e) {
        var vis = $$('#paletteList .og-palette__item:not([hidden])');
        if (!vis.length) return;
        var cur = vis.findIndex(function (x) { return x.classList.contains('is-active'); });
        if (cur < 0) cur = 0;
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          var nx = vis[(cur + 1) % vis.length];
          vis[cur].classList.remove('is-active');
          nx.classList.add('is-active');
          nx.scrollIntoView({ block: 'nearest' });
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          var pv = vis[(cur - 1 + vis.length) % vis.length];
          vis[cur].classList.remove('is-active');
          pv.classList.add('is-active');
          pv.scrollIntoView({ block: 'nearest' });
        } else if (e.key === 'Enter') { e.preventDefault(); vis[cur].click(); OG.closeDialog($('#dlgPalette')); }
      });
    }

    /* Simpan daftar tag awal tiap tagbox untuk reset dirty form */
    $$('[data-tagbox]').forEach(function (box) {
      box._initialTags = $$('.og-tag', box).map(function (t) {
        return t.firstChild ? t.firstChild.textContent.trim() : '';
      }).filter(Boolean);
    });

    /* Hentikan timer sinkronisasi jika dialog ditutup di tengah proses */
    var dSync = $('#dlgSync');
    if (dSync) {
      dSync.addEventListener('close', function () {
        if (syncTimer) {
          hentiSync(true);
          var lbl = $('#syncStatus');
          if (lbl) lbl.textContent = 'Sinkronisasi dibatalkan saat dialog ditutup.';
        }
      });
    }

    /* Fokus input saat Command Palette dibuka */
    var pal = $('#dlgPalette');
    if (pal) {
      pal.addEventListener('close', function () { if (pi) { pi.value = ''; filterPalette(''); } });
    }

    renderKalender();
    renderMiniDanRange();
    renderHeatmapDanMatriks();
    terapkanTransformDok();
    perbaruiPratinjauDokumen();
    doc.addEventListener('og:route', function (ev) {
      if (ev.detail && ev.detail.route === 'dokumen') terapkanTransformDok();
    });
  });

  /* Mulai inisialisasi Origami */
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', OG._mulai);
  else OG._mulai();
})();
