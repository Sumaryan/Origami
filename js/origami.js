/* ============================================================================
   origami.js — JS vanilla seperlunya untuk Origami UI Kit v1.1.2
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
  var META_THEME = { momiji: '#1F5A43', nila: '#3F4BA8', sakura: '#6B2D5C', sumi: '#121517', washi: '#25201D' };
  var TEMA_LABEL = { momiji: 'Momiji', nila: 'Nila', sakura: 'Sakura', sumi: 'Sumi', washi: 'Washi' };
  function bacaPrefs() { try { return JSON.parse(OG.storage.get('og-prefs') || '{}'); } catch (e) { return {}; } }
  function tandaiPrefs() {
    PREF_KEYS.forEach(function (k) {
      var val = root.getAttribute('data-' + k);
      $$('[data-set-' + k + ']').forEach(function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-set-' + k) === val ? 'true' : 'false');
      });
    });
    var th = root.getAttribute('data-theme') || 'momiji';
    var mt = $('#ogMetaThemeColor');
    if (mt && META_THEME[th]) mt.setAttribute('content', META_THEME[th]);
    var pLbl = $('#popThemeActive');
    if (pLbl && TEMA_LABEL[th]) pLbl.textContent = TEMA_LABEL[th];
    var pGasLbl = $('#popGasThemeActive');
    if (pGasLbl && TEMA_LABEL[th]) pGasLbl.textContent = TEMA_LABEL[th];
  }
  function perbaruiTautanEmbed() {
    if (root.getAttribute('data-embed') !== '1') return;
    try {
      var tautan = $$('.og-embed-open');
      if (!tautan.length) return;
      var basis = (tautan[0].getAttribute('data-app-url') || '').trim() || window.location.href;
      var u = new URL(basis, window.location.href);
      u.searchParams.delete('embed');
      u.searchParams.delete('layout');
      u.searchParams.delete('page');
      ['theme', 'nav-style', 'density'].forEach(function (k) {
        var val = root.getAttribute('data-' + k);
        if (val && PREF_OK[k].indexOf(val) >= 0) u.searchParams.set(k, val);
      });
      if ($$('.og-page').length > 0) {
        var m = String(window.location.hash || '').match(/^#page-([a-z]+)$/);
        if (m && RUTE.indexOf(m[1]) >= 0) {
          u.hash = '#page-' + m[1];
        } else if (root.getAttribute('data-view') === 'login') {
          u.hash = '#page-login';
        } else {
          var akt = $('.og-page.is-active');
          if (akt && akt.id) u.hash = '#' + akt.id;
        }
      }
      var href = u.toString();
      tautan.forEach(function (a) { a.setAttribute('href', href); });
    } catch (err) { /* abaikan bila URL tidak dapat diurai */ }
  }
  OG.setPref = function (k, v, simpan) {
    if (PREF_OK[k].indexOf(v) < 0) return;
    if (k === 'layout' && root.getAttribute('data-embed') === '1') return;
    root.setAttribute('data-' + k, v);
    if (simpan !== false) { var p = bacaPrefs(); p[k] = v; OG.storage.set('og-prefs', JSON.stringify(p)); }
    tandaiPrefs();
    perbaruiTautanEmbed();
  };
  function initPrefs() {
    var p = bacaPrefs();
    var qs = new URLSearchParams(window.location.search);
    PREF_KEYS.forEach(function (k) {
      var q = qs.get(k);
      if (q && PREF_OK[k].indexOf(q) >= 0) {
        root.setAttribute('data-' + k, q);
      } else if (root.hasAttribute('data-' + k + '-url') && root.hasAttribute('data-' + k)) {
        /* Pertahankan preferensi eksplisit dari parameter URL server Code.gs */
      } else if (p[k] && PREF_OK[k].indexOf(p[k]) >= 0) {
        root.setAttribute('data-' + k, p[k]);
      }
    });
    if (qs.get('embed') === '1' || root.getAttribute('data-embed') === '1') {
      root.setAttribute('data-embed', '1');
      root.setAttribute('data-layout', 'full');
    }
    tandaiPrefs();
    perbaruiTautanEmbed();
  }

  /* ---------- Pengaman layar Login lintas browser (bebas Save Password & kompatibel Firefox) ---------- */
  function renderSecretField(inp) {
    if (!inp) return;
    var raw = typeof inp._secretVal === 'string' ? inp._secretVal : '';
    inp.value = inp.classList.contains('is-revealed') ? raw : new Array(raw.length + 1).join('\u2022');
  }
  function aturStatusLoginDom(aktif) {
    var lg = $('#page-login');
    if (!lg) return;
    if (aktif) {
      lg.removeAttribute('hidden');
      lg.removeAttribute('inert');
      lg.classList.add('is-active');
      $$('input, button, select, textarea', lg).forEach(function (el) { el.disabled = false; });
      var pin = $('#loginPin');
      if (pin) {
        if (!pin._secretVal) pin._secretVal = pin.getAttribute('data-default-secret') || '123456';
        renderSecretField(pin);
      }
      var pass = $('#loginPass');
      if (pass) {
        if (!pass._secretVal) pass._secretVal = pass.getAttribute('data-default-secret') || 'origami-demo';
        renderSecretField(pass);
      }
    } else {
      lg.classList.remove('is-active');
      $$('input[data-secret-field]', lg).forEach(function (inp) {
        inp._secretVal = '';
        inp.value = '';
        inp.classList.remove('is-revealed');
      });
      $$('[data-toggle-secret]', lg).forEach(function (btn) {
        btn.textContent = 'Tampilkan';
        btn.setAttribute('aria-pressed', 'false');
      });
      $$('input, select, textarea', lg).forEach(function (el) { el.disabled = true; });
      lg.setAttribute('inert', '');
      lg.setAttribute('hidden', '');
    }
  }

  /* ---------- Router halaman (tanpa reload) ---------- */
  var RUTE = ['dasbor', 'dokumen', 'kalender', 'data', 'grafik', 'katalog', 'dokumentasi', 'login'];
  var rutePertama = true;
  OG.go = function (rute, opsi) {
    opsi = opsi || {};
    if (RUTE.indexOf(rute) < 0) rute = 'dasbor';
    if (rute === 'login') {
      aturStatusLoginDom(true);
      root.setAttribute('data-view', 'login');
      closeNav();
      closePopovers();
      closeMenus();
      doc.title = 'Pratinjau Login — Origami UI Kit v1.1.2';
      setHash('login', opsi);
      perbaruiTautanEmbed();
      var u = $('#loginPin') || $('#loginUser');
      if (u && !rutePertama) u.focus();
      rutePertama = false;
      return;
    }
    aturStatusLoginDom(false);
    root.removeAttribute('data-view');
    $$('.og-page').forEach(function (p) { p.classList.toggle('is-active', p.getAttribute('data-page') === rute); });
    var halaman = $('#page-' + rute);
    $$('[data-route]').forEach(function (a) {
      if (!a.classList.contains('og-nav__link') && !a.classList.contains('og-bottomnav__link')) return;
      if (a.getAttribute('data-route') === rute) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    var judul = halaman ? halaman.getAttribute('data-title') : '';
    var crumb = $('#crumbCurrent'); if (crumb) crumb.textContent = judul;
    doc.title = judul + ' — Origami UI Kit v1.1.2';
    closeNav();
    closePopovers();
    closeMenus();
    setHash(rute, opsi);
    perbaruiTautanEmbed();
    var target = opsi.scrollTo ? doc.getElementById(opsi.scrollTo) : null;
    if (target) { target.scrollIntoView({ block: 'start' }); }
    else { window.scrollTo(0, 0); }
    if (!rutePertama && halaman && !target) { var h = $('h1', halaman); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } }
    rutePertama = false;
    doc.dispatchEvent(new CustomEvent('og:route', { detail: { route: rute } }));
  };
  function setHash(rute, opsi) {
    if (opsi && opsi.noHistory) return;
    try { window.history.replaceState(null, '', '#page-' + rute); } catch (e) { /* iframe: abaikan */ }
  }
  function ruteDariUrl(dariHash) {
    var qs = new URLSearchParams(window.location.search);
    var q = qs.get('page');
    var m = String(window.location.hash || '').match(/^#page-([a-z]+)$/);
    var h = m && RUTE.indexOf(m[1]) >= 0 ? m[1] : '';
    if (dariHash) {
      if (h) return h;
      if (q && RUTE.indexOf(q) >= 0) return q;
      return 'dasbor';
    }
    if (q && RUTE.indexOf(q) >= 0) return q;
    return h || 'dasbor';
  }

  /* ---------- Navigasi seluler ---------- */
  function openNav() {
    closePopovers();
    closeMenus();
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

  /* ---------- Popover (menu Tampilan, Notifikasi, Profil) ---------- */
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
    closeNav(); closePopovers(); closeMenus();
    if (id === 'dlgFilter') {
      var s1 = $('#fltStatus'), s2 = $('#logStatus'), u1 = $('#fltUnit'), u2 = $('#logUnit');
      if (s1 && s2) s1.value = s2.value;
      if (u1 && u2) u1.value = u2.value;
    }
    if (id === 'dlgStandar' && OG._isiFormAgenda) {
      OG._isiFormAgenda();
    }
    if (id === 'dlgEditProfil' && OG._isiFormProfil) {
      OG._isiFormProfil();
    }
    if (typeof d.showModal === 'function') { if (!d.open) d.showModal(); } else { d.setAttribute('open', ''); }
    var wadah = $('#ogToasts');
    if (wadah && wadah.children.length > 0 && typeof wadah.hidePopover === 'function' && typeof wadah.showPopover === 'function') {
      try { wadah.hidePopover(); } catch (e) { /* abaikan */ }
      try { wadah.showPopover(); } catch (e) { /* abaikan */ }
    }
    if (id === 'dlgPalette') {
      var pi = $('#paletteInput');
      if (OG._filterPalette) OG._filterPalette(pi ? pi.value : '');
      if (pi) pi.focus();
    }
  };
  OG.closeDialog = function (d) {
    if (!d) return;
    if (typeof d.close === 'function') d.close(); else d.removeAttribute('open');
  };

  /* ---------- Pengumuman pembaca layar (aria-live) ---------- */
  OG.announce = function (pesan) {
    var lr = $('#ogLiveRegion');
    if (!lr) return;
    lr.textContent = '';
    setTimeout(function () { lr.textContent = String(pesan || ''); }, 20);
  };

  /* ---------- Kompresi gambar lokal via <canvas> ---------- */
  OG.imageToDataURL = function (file, opsi) {
    opsi = opsi || {};
    var maxW = opsi.maxWidth || 1280;
    var quality = typeof opsi.quality === 'number' ? opsi.quality : 0.8;
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error('Gagal membaca berkas gambar.')); };
      reader.onload = function () {
        var img = new Image();
        img.onerror = function () { reject(new Error('Berkas gambar tidak valid.')); };
        img.onload = function () {
          var w = img.naturalWidth || img.width;
          var h = img.naturalHeight || img.height;
          if (w > maxW) { h = Math.round(h * (maxW / w)); w = maxW; }
          var cv = doc.createElement('canvas');
          cv.width = w; cv.height = h;
          var ctx = cv.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          var dataUrl = cv.toDataURL('image/jpeg', quality);
          var bytes = Math.round((dataUrl.length - dataUrl.indexOf(',') - 1) * 0.75);
          resolve({ dataUrl: dataUrl, width: w, height: h, bytes: bytes });
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  };

  /* ---------- Adapter google.script.run + mock offline + timeout 15 dtk ---------- */
  OG.mocks = {
    ambilRingkasanDummy: function () {
      return { anggotaAktif: 132, tingkatPenyelesaian: '95,2%', menungguTinjauan: 9, laporanTersimpan: 356 };
    },
    simpanUsulanDummy: function (payload) {
      return { ok: true, pesan: 'Simulasi lokal: "' + (payload && payload.judul ? payload.judul : 'Usulan') + '" diterima.' };
    }
  };
  OG.fetch = function (fnName) {
    var args = Array.prototype.slice.call(arguments, 1);
    return new Promise(function (resolve, reject) {
      if (window.google && google.script && google.script.run) {
        var selesai = false;
        var timer = setTimeout(function () {
          if (selesai) return;
          selesai = true;
          reject(new Error('Batas waktu permintaan server (15 detik) terlampaui.'));
        }, 15000);
        try {
          var runner = google.script.run
            .withSuccessHandler(function (res) { if (!selesai) { selesai = true; clearTimeout(timer); resolve(res); } })
            .withFailureHandler(function (err) { if (!selesai) { selesai = true; clearTimeout(timer); reject(err || new Error('Galat server GAS.')); } });
          if (typeof runner[fnName] === 'function') runner[fnName].apply(runner, args);
          else { selesai = true; clearTimeout(timer); reject(new Error('Fungsi server tidak ditemukan: ' + fnName)); }
        } catch (err) {
          if (!selesai) { selesai = true; clearTimeout(timer); reject(err); }
        }
      } else if (OG.mocks && typeof OG.mocks[fnName] === 'function') {
        setTimeout(function () { resolve(OG.mocks[fnName].apply(null, args)); }, 120);
      } else {
        reject(new Error('Mode lokal: mock "' + fnName + '" belum tersedia.'));
      }
    });
  };

  /* ---------- Utilitas tanggal deterministik (YYYY-MM-DD tanpa geser UTC) ---------- */
  var BULAN_ID = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var BULAN3_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  var HARI_ID = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
  OG.date = {
    parse: function (iso) {
      var m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
      return m ? { y: +m[1], m: +m[2], d: +m[3] } : { y: 2026, m: 12, d: 11 };
    },
    format: function (y, m, d) {
      return String(y).padStart(4, '0') + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
    },
    daysInMonth: function (y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); },
    dow: function (y, m, d) { return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7; },
    addDays: function (iso, delta) {
      var p = OG.date.parse(iso);
      var dt = new Date(Date.UTC(p.y, p.m - 1, p.d + delta));
      return OG.date.format(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
    },
    addMonths: function (y, m, delta) {
      var idx = (y * 12 + (m - 1)) + delta;
      return { y: Math.floor(idx / 12), m: ((idx % 12) + 12) % 12 + 1 };
    },
    monthName: function (m) { return BULAN_ID[(m - 1 + 12) % 12]; },
    monthShort: function (m) { return BULAN3_ID[(m - 1 + 12) % 12]; },
    dayShort: function (iso) { var p = OG.date.parse(iso); return HARI_ID[OG.date.dow(p.y, p.m, p.d)]; },
    label: function (iso) { var p = OG.date.parse(iso); return p.d + ' ' + OG.date.monthName(p.m) + ' ' + p.y; },
    shortLabel: function (iso) { var p = OG.date.parse(iso); return p.d + ' ' + OG.date.monthShort(p.m) + ' ' + p.y; }
  };

  /* ---------- Toast (maks. 3, jeda saat hover/fokus, di top layer) ---------- */
  var IKON_TOAST = { success: 'i-check-circle', info: 'i-info', warning: 'i-alert', danger: 'i-alert' };
  OG.toast = function (pesan, opsi) {
    opsi = opsi || {};
    var wadah = $('#ogToasts'); if (!wadah) return;
    if (typeof wadah.showPopover === 'function') {
      var sudahOpen = false;
      try { sudahOpen = wadah.matches(':popover-open'); } catch (e) { /* abaikan */ }
      if (!sudahOpen) { try { wadah.showPopover(); } catch (e) { /* abaikan */ } }
    }
    var tipe = opsi.type || 'success';
    var el = doc.createElement('div');
    el.className = 'og-toast og-toast--' + tipe;
    if (opsi.undo) el.setAttribute('data-has-undo', '1');
    el.setAttribute('role', tipe === 'danger' ? 'alert' : 'status');
    el.innerHTML = '<svg class="og-icon" aria-hidden="true"><use href="#' + (IKON_TOAST[tipe] || 'i-info') + '"/></svg>' +
      '<span class="og-toast__msg">' + esc(pesan) + '</span>' +
      (opsi.undo ? '<button type="button" class="og-btn og-btn--xs og-toast__undo">Urungkan</button>' : '') +
      '<button type="button" class="og-toast__close" aria-label="Tutup notifikasi"><svg class="og-icon" aria-hidden="true"><use href="#i-x"/></svg></button>';
    wadah.appendChild(el);
    while (wadah.children.length > 3) {
      var korban = wadah.querySelector('.og-toast:not([data-has-undo])') || wadah.firstElementChild;
      if (korban) wadah.removeChild(korban); else break;
    }
    var sisa = opsi.duration || 4500, mulai = Date.now(), timer = null, ditutup = false;
    function tutup() {
      if (ditutup) return;
      ditutup = true;
      clearTimeout(timer);
      el.style.pointerEvents = 'none';
      if (el.parentNode) {
        el.classList.add('is-leaving');
        setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 160);
      }
    }
    function jalan() { if (ditutup) return; mulai = Date.now(); timer = setTimeout(tutup, sisa); }
    function jeda() { clearTimeout(timer); sisa -= Date.now() - mulai; if (sisa < 800) sisa = 800; }
    el.addEventListener('mouseenter', jeda); el.addEventListener('mouseleave', jalan);
    el.addEventListener('focusin', jeda); el.addEventListener('focusout', jalan);
    el.querySelector('.og-toast__close').addEventListener('click', tutup);
    var u = el.querySelector('.og-toast__undo');
    var undoTerpakai = false;
    if (u) {
      u.addEventListener('click', function () {
        if (undoTerpakai || ditutup) return;
        undoTerpakai = true;
        u.disabled = true;
        tutup();
        if (opsi.onUndo) opsi.onUndo();
        else OG.toast('Tindakan diurungkan.', { type: 'info' });
      });
    }
    jalan();
    return el;
  };

  /* ---------- Delegasi klik utama (termasuk backdrop dialog drag-safe) ---------- */
  var dlgPointerDown = null;
  doc.addEventListener('pointerdown', function (e) { dlgPointerDown = e.target; }, true);
  doc.addEventListener('click', function (e) {
    var t = e.target;
    if (!(t instanceof Element)) return;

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

    var pb = t.closest('[data-popover]');
    if (pb) {
      var pop = doc.getElementById(pb.getAttribute('data-popover'));
      if (!pop) return;
      var buka = pop.hidden;
      closePopovers(buka ? pop : null);
      pop.hidden = !buka; pb.setAttribute('aria-expanded', buka ? 'true' : 'false');
      return;
    }
    if (!t.closest('.og-popover')) closePopovers();

    PREF_KEYS.forEach(function (k) {
      var b = t.closest('[data-set-' + k + ']');
      if (b) OG.setPref(k, b.getAttribute('data-set-' + k));
    });

    var od = t.closest('[data-open-dialog]');
    if (od) { OG.openDialog(od.getAttribute('data-open-dialog')); return; }

    if (t.tagName === 'DIALOG' && t.classList.contains('og-dialog') && dlgPointerDown === t) {
      var rc = t.getBoundingClientRect();
      if (e.clientX < rc.left || e.clientX > rc.right || e.clientY < rc.top || e.clientY > rc.bottom) OG.closeDialog(t);
      return;
    }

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
      if (OG._tutupCalloutGrafik) OG._tutupCalloutGrafik();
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
    if ($$('.og-page').length > 0) {
      OG.go(ruteDariUrl(false), { noHistory: false });
      window.addEventListener('hashchange', function () { var r = ruteDariUrl(true); if (r) OG.go(r, { noHistory: true }); });
    } else {
      aturStatusLoginDom(false);
    }
  }
  OG._mulai = mulai;
})();


/* ============================================================================
   MODUL INTERAKTIF ORIGAMI v1.1.2 — Dasbor, Dokumen, Kalender, Tabel, Stepper,
   Profil, Notifikasi, Grafik, Palette, Asisten, Sinkronisasi, & Laporan A4
   ============================================================================ */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var OG = window.OG;
  if (!OG) return;
  var $ = OG.$, $$ = OG.$$, esc = OG.esc;

  /* ---------- State aplikasi demo ---------- */
  var profilAktif = {
    name: 'Budi Santoso',
    role: 'Koordinator Ruang Kerja',
    unit: 'Unit Operasional',
    email: 'budi.santoso@contoh.id'
  };
  var logPage = 1;
  var LOG_PAGE_SIZE = 5;
  var barisDrawerAktif = null;
  var urutanKodeBerikutnya = 2609;

  var docAttachments = [
    { id: 'att-1', name: 'surat-tugas-verifikasi-q4-2026.pdf', size: '184 KB', type: 'PDF', dataUrl: '' },
    { id: 'att-2', name: 'lampiran-checklist-arsip-q4.pdf', size: '96 KB', type: 'PDF', dataUrl: '' }
  ];

  var AGENDA = [
    { id: 'ev-1', iso: '2026-12-03', jam: '09:00–10:30', judul: 'Rapat Evaluasi SLA Unit Operasional', unit: 'Operasional', warna: 'primary' },
    { id: 'ev-2', iso: '2026-12-05', jam: '13:30–15:00', judul: 'Audit Arsip Digital Triwulan IV', unit: 'TI', warna: 'violet' },
    { id: 'ev-3', iso: '2026-12-08', jam: '10:00–11:30', judul: 'Verifikasi Berkas Keuangan Bulanan', unit: 'Keuangan', warna: 'primary' },
    { id: 'ev-4', iso: '2026-12-11', jam: '08:30–10:00', judul: 'Koordinasi Tim & Tinjauan 12 Berkas', unit: 'Layanan', warna: 'accent' },
    { id: 'ev-5', iso: '2026-12-11', jam: '14:00–15:30', judul: 'Sinkronisasi Skema Data Unit TI', unit: 'TI', warna: 'violet' },
    { id: 'ev-6', iso: '2026-12-14', jam: '09:30–11:00', judul: 'Penyusunan Target Semester I 2027', unit: 'Perencanaan', warna: 'primary' },
    { id: 'ev-7', iso: '2026-12-18', jam: '13:00–15:00', judul: 'Tenggat Unggah Rekap Kinerja Unit', unit: 'Operasional', warna: 'accent' },
    { id: 'ev-8', iso: '2026-12-22', jam: '10:00–12:00', judul: 'Uji Cetak Laporan A4 Akhir Tahun', unit: 'Keuangan', warna: 'violet' },
    { id: 'ev-9', iso: '2026-12-28', jam: '09:00–11:00', judul: 'Penutupan Buku & Pengarsipan 2026', unit: 'Arsip', warna: 'primary' },
    { id: 'ev-10', iso: '2027-01-06', jam: '09:00–10:30', judul: 'Kick-Off Sasaran Kerja Triwulan I 2027', unit: 'Operasional', warna: 'primary' }
  ];
  var calYear = 2026;
  var calMonth = 12;
  var calSelectedIso = '2026-12-11';
  var calCat = 'all';
  var calView = 'month';
  var rangeStartIso = '2026-12-08';
  var rangeEndIso = '2026-12-14';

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

  /* ---------- Profil & Notifikasi Topbar (sinkron dua arah Popover <-> Drawer) ---------- */
  function inisialNama(nama) {
    return String(nama || 'BS').trim().split(/\s+/).slice(0, 2).map(function (w) { return w[0] ? w[0].toUpperCase() : ''; }).join('') || 'BS';
  }
  function sinkronkanTampilanProfil() {
    var ini = inisialNama(profilAktif.name);
    var namaDepan = profilAktif.name.split(/\s+/)[0] || 'Budi';
    var h1 = $('#h1-dasbor');
    if (h1) h1.textContent = 'Selamat Datang, ' + profilAktif.name;
    var avTop = $('#topUserAvatar'); if (avTop) avTop.textContent = ini;
    var nmTop = $('#topUserName'); if (nmTop) nmTop.textContent = profilAktif.name + ' · ' + profilAktif.role.split(' ')[0];
    var avPop = $('#popUserAvatar'); if (avPop) avPop.textContent = ini;
    var nmPop = $('#popUserName'); if (nmPop) nmPop.textContent = profilAktif.name;
    var rlPop = $('#popUserRole'); if (rlPop) rlPop.textContent = profilAktif.role + ' · ' + profilAktif.unit;
    var avKat = $('#katUserAvatarText'); if (avKat) avKat.textContent = ini;
    var nmKat = $('#katUserName'); if (nmKat) nmKat.textContent = profilAktif.name;
    var rlKat = $('#katUserRole'); if (rlKat) rlKat.textContent = profilAktif.role + ' · ' + profilAktif.unit;
    var chatFirst = $('#chatLog .og-chat-msg');
    if (chatFirst && chatFirst.hasAttribute('data-welcome-chat')) {
      chatFirst.textContent = 'Halo ' + namaDepan + '! Tanyakan soal tema, layout sasis/penuh, atau cara pasang di Google Apps Script.';
    }
  }
  OG._isiFormProfil = function () {
    var n = $('#prfNama'), r = $('#prfJabatan'), u = $('#prfUnit'), e = $('#prfEmail');
    if (n) n.value = profilAktif.name;
    if (r) r.value = profilAktif.role;
    if (u) u.value = profilAktif.unit;
    if (e) e.value = profilAktif.email;
  };
  OG._isiFormAgenda = function () {
    var tglInp = $('#mdlTgl');
    if (tglInp) tglInp.value = calSelectedIso || OG.date.format(calYear, calMonth, 11);
  };
  function perbaruiDotNotif() {
    var unread = $$('#topNotifList [data-notif-key].is-unread').length;
    var dot = $('#topNotifDot');
    if (dot) dot.hidden = unread === 0;
    var cnt = $('#topNotifCount');
    if (cnt) cnt.textContent = unread > 0 ? (unread + ' Baru') : 'Semua Dibaca';
  }
  function tandaiNotifDibaca(nid) {
    if (nid) {
      $$('[data-notif-key="' + nid + '"]').forEach(function (el) { el.classList.remove('is-unread'); });
    } else {
      $$('[data-notif-key].is-unread').forEach(function (el) { el.classList.remove('is-unread'); });
    }
    perbaruiDotNotif();
  }

  /* ---------- Animasi Count-up KPI Dasbor ---------- */
  function jalankanCountUp() {
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    $$('#page-dasbor .og-metric__value[data-countup]').forEach(function (el) {
      var target = parseFloat(el.getAttribute('data-countup') || '0');
      var suffix = el.getAttribute('data-suffix') || '';
      var dec = parseInt(el.getAttribute('data-decimals') || '0', 10);
      if (reduce || isNaN(target)) {
        el.textContent = target.toFixed(dec).replace('.', ',') + suffix;
        return;
      }
      var dur = 480;
      var start = performance.now();
      function step(now) {
        var t = Math.min(1, (now - start) / dur);
        var ease = 1 - Math.pow(1 - t, 3);
        var val = target * ease;
        el.textContent = val.toFixed(dec).replace('.', ',') + suffix;
        if (t < 1) requestAnimationFrame(step);
        else el.textContent = target.toFixed(dec).replace('.', ',') + suffix;
      }
      requestAnimationFrame(step);
    });
  }

  /* ---------- Callout Interaktif Titik Grafik Tren ---------- */
  function aktifkanTitikGrafik(pt) {
    var stage = pt.closest('.og-chart-stage');
    if (!stage) return;
    $$('.og-chart-pt', stage).forEach(function (p) { p.classList.remove('is-active'); });
    pt.classList.add('is-active');
    var tip = $('.og-chart-tip', stage);
    if (tip) {
      var lbl = pt.getAttribute('data-pt-label') || '';
      var val = pt.getAttribute('data-pt-val') || '';
      var xPct = parseFloat(pt.getAttribute('data-pt-x') || '50');
      var yPct = parseFloat(pt.getAttribute('data-pt-y') || '30');
      tip.textContent = lbl + ': ' + val;
      tip.style.left = Math.max(14, Math.min(86, xPct)) + '%';
      tip.style.top = Math.max(12, yPct) + '%';
      tip.hidden = false;
    }
  }
  function tutupCalloutGrafik(stage) {
    var ctx = stage || doc;
    $$('.og-chart-pt.is-active', ctx).forEach(function (p) { p.classList.remove('is-active'); });
    $$('.og-chart-tip', ctx).forEach(function (tip) { tip.hidden = true; });
  }
  OG._tutupCalloutGrafik = tutupCalloutGrafik;

  /* ---------- 1. Delegasi klik & pointer untuk komponen interaktif ---------- */
  var confirmTimers = new WeakMap();

  doc.addEventListener('mouseover', function (e) {
    var t = e.target;
    if (!(t instanceof Element)) return;
    var pt = t.closest('.og-chart-pt');
    if (pt) aktifkanTitikGrafik(pt);
  });
  doc.addEventListener('mouseout', function (e) {
    var t = e.target;
    if (!(t instanceof Element)) return;
    var stage = t.closest('.og-chart-stage');
    if (stage && (!e.relatedTarget || !(e.relatedTarget instanceof Element) || !stage.contains(e.relatedTarget))) {
      tutupCalloutGrafik(stage);
    }
  });
  doc.addEventListener('focusin', function (e) {
    var t = e.target;
    if (!(t instanceof Element)) return;
    var pt = t.closest('.og-chart-pt');
    if (pt) aktifkanTitikGrafik(pt);
  });

  doc.addEventListener('click', function (e) {
    var t = e.target;
    if (!(t instanceof Element)) return;

    if (!t.closest('.og-chart-stage')) tutupCalloutGrafik();
    var pt = t.closest('.og-chart-pt');
    if (pt) { aktifkanTitikGrafik(pt); return; }

    /* Legenda donat interaktif */
    var dLeg = t.closest('.og-donut-leg');
    if (dLeg) {
      var wrap = dLeg.closest('.og-donut-wrap');
      var hole = wrap ? $('.og-donut__hole', wrap) : null;
      var sudah = dLeg.classList.contains('is-active');
      if (wrap) $$('.og-donut-leg', wrap).forEach(function (b) { b.classList.remove('is-active'); b.setAttribute('aria-pressed', 'false'); });
      if (hole) {
        if (sudah) {
          hole.innerHTML = '<b>92%</b><span>Capaian</span>';
        } else {
          dLeg.classList.add('is-active');
          dLeg.setAttribute('aria-pressed', 'true');
          hole.innerHTML = '<b>' + esc(dLeg.getAttribute('data-donut-val') || '92%') + '</b><span>' + esc(dLeg.getAttribute('data-donut-lbl') || 'Capaian') + '</span>';
        }
      }
      return;
    }

    /* Toggle rentang grafik (7 Hari / 6 Bulan) + footer dinamis */
    var cr = t.closest('[data-chart-range]');
    if (cr) {
      var val = cr.getAttribute('data-chart-range');
      var grup = cr.closest('.og-segmented');
      if (grup) $$('[data-chart-range]', grup).forEach(function (b) { b.setAttribute('aria-pressed', b === cr ? 'true' : 'false'); });
      var kartu = cr.closest('.og-card') || doc;
      tutupCalloutGrafik(kartu);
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

    /* Interaksi chip filter contoh & kalender */
    var chipBtn = t.closest('button.og-chip:not(.og-chip--static)');
    if (chipBtn && chipBtn.parentElement) {
      $$('button.og-chip:not(.og-chip--static)', chipBtn.parentElement).forEach(function (c) {
        var on = c === chipBtn;
        c.classList.toggle('is-active', on);
        c.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      if (chipBtn.hasAttribute('data-cal-cat')) {
        calCat = chipBtn.getAttribute('data-cal-cat') || 'all';
        renderKalender();
      }
      return;
    }
    var grpBtn = t.closest('.og-btn-group > .og-btn');
    if (grpBtn && !grpBtn.hasAttribute('data-set-theme') && !grpBtn.hasAttribute('data-set-layout') && !grpBtn.hasAttribute('data-set-density') && !grpBtn.hasAttribute('data-set-nav-style')) {
      var bgWrap = grpBtn.closest('.og-btn-group');
      if (bgWrap && $('[aria-pressed]', bgWrap)) {
        $$('.og-btn', bgWrap).forEach(function (b) { b.setAttribute('aria-pressed', b === grpBtn ? 'true' : 'false'); });
        if (grpBtn.hasAttribute('data-cal-view')) {
          calView = grpBtn.getAttribute('data-cal-view') || 'month';
          renderKalender();
        }
        return;
      }
    }

    /* Notifikasi topbar & drawer (sinkron dua arah) */
    var nItem = t.closest('[data-notif-key]');
    if (nItem) {
      tandaiNotifDibaca(nItem.getAttribute('data-notif-key'));
      return;
    }
    if (t.closest('#btnMarkAllNotifTop') || t.closest('#btnReadAllNotif')) {
      tandaiNotifDibaca(null);
      OG.toast('Semua notifikasi ditandai sudah dibaca.', { type: 'info' });
      return;
    }

    /* Quick prompt & Reset pada dialog Asisten */
    var cpChip = t.closest('[data-chat-prompt]');
    if (cpChip) {
      kirimPesanAsisten(cpChip.getAttribute('data-chat-prompt'));
      return;
    }
    if (t.closest('#btnChatReset')) {
      var log = $('#chatLog');
      if (log) log.innerHTML = '<div class="og-chat-msg" data-welcome-chat>Halo ' + esc(profilAktif.name.split(' ')[0]) + '! Tanyakan soal tema, layout sasis/penuh, atau cara pasang di Google Apps Script.</div>';
      OG.toast('Percakapan asisten direset.', { type: 'info' });
      return;
    }

    /* Toggle tampilkan/sembunyikan PIN & Sandi Demo pada layar Login (lintas browser) */
    var secretTgl = t.closest('[data-toggle-secret]');
    if (secretTgl) {
      var targetInp = doc.getElementById(secretTgl.getAttribute('data-toggle-secret'));
      if (targetInp) {
        var lihat = !targetInp.classList.contains('is-revealed');
        targetInp.classList.toggle('is-revealed', lihat);
        renderSecretField(targetInp);
        secretTgl.textContent = lihat ? 'Sembunyikan' : 'Tampilkan';
        secretTgl.setAttribute('aria-pressed', lihat ? 'true' : 'false');
      }
      return;
    }

    /* Copy-to-Clipboard Field di Katalog */
    if (t.closest('#btnKatCopyUrl')) {
      var cu = $('#katCopyUrl');
      if (cu) salinTeks(cu.value, 'Tautan embed disalin ke papan klip.');
      return;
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

    /* Detail baris tabel -> buka Drawer dinamis */
    var detBtn = t.closest('[data-row-detail]');
    if (detBtn) {
      var tr = detBtn.closest('tr[data-row]');
      if (tr) bukaDrawerBaris(tr);
      return;
    }
    if (t.closest('#btnDrwSetujui') && barisDrawerAktif) {
      ubahStatusBaris(barisDrawerAktif, 'disetujui');
      bukaDrawerBaris(barisDrawerAktif);
      filterTabel();
      OG.toast('Status ' + (barisDrawerAktif.getAttribute('data-code') || 'berkas') + ' diubah ke Disetujui.', { type: 'success' });
      return;
    }

    /* Paginasi tabel nyata */
    var pgBtn = t.closest('[data-log-page]');
    if (pgBtn && !pgBtn.disabled) {
      logPage = parseInt(pgBtn.getAttribute('data-log-page'), 10) || 1;
      filterTabel();
      return;
    }

    /* Aksi massal tabel nyata (mengubah status & badge di DOM + Undo memulihkan) */
    var bulkBtn = t.closest('[data-bulk-status]');
    if (bulkBtn) {
      var statusBaru = bulkBtn.getAttribute('data-bulk-status');
      var terpilih = $$('#tblLogBody tr[data-row]:not([hidden]) .js-row-check:checked');
      if (!terpilih.length) return;
      var snapshot = terpilih.map(function (c) {
        var row = c.closest('tr[data-row]');
        return { row: row, prev: row.getAttribute('data-status') };
      });
      terpilih.forEach(function (c) {
        ubahStatusBaris(c.closest('tr[data-row]'), statusBaru);
        c.checked = false;
      });
      filterTabel();
      var ket = statusBaru === 'disetujui' ? 'disetujui secara massal' : 'dipindahkan ke arsip';
      OG.toast(snapshot.length + ' baris ' + ket + '.', {
        type: 'info',
        undo: true,
        onUndo: function () {
          snapshot.forEach(function (s) { ubahStatusBaris(s.row, s.prev); });
          filterTabel();
          OG.toast('Status ' + snapshot.length + ' baris dikembalikan.', { type: 'success' });
        }
      });
      return;
    }

    /* Aksi lampiran dokumen (Pratinjau & Hapus dengan Undo) */
    var attPv = t.closest('[data-att-preview]');
    if (attPv) {
      var aid = attPv.getAttribute('data-att-preview');
      var aObj = docAttachments.find(function (x) { return x.id === aid; });
      if (aObj) {
        var img = $('#pvDocImg');
        if (img) {
          if (aObj.dataUrl) { img.src = aObj.dataUrl; img.hidden = false; }
          else { img.hidden = true; img.removeAttribute('src'); }
        }
        var fn = $('#docFileName'); if (fn) fn.textContent = aObj.name + ' (' + aObj.size + ')';
        OG.toast('Menampilkan pratinjau: ' + aObj.name, { type: 'info' });
      }
      return;
    }
    var attRm = t.closest('[data-att-remove]');
    if (attRm) {
      var rid = attRm.getAttribute('data-att-remove');
      var idx = docAttachments.findIndex(function (x) { return x.id === rid; });
      if (idx >= 0) {
        var dihapus = docAttachments.splice(idx, 1)[0];
        renderLampiranDokumen();
        OG.toast('Lampiran "' + dihapus.name + '" dihapus.', {
          type: 'warning',
          undo: true,
          onUndo: function () {
            docAttachments.splice(Math.min(idx, docAttachments.length), 0, dihapus);
            renderLampiranDokumen();
            OG.toast('Lampiran "' + dihapus.name + '" dipulihkan.', { type: 'success' });
          }
        });
      }
      return;
    }

    /* Validasi & Setujui Dokumen */
    if (t.closest('#btnDocApprove')) {
      var stmt = $('#docVerifyStmt');
      var sf = $('#docStmtField');
      var curl = $('#docCloudUrl');
      var cf = $('#docCloudField');
      if (curl && curl.value.trim() && !/^https?:\/\/.+/i.test(curl.value.trim())) {
        if (cf) cf.classList.add('is-invalid');
        curl.focus();
        OG.toast('Tautan arsip cloud harus diawali http:// atau https://.', { type: 'danger' });
        return;
      }
      if (stmt && !stmt.checked) {
        if (sf) sf.classList.add('is-invalid');
        stmt.focus();
        OG.toast('Centang pernyataan verifikasi pemeriksa terlebih dahulu.', { type: 'warning' });
        return;
      }
      OG.toast('Dokumen terverifikasi, disetujui, dan disimpan ke arsip.', { type: 'success' });
      return;
    }

    /* Hapus agenda kalender dengan Undo */
    var calDel = t.closest('[data-cal-del]');
    if (calDel) {
      var evId = calDel.getAttribute('data-cal-del');
      var eIdx = AGENDA.findIndex(function (x) { return x.id === evId; });
      if (eIdx >= 0) {
        var evOld = AGENDA.splice(eIdx, 1)[0];
        renderKalender();
        renderMiniDanRange();
        OG.toast('Agenda "' + evOld.judul + '" dihapus.', {
          type: 'warning',
          undo: true,
          onUndo: function () {
            AGENDA.splice(Math.min(eIdx, AGENDA.length), 0, evOld);
            renderKalender();
            renderMiniDanRange();
            OG.toast('Agenda "' + evOld.judul + '" dipulihkan.', { type: 'success' });
          }
        });
      }
      return;
    }

    /* Muat contoh surat & Reset pada Cek Dokumen */
    if (t.closest('[data-doc-sample]')) { muatContohDokumen(false); return; }
    if (t.closest('#btnDocReset')) { muatContohDokumen(true); return; }

    /* Reset form dirty (termasuk output slider, aria-describedby & tagbox awal) */
    if (t.closest('[data-dirty-reset]')) {
      var f = $('form[data-dirty-watch]');
      if (f) {
        f.reset();
        $$('input.og-range[data-out]', f).forEach(function (rng) {
          var out = doc.getElementById(rng.getAttribute('data-out'));
          if (out) out.textContent = rng.value + (rng.getAttribute('data-unit') || '');
        });
        $$('[data-tagbox]', f).forEach(function (box) { pulihkanTagbox(box); });
        $$('.og-field.is-invalid', f).forEach(function (x) {
          x.classList.remove('is-invalid');
          var inp = $('input, select, textarea', x);
          var err = $('.og-error[id]', x);
          if (inp && err) setDescribedToken(inp, err.id, false);
          if (inp) inp.removeAttribute('aria-invalid');
        });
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
  });

  /* ---------- 2. Tab aksesibel & masking input rahasia lintas browser ---------- */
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
  doc.addEventListener('beforeinput', function (e) {
    var inp = e.target;
    if (!(inp instanceof HTMLInputElement) || !inp.hasAttribute('data-secret-field')) return;
    if (inp.classList.contains('is-revealed')) return;
    var cur = typeof inp._secretVal === 'string' ? inp._secretVal : '';
    var start = inp.selectionStart !== null ? inp.selectionStart : cur.length;
    var end = inp.selectionEnd !== null ? inp.selectionEnd : cur.length;
    var tp = e.inputType || '';
    if (tp === 'insertText') {
      var ins = e.data !== null && e.data !== undefined ? String(e.data) : '';
      if (inp.inputMode === 'numeric') ins = ins.replace(/\D+/g, '');
      var maxLen = inp.maxLength > 0 ? inp.maxLength : 128;
      var sisa = Math.max(0, maxLen - (cur.length - (end - start)));
      ins = ins.slice(0, sisa);
      e.preventDefault();
      inp._secretVal = cur.slice(0, start) + ins + cur.slice(end);
      renderSecretField(inp);
      var pos1 = start + ins.length;
      try { inp.setSelectionRange(pos1, pos1); } catch (err) { /* abaikan */ }
    } else if (tp === 'deleteContentBackward') {
      e.preventDefault();
      var pos2 = start;
      if (start !== end) { inp._secretVal = cur.slice(0, start) + cur.slice(end); }
      else if (start > 0) { inp._secretVal = cur.slice(0, start - 1) + cur.slice(end); pos2 = start - 1; }
      renderSecretField(inp);
      try { inp.setSelectionRange(pos2, pos2); } catch (err) { /* abaikan */ }
    } else if (tp === 'deleteContentForward') {
      e.preventDefault();
      if (start !== end) { inp._secretVal = cur.slice(0, start) + cur.slice(end); }
      else if (end < cur.length) { inp._secretVal = cur.slice(0, start) + cur.slice(end + 1); }
      renderSecretField(inp);
      try { inp.setSelectionRange(start, start); } catch (err) { /* abaikan */ }
    }
  });
  doc.addEventListener('paste', function (e) {
    var inp = e.target;
    if (!(inp instanceof HTMLInputElement) || !inp.hasAttribute('data-secret-field')) return;
    if (inp.classList.contains('is-revealed')) return;
    e.preventDefault();
    var clip = (e.clipboardData && e.clipboardData.getData('text')) || '';
    if (inp.inputMode === 'numeric') clip = clip.replace(/\D+/g, '');
    var cur = typeof inp._secretVal === 'string' ? inp._secretVal : '';
    var start = inp.selectionStart !== null ? inp.selectionStart : cur.length;
    var end = inp.selectionEnd !== null ? inp.selectionEnd : cur.length;
    var maxLen = inp.maxLength > 0 ? inp.maxLength : 128;
    var sisa = Math.max(0, maxLen - (cur.length - (end - start)));
    clip = clip.slice(0, sisa);
    inp._secretVal = cur.slice(0, start) + clip + cur.slice(end);
    renderSecretField(inp);
    var pos = start + clip.length;
    try { inp.setSelectionRange(pos, pos); } catch (err) { /* abaikan */ }
  });
  doc.addEventListener('copy', function (e) {
    var inp = e.target;
    if (inp instanceof HTMLInputElement && inp.hasAttribute('data-secret-field') && !inp.classList.contains('is-revealed')) {
      e.preventDefault();
    }
  });
  doc.addEventListener('cut', function (e) {
    var inp = e.target;
    if (inp instanceof HTMLInputElement && inp.hasAttribute('data-secret-field') && !inp.classList.contains('is-revealed')) {
      e.preventDefault();
    }
  });

  doc.addEventListener('keydown', function (e) {
    var pt = e.target && e.target.closest ? e.target.closest('.og-chart-pt') : null;
    if (pt) {
      var stage = pt.closest('.og-chart-stage');
      var pts = stage ? $$('.og-chart-pt', stage) : [];
      var pIdx = pts.indexOf(pt);
      if (e.key === 'ArrowRight' && pts.length) { e.preventDefault(); var nxPt = pts[(pIdx + 1) % pts.length]; nxPt.focus(); aktifkanTitikGrafik(nxPt); }
      else if (e.key === 'ArrowLeft' && pts.length) { e.preventDefault(); var pvPt = pts[(pIdx - 1 + pts.length) % pts.length]; pvPt.focus(); aktifkanTitikGrafik(pvPt); }
      return;
    }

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
  function setDescribedToken(el, token, tambah) {
    if (!el || !token) return;
    var cur = (el.getAttribute('aria-describedby') || '').trim().split(/\s+/).filter(Boolean);
    var idx = cur.indexOf(token);
    if (tambah && idx < 0) cur.push(token);
    else if (!tambah && idx >= 0) cur.splice(idx, 1);
    if (cur.length) el.setAttribute('aria-describedby', cur.join(' '));
    else el.removeAttribute('aria-describedby');
  }
  function validasiField(inp) {
    if (!inp || inp.disabled) return true;
    var fld = inp.closest('.og-field');
    var wajibOk = !inp.required || (inp.type === 'checkbox' ? inp.checked : String(inp.value || '').trim() !== '');
    var validOk = typeof inp.checkValidity !== 'function' || inp.checkValidity();
    var ok = wajibOk && validOk;
    if (fld) {
      fld.classList.toggle('is-invalid', !ok);
      var err = $('.og-error[id]', fld);
      if (err) setDescribedToken(inp, err.id, !ok);
    }
    if (!ok) inp.setAttribute('aria-invalid', 'true');
    else inp.removeAttribute('aria-invalid');
    return ok;
  }

  var autoSaveTimer = null;
  function tandaiAutoSaveStepper() {
    var el = $('#stepAutosave'); if (!el) return;
    el.classList.add('is-saving');
    el.textContent = 'Menyimpan draf...';
    clearTimeout(autoSaveTimer);
    autoSaveTimer = setTimeout(function () {
      el.classList.remove('is-saving');
      el.textContent = 'Draf tersimpan otomatis';
    }, 550);
  }

  doc.addEventListener('focusout', function (e) {
    var t = e.target;
    if (!(t instanceof Element)) return;
    if (t.closest('form[data-dirty-watch]') && t.matches('input, select, textarea')) validasiField(t);
  });

  doc.addEventListener('input', function (e) {
    var t = e.target;
    if (!(t instanceof Element)) return;
    if (t instanceof HTMLInputElement && t.hasAttribute('data-secret-field')) {
      if (t.classList.contains('is-revealed')) {
        t._secretVal = t.value;
      } else if (!/^\u2022*$/.test(t.value)) {
        var raw = t.value.replace(/\u2022/g, '');
        t._secretVal = (t._secretVal || '') + raw;
        renderSecretField(t);
      }
      return;
    }
    if (t.matches('input.og-range[data-out]')) {
      var out = doc.getElementById(t.getAttribute('data-out'));
      if (out) out.textContent = t.value + (t.getAttribute('data-unit') || '');
    }
    var fw = t.closest('form[data-dirty-watch]');
    if (fw) {
      var sb = $('#saveBar'); if (sb) sb.hidden = false;
      var fld = t.closest('.og-field');
      if (fld && fld.classList.contains('is-invalid')) validasiField(t);
    }
    if (t.closest('#formStepperSubmit')) tandaiAutoSaveStepper();
    if (t.id === 'logSearch') { logPage = 1; filterTabel(); }
    if (t.id === 'paletteInput') filterPalette(t.value);
    if (t.id === 'docNumber' || t.id === 'docTitle' || t.id === 'docSigner' || t.id === 'docDate' || t.id === 'docNotes') perbaruiPratinjauDokumen();
    if (t.id === 'docCloudUrl') {
      var cf = $('#docCloudField'); if (cf) cf.classList.remove('is-invalid');
    }
    if (t.id === 'a4Catatan') {
      var nb = $('#a4NoteBox');
      if (nb) {
        var val = t.value.trim();
        nb.hidden = !val;
        nb.innerHTML = '<strong>Catatan:</strong> ' + esc(val);
      }
    }
  });

  doc.addEventListener('change', function (e) {
    var t = e.target;
    if (!(t instanceof Element)) return;
    var fwCh = t.closest('form[data-dirty-watch]');
    if (fwCh) {
      var sbCh = $('#saveBar'); if (sbCh) sbCh.hidden = false;
      var fldCh = t.closest('.og-field'); if (fldCh && fldCh.classList.contains('is-invalid')) validasiField(t);
    }
    if (t.closest('#formStepperSubmit')) tandaiAutoSaveStepper();
    if (t.id === 'logStatus' || t.id === 'logUnit') { logPage = 1; filterTabel(); }
    if (t.id === 'logMobSort') {
      var parts = String(t.value || '1:asc').split(':');
      urutkanTabelLangsung(parseInt(parts[0], 10), parts[1] === 'desc' ? 'descending' : 'ascending');
    }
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
    if (t.id === 'docWatermarkToggle' || t.id === 'docSecretToggle') perbaruiModeRahasiaDok();
    if (t.id === 'docVerifyStmt') {
      var vb = $('#docVerifyBanner'), sf = $('#docStmtField');
      if (vb) vb.classList.toggle('is-verified', t.checked);
      if (sf && t.checked) sf.classList.remove('is-invalid');
    }
    if (t.id === 'docFileInput' && t.files && t.files[0]) prosesBerkasDokumen(t.files[0]);
    if (t.id === 'a4Periode') {
      var pt = $('#a4PeriodeText'); if (pt) pt.textContent = t.value;
    }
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
        if (!validasiField(inp) && !gagal) gagal = inp;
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
      var j = ($('#stepJudul') ? $('#stepJudul').value.trim() : '') || 'Usulan Digitalisasi Arsip Q4';
      var uRaw = ($('#stepUnit') ? $('#stepUnit').value : 'Unit Operasional').replace(/^Unit\s+/i, '');
      tambahBarisKeTabel({
        code: 'OG-' + (urutanKodeBerikutnya++),
        pic: profilAktif.name,
        aktivitas: j,
        unit: uRaw || 'Operasional',
        status: 'menunggu'
      });
      OG.toast('Usulan 3 langkah berhasil dikirim dan ditambahkan ke tabel.', { type: 'success' });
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
      logPage = 1;
      filterTabel();
      OG.closeDialog($('#dlgFilter'));
      OG.toast('Filter lanjutan diterapkan.', { type: 'info' });
      return;
    }
    if (f.id === 'formTambahAgenda') {
      e.preventDefault();
      var jdl = ($('#mdlJudul') ? $('#mdlJudul').value.trim() : '') || 'Koordinasi Unit Kerja';
      var tgl = ($('#mdlTgl') ? $('#mdlTgl').value : '') || calSelectedIso;
      var jam = ($('#mdlJam') ? $('#mdlJam').value.trim() : '') || '09:00–10:30';
      var kat = ($('#mdlKat') ? $('#mdlKat').value : 'primary');
      var unit = ($('#mdlUnit') ? $('#mdlUnit').value : 'Operasional');
      var p = OG.date.parse(tgl);
      AGENDA.push({
        id: 'ev-' + Date.now(),
        iso: OG.date.format(p.y, p.m, p.d),
        jam: jam,
        judul: jdl,
        unit: unit,
        warna: kat
      });
      calYear = p.y;
      calMonth = p.m;
      calSelectedIso = OG.date.format(p.y, p.m, p.d);
      renderKalender();
      renderMiniDanRange();
      f.reset();
      var tglInp = $('#mdlTgl'); if (tglInp) tglInp.value = calSelectedIso;
      OG.closeDialog($('#dlgStandar'));
      OG.toast('Agenda "' + jdl + '" berhasil ditambahkan.', { type: 'success' });
      return;
    }
    if (f.id === 'formEditProfil') {
      e.preventDefault();
      var n = $('#prfNama'), r = $('#prfJabatan'), u = $('#prfUnit'), em = $('#prfEmail');
      if (n && n.value.trim()) profilAktif.name = n.value.trim();
      if (r && r.value.trim()) profilAktif.role = r.value.trim();
      if (u && u.value.trim()) profilAktif.unit = u.value.trim();
      if (em && em.value.trim()) profilAktif.email = em.value.trim();
      sinkronkanTampilanProfil();
      OG.closeDialog($('#dlgEditProfil'));
      OG.toast('Profil pengguna berhasil diperbarui.', { type: 'success' });
      return;
    }
    if (f.id === 'chatForm') {
      e.preventDefault();
      var inp = $('#chatInput');
      if (!inp || !inp.value.trim()) return;
      var q = inp.value.trim();
      inp.value = '';
      kirimPesanAsisten(q);
      return;
    }
    if (f.id === 'loginForm') {
      e.preventDefault();
      var panelEmail = $('#panelLoginEmail');
      var nama = profilAktif.name;
      if (panelEmail && !panelEmail.hidden) {
        var u = $('#loginUser');
        if (u && u.value.trim()) nama = u.value.trim();
      }
      OG.go('dasbor');
      OG.toast('Selamat datang kembali, ' + nama + '.', { type: 'success' });
    }
  });

  function kirimPesanAsisten(q) {
    if (!q) return;
    tambahPesanChat(q, true);
    var balas = 'Ringkasan Origami v1.1.2: capaian saat ini 94,6% dengan 12 item menunggu tinjauan. Gunakan Ctrl+K untuk berpindah halaman cepat.';
    if (/tema|warna|gelap|sumi|washi|menu|pita/i.test(q)) balas = 'Origami menyediakan 5 tema (Momiji, Nila, Sakura, Sumi gelap, dan Washi hangat) serta 2 gaya menu (Nomor / Ikon) lewat tombol Tampilan atau Katalog UI Kit.';
    else if (/layout|sasis|penuh|embed/i.test(q)) balas = 'Origami mendukung layout Sasis (chassis), Layar Penuh (full), dan mode ?embed=1 untuk penyematan di Google Sites.';
    else if (/gas|apps script/i.test(q)) balas = 'Folder gas/ berisi Code.gs, Index.html, dan PANDUAN-GAS.md siap salin untuk Google Apps Script HtmlService.';
    else if (/cetak|a4|csv|tsv/i.test(q)) balas = 'Buka Katalog UI Kit bagian 08 untuk mencetak Lembar Laporan A4 terisolasi, menyalin TSV, atau mengunduh CSV.';
    setTimeout(function () { tambahPesanChat(balas, false); }, 220);
  }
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

  /* ---------- 5. Tabel Data: filter, sort, paginasi, drawer, & bulk ---------- */
  var STATUS_META = {
    disetujui: { label: 'Disetujui', cls: 'og-badge--approved' },
    proses:    { label: 'Proses',    cls: 'og-badge--process' },
    menunggu:  { label: 'Menunggu',  cls: 'og-badge--waiting' },
    arsip:     { label: 'Arsip',     cls: 'og-badge--archive' }
  };
  function ubahStatusBaris(tr, statusBaru) {
    if (!tr || !STATUS_META[statusBaru]) return;
    tr.setAttribute('data-status', statusBaru);
    var tdSt = tr.querySelector('[data-label="Status"]');
    if (tdSt) {
      var m = STATUS_META[statusBaru];
      tdSt.innerHTML = '<span class="og-badge ' + m.cls + '">' + m.label + '</span>';
    }
  }
  function bukaDrawerBaris(tr) {
    barisDrawerAktif = tr;
    var kode = tr.getAttribute('data-code') || 'OG-2601';
    var pic = tr.getAttribute('data-pic') || 'Sari Wulandari';
    var akt = tr.getAttribute('data-act') || 'Verifikasi laporan';
    var unit = tr.getAttribute('data-unit') || 'Keuangan';
    var st = tr.getAttribute('data-status') || 'disetujui';
    var meta = STATUS_META[st] || STATUS_META.disetujui;
    var dk = $('#drwKode'), da = $('#drwAktivitas'), dp = $('#drwPic'), du = $('#drwUnit'), ds = $('#drwStatus'), btnAp = $('#btnDrwSetujui');
    if (dk) dk.textContent = 'Kode ' + kode;
    if (da) da.textContent = akt;
    if (dp) dp.textContent = pic;
    if (du) du.textContent = unit;
    if (ds) ds.innerHTML = '<span class="og-badge ' + meta.cls + '">' + meta.label + '</span>';
    if (btnAp) btnAp.hidden = (st === 'disetujui');
    OG.openDialog('dlgDrawer');
  }
  function tambahBarisKeTabel(item) {
    var body = $('#tblLogBody'); if (!body) return;
    var meta = STATUS_META[item.status] || STATUS_META.menunggu;
    var tr = doc.createElement('tr');
    tr.setAttribute('data-row', '');
    tr.setAttribute('data-code', item.code);
    tr.setAttribute('data-pic', item.pic);
    tr.setAttribute('data-act', item.aktivitas);
    tr.setAttribute('data-status', item.status);
    tr.setAttribute('data-unit', item.unit);
    tr.innerHTML =
      '<td data-label="Pilih"><label class="og-check"><input type="checkbox" class="js-row-check" aria-label="Pilih ' + esc(item.code) + '"></label></td>' +
      '<td data-label="Kode" class="og-mono">' + esc(item.code) + '</td>' +
      '<td data-label="PIC"><b>' + esc(item.pic) + '</b></td>' +
      '<td data-label="Aktivitas">' + esc(item.aktivitas) + '</td>' +
      '<td data-label="Unit">' + esc(item.unit) + '</td>' +
      '<td data-label="Status"><span class="og-badge ' + meta.cls + '">' + meta.label + '</span></td>' +
      '<td data-label="Aksi" class="og-right"><button type="button" class="og-btn og-btn--xs og-btn--ghost" data-row-detail>Rincian</button></td>';
    var firstData = $('tr[data-row]', body);
    body.insertBefore(tr, firstData || null);
    logPage = 1;
    filterTabel();
  }
  function filterTabel() {
    var body = $('#tblLogBody'); if (!body) return;
    var q = ($('#logSearch') ? $('#logSearch').value : '').trim().toLowerCase();
    var st = $('#logStatus') ? $('#logStatus').value : '';
    var un = $('#logUnit') ? $('#logUnit').value : '';
    var semua = $$('tr[data-row]', body);
    var cocokList = semua.filter(function (tr) {
      var cocokQ = !q || tr.textContent.toLowerCase().indexOf(q) >= 0;
      var cocokS = !st || tr.getAttribute('data-status') === st;
      var cocokU = !un || tr.getAttribute('data-unit') === un;
      return cocokQ && cocokS && cocokU;
    });
    var totalCocok = cocokList.length;
    var totalHal = Math.max(1, Math.ceil(totalCocok / LOG_PAGE_SIZE));
    if (logPage > totalHal) logPage = totalHal;
    if (logPage < 1) logPage = 1;
    var startIdx = (logPage - 1) * LOG_PAGE_SIZE;
    var endIdx = startIdx + LOG_PAGE_SIZE;
    var halamanSet = new Set(cocokList.slice(startIdx, endIdx));

    semua.forEach(function (tr) {
      tr.hidden = !halamanSet.has(tr);
    });
    var tampil = halamanSet.size;
    $$('tr.og-table__group', body).forEach(function (g) { g.hidden = tampil === 0; });
    var empty = $('#tblLogEmpty');
    if (empty) empty.hidden = tampil > 0;
    var cnt = $('#logCount');
    if (cnt) {
      cnt.textContent = totalCocok === semua.length
        ? ('Menampilkan ' + tampil + ' dari ' + semua.length + ' catatan aktivitas (Hal ' + logPage + '/' + totalHal + ')')
        : ('Menampilkan ' + tampil + ' dari ' + totalCocok + ' hasil filter (' + semua.length + ' total)');
    }
    renderPagerTabel(totalHal);
    perbaruiBulkBar();
  }
  function renderPagerTabel(totalHal) {
    var pager = $('#logPager'); if (!pager) return;
    var html = '<button type="button" data-log-page="' + (logPage - 1) + '"' + (logPage <= 1 ? ' disabled' : '') + ' aria-label="Halaman sebelumnya"><svg class="og-icon" aria-hidden="true"><use href="#i-chevron-left"/></svg></button>';
    for (var i = 1; i <= totalHal; i++) {
      html += '<button type="button" data-log-page="' + i + '"' + (i === logPage ? ' aria-current="page"' : '') + '>' + i + '</button>';
    }
    html += '<button type="button" data-log-page="' + (logPage + 1) + '"' + (logPage >= totalHal ? ' disabled' : '') + ' aria-label="Halaman berikutnya"><svg class="og-icon" aria-hidden="true"><use href="#i-chevron-right"/></svg></button>';
    pager.innerHTML = html;
  }
  function urutkanTabelLangsung(col, arah) {
    $$('#tblLog thead th').forEach(function (h) { h.removeAttribute('aria-sort'); });
    var thTarget = $('#tblLog thead th[data-col-idx="' + col + '"]');
    if (thTarget) thTarget.setAttribute('aria-sort', arah);
    var body = $('#tblLogBody'); if (!body) return;
    var rows = $$('tr[data-row]', body);
    rows.sort(function (a, b) {
      var ta = (a.children[col] ? a.children[col].textContent : '').trim().toLowerCase();
      var tb = (b.children[col] ? b.children[col].textContent : '').trim().toLowerCase();
      return arah === 'ascending' ? ta.localeCompare(tb, 'id') : tb.localeCompare(ta, 'id');
    });
    var empty = $('#tblLogEmpty');
    rows.forEach(function (r) { body.insertBefore(r, empty || null); });
    filterTabel();
  }
  function urutkanTabel(btn) {
    var col = parseInt(btn.getAttribute('data-sort-col'), 10);
    var th = btn.closest('th');
    var arah = th && th.getAttribute('aria-sort') === 'ascending' ? 'descending' : 'ascending';
    urutkanTabelLangsung(col, arah);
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

  /* ---------- 6. Cek Dokumen (preview, zoom, rotasi, rahasia, lampiran, SHA-256) ---------- */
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
  function perbaruiModeRahasiaDok() {
    var wmTgl = $('#docWatermarkToggle');
    var secTgl = $('#docSecretToggle');
    var wmEl = $('#docWatermark');
    var banner = $('#docVerifyBanner');
    var isSecret = !!(secTgl && secTgl.checked);
    var showWm = !!(wmTgl && wmTgl.checked) || isSecret;
    if (banner) banner.classList.toggle('is-secret', isSecret);
    if (wmEl) {
      wmEl.hidden = !showWm;
      wmEl.classList.toggle('is-secret', isSecret);
      wmEl.textContent = isSecret ? 'RAHASIA · TERBATAS' : 'TERVERIFIKASI';
    }
  }
  function renderLampiranDokumen() {
    var list = $('#docAttachmentList'); if (!list) return;
    if (!docAttachments.length) {
      list.innerHTML = '<p class="og-hint">Belum ada lampiran tersimpan. Unggah berkas atau muat contoh surat.</p>';
      return;
    }
    list.innerHTML = docAttachments.map(function (a) {
      return '<div class="og-att-item">' +
        '<span class="og-badge og-badge--neutral">' + esc(a.type) + '</span>' +
        '<div class="og-grow"><b class="og-att-item__name">' + esc(a.name) + '</b><p class="og-hint">' + esc(a.size) + '</p></div>' +
        '<button type="button" class="og-btn og-btn--xs" data-att-preview="' + esc(a.id) + '">Pratinjau</button>' +
        '<button type="button" class="og-btn og-btn--xs og-btn--ghost" data-att-remove="' + esc(a.id) + '" aria-label="Hapus ' + esc(a.name) + '"><svg class="og-icon" aria-hidden="true"><use href="#i-trash"/></svg></button>' +
      '</div>';
    }).join('');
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
  function muatContohDokumen(isReset) {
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
    var img = $('#pvDocImg'); if (img) { img.hidden = true; img.removeAttribute('src'); }
    var stmt = $('#docVerifyStmt'); if (stmt) stmt.checked = false;
    var sec = $('#docSecretToggle'); if (sec) sec.checked = false;
    var vb = $('#docVerifyBanner'); if (vb) { vb.classList.remove('is-verified'); vb.classList.remove('is-secret'); }
    var curl = $('#docCloudUrl'); if (curl) curl.value = '';
    var cf = $('#docCloudField'); if (cf) cf.classList.remove('is-invalid');
    var sf = $('#docStmtField'); if (sf) sf.classList.remove('is-invalid');
    docAttachments = [
      { id: 'att-1', name: 'surat-tugas-verifikasi-q4-2026.pdf', size: '184 KB', type: 'PDF', dataUrl: '' },
      { id: 'att-2', name: 'lampiran-checklist-arsip-q4.pdf', size: '96 KB', type: 'PDF', dataUrl: '' }
    ];
    renderLampiranDokumen();
    docState.page = 1; docState.zoom = 100; docState.rot = 0;
    var wmTgl = $('#docWatermarkToggle'); if (wmTgl) wmTgl.checked = true;
    perbaruiModeRahasiaDok();
    perbaruiPratinjauDokumen();
    terapkanTransformDok();
    OG.toast(isReset ? 'Formulir dokumen direset ke bawaan.' : 'Contoh surat tugas berhasil dimuat.', { type: isReset ? 'info' : 'success' });
  }
  function prosesBerkasDokumen(file) {
    var fi = $('#docFileInput');
    if (!/\.(pdf|png|jpe?g)$/i.test(file.name)) {
      if (fi) fi.value = '';
      OG.toast('Format berkas tidak didukung. Gunakan PDF, PNG, atau JPG.', { type: 'danger' });
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      if (fi) fi.value = '';
      OG.toast('Ukuran berkas melebihi batas maksimal 10 MB.', { type: 'danger' });
      return;
    }
    var kb = Math.max(1, Math.round(file.size / 1024));
    var fn = $('#docFileName');
    if (fn) fn.textContent = file.name + ' (' + kb + ' KB)';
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

    if (/\.(png|jpe?g)$/i.test(file.name)) {
      OG.imageToDataURL(file, { maxWidth: 1080, quality: 0.82 }).then(function (res) {
        var compKb = Math.max(1, Math.round(res.bytes / 1024));
        var sizeLabel = compKb + ' KB · ' + res.width + '×' + res.height + 'px';
        docAttachments.unshift({ id: 'att-' + Date.now(), name: file.name, size: sizeLabel, type: 'IMG', dataUrl: res.dataUrl });
        renderLampiranDokumen();
        var img = $('#pvDocImg');
        if (img) { img.src = res.dataUrl; img.hidden = false; }
        OG.toast('Gambar dikompresi lokal (' + sizeLabel + ') dan siap dipratinjau.', { type: 'success' });
      }).catch(function () {
        OG.toast('Berkas gambar ditambahkan ke daftar lampiran.', { type: 'info' });
      });
    } else {
      var imgPdf = $('#pvDocImg');
      if (imgPdf) { imgPdf.hidden = true; imgPdf.removeAttribute('src'); }
      docAttachments.unshift({ id: 'att-' + Date.now(), name: file.name, size: kb + ' KB', type: 'PDF', dataUrl: '' });
      renderLampiranDokumen();
      OG.toast('Berkas PDF "' + file.name + '" siap diverifikasi.', { type: 'info' });
    }
    if (fi) fi.value = '';
  }
  function hashFallback(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    var hex = (h >>> 0).toString(16).padStart(8, '0');
    return (hex + hex + hex + hex + hex + hex + hex + hex).slice(0, 64);
  }

  /* ---------- 7. Kalender Multi-Bulan, 3 Mode Tampilan, Filter Kategori & Range ---------- */
  function agendaTersaring() {
    return AGENDA.filter(function (a) { return calCat === 'all' || a.warna === calCat; });
  }
  function renderKalender() {
    var judulBln = OG.date.monthName(calMonth) + ' ' + calYear;
    var hUtama = $('#h-cal-utama'); if (hUtama) hUtama.textContent = judulBln;
    var hMini = $('#h-cal-mini-month'); if (hMini) hMini.textContent = OG.date.monthShort(calMonth) + ' ' + calYear;
    var bAgenda = $('#calBadgeMonth'); if (bAgenda) bAgenda.textContent = OG.date.monthShort(calMonth) + ' ' + calYear;
    var navBadge = $('#navCalBadge'); if (navBadge) navBadge.textContent = String(AGENDA.length);

    var grid = $('#calGrid');
    var altPane = $('#calAltPane');
    var weekdays = $('#calWeekdays');
    var semua = agendaTersaring();

    if (calView === 'month') {
      if (weekdays) weekdays.hidden = false;
      if (grid) grid.hidden = false;
      if (altPane) altPane.hidden = true;
      if (grid) {
        var firstDow = OG.date.dow(calYear, calMonth, 1);
        var jmlHari = OG.date.daysInMonth(calYear, calMonth);
        var prevBln = OG.date.addMonths(calYear, calMonth, -1);
        var hariPrev = OG.date.daysInMonth(prevBln.y, prevBln.m);
        var html = '';
        for (var p = firstDow - 1; p >= 0; p--) {
          var dPrev = hariPrev - p;
          html += '<button type="button" class="og-cal__day is-muted" disabled aria-label="' + dPrev + ' ' + OG.date.monthName(prevBln.m) + '"><span class="og-cal__num">' + dPrev + '</span></button>';
        }
        for (var d = 1; d <= jmlHari; d++) {
          var iso = OG.date.format(calYear, calMonth, d);
          var evs = semua.filter(function (a) { return a.iso === iso; });
          var cls = 'og-cal__day' + (iso === '2026-12-11' ? ' is-today' : '') + (iso === calSelectedIso ? ' is-selected' : '');
          var pills = evs.slice(0, 2).map(function (a) {
            var pc = a.warna === 'accent' ? ' og-cal__pill--accent' : (a.warna === 'violet' ? ' og-cal__pill--violet' : '');
            return '<span class="og-cal__pill' + pc + '">' + esc(a.judul) + '</span>';
          }).join('');
          if (evs.length > 2) pills += '<span class="og-cal__more">+' + (evs.length - 2) + ' lagi</span>';
          var dots = evs.length ? ('<span class="og-cal__dots" aria-hidden="true">' + evs.slice(0, 4).map(function (a) {
            var dc = a.warna === 'accent' ? ' og-cal__dot--accent' : (a.warna === 'violet' ? ' og-cal__dot--violet' : '');
            return '<span class="og-cal__dot' + dc + '"></span>';
          }).join('') + '</span>') : '';
          html += '<button type="button" class="' + cls + '" data-cal-iso="' + iso + '" aria-pressed="' + (iso === calSelectedIso ? 'true' : 'false') + '" aria-label="' + OG.date.label(iso) + (evs.length ? ', ' + evs.length + ' agenda' : '') + '"><span class="og-cal__num">' + d + '</span>' + pills + dots + '</button>';
        }
        var totalSel = firstDow + jmlHari;
        var sisaSel = (7 - (totalSel % 7)) % 7;
        var nextBln = OG.date.addMonths(calYear, calMonth, 1);
        for (var n = 1; n <= sisaSel; n++) {
          html += '<button type="button" class="og-cal__day is-muted" disabled aria-label="' + n + ' ' + OG.date.monthName(nextBln.m) + '"><span class="og-cal__num">' + n + '</span></button>';
        }
        grid.innerHTML = html;
      }
    } else {
      if (weekdays) weekdays.hidden = true;
      if (grid) grid.hidden = true;
      if (altPane) {
        altPane.hidden = false;
        var daftar = [];
        if (calView === 'week') {
          var basis = calSelectedIso || OG.date.format(calYear, calMonth, 1);
          for (var i = 0; i < 7; i++) {
            var hariIso = OG.date.addDays(basis, i);
            var evHari = semua.filter(function (a) { return a.iso === hariIso; });
            daftar.push({ iso: hariIso, items: evHari });
          }
          altPane.innerHTML = daftar.map(function (grp) {
            var isi = grp.items.length
              ? grp.items.map(renderKartuAgenda).join('')
              : '<p class="og-hint">Tidak ada agenda terjadwal.</p>';
            return '<div class="og-cal-group"><div class="og-cal-group__head">' + esc(OG.date.dayShort(grp.iso) + ', ' + OG.date.label(grp.iso)) + '</div>' + isi + '</div>';
          }).join('');
        } else {
          var prefix = String(calYear).padStart(4, '0') + '-' + String(calMonth).padStart(2, '0') + '-';
          var evBulan = semua.filter(function (a) { return a.iso.indexOf(prefix) === 0; }).sort(function (a, b) { return a.iso.localeCompare(b.iso); });
          altPane.innerHTML = evBulan.length
            ? evBulan.map(renderKartuAgenda).join('')
            : '<div class="og-empty"><svg class="og-icon" aria-hidden="true"><use href="#i-calendar"/></svg><b>Belum ada agenda pada bulan ini</b><p>Klik Tambah Jadwal untuk membuat agenda baru.</p></div>';
        }
      }
    }
    renderAgenda(calSelectedIso);
  }
  function renderKartuAgenda(a) {
    var ac = a.warna === 'accent' ? ' og-agenda-item--accent' : (a.warna === 'violet' ? ' og-agenda-item--violet' : '');
    var pa = OG.date.parse(a.iso);
    var tglPendek = pa.d + ' ' + OG.date.monthShort(pa.m);
    return '<div class="og-agenda-item' + ac + '">' +
      '<span class="og-agenda-item__time">' + esc(tglPendek) + ' · ' + esc(a.jam) + '</span>' +
      '<div class="og-grow"><b>' + esc(a.judul) + '</b><p class="og-hint">Unit ' + esc(a.unit) + '</p></div>' +
      '<button type="button" class="og-btn og-btn--xs og-btn--ghost" data-cal-del="' + esc(a.id) + '" aria-label="Hapus agenda ' + esc(a.judul) + '"><svg class="og-icon" aria-hidden="true"><use href="#i-trash"/></svg></button>' +
    '</div>';
  }
  function renderAgenda(iso) {
    var list = $('#calAgendaList'); if (!list) return;
    var semua = agendaTersaring();
    var prefix = String(calYear).padStart(4, '0') + '-' + String(calMonth).padStart(2, '0') + '-';
    var items = iso
      ? semua.filter(function (a) { return a.iso === iso; })
      : semua.filter(function (a) { return a.iso.indexOf(prefix) === 0; }).sort(function (a, b) { return a.iso.localeCompare(b.iso); });
    var lbl = $('#calAgendaLabel');
    if (lbl) lbl.textContent = iso ? ('Agenda ' + OG.date.label(iso)) : ('Semua Agenda ' + OG.date.monthName(calMonth) + ' ' + calYear);
    if (!items.length) {
      list.innerHTML = '<div class="og-empty"><svg class="og-icon" aria-hidden="true"><use href="#i-calendar"/></svg><b>Tidak ada agenda</b><p>Tidak ada jadwal tercatat untuk pilihan tanggal/filter ini.</p></div>';
      return;
    }
    list.innerHTML = items.map(renderKartuAgenda).join('');
  }
  function renderMiniDanRange() {
    var firstDow = OG.date.dow(calYear, calMonth, 1);
    var jmlHari = OG.date.daysInMonth(calYear, calMonth);
    var totalSel = firstDow + jmlHari;
    var sisaSel = (7 - (totalSel % 7)) % 7;

    var mini = $('#calMiniGrid');
    if (mini) {
      var mh = '';
      for (var p = 0; p < firstDow; p++) mh += '<span class="og-cal__day is-muted" aria-hidden="true"><span class="og-cal__num">·</span></span>';
      for (var d = 1; d <= jmlHari; d++) {
        var iso = OG.date.format(calYear, calMonth, d);
        mh += '<button type="button" class="og-cal__day' + (iso === '2026-12-11' ? ' is-today' : '') + (iso === calSelectedIso ? ' is-selected' : '') + '" data-cal-iso="' + iso + '" aria-label="' + OG.date.label(iso) + '" aria-pressed="' + (iso === calSelectedIso ? 'true' : 'false') + '"><span class="og-cal__num">' + d + '</span></button>';
      }
      for (var x = 0; x < sisaSel; x++) mh += '<span class="og-cal__day is-muted" aria-hidden="true"><span class="og-cal__num">·</span></span>';
      mini.innerHTML = mh;
    }
    var rg = $('#calRangeGrid');
    if (rg) {
      var a = rangeStartIso <= (rangeEndIso || rangeStartIso) ? rangeStartIso : rangeEndIso;
      var b = rangeStartIso <= (rangeEndIso || rangeStartIso) ? (rangeEndIso || rangeStartIso) : rangeStartIso;
      var rh = '';
      for (var q = 0; q < firstDow; q++) rh += '<span class="og-cal__day is-muted" aria-hidden="true"><span class="og-cal__num">·</span></span>';
      for (var i = 1; i <= jmlHari; i++) {
        var rIso = OG.date.format(calYear, calMonth, i);
        var edge = (rIso === a || rIso === b);
        var mid = (rIso > a && rIso < b);
        var rc = 'og-cal__day' + (edge ? ' is-range-edge' : (mid ? ' is-in-range' : ''));
        rh += '<button type="button" class="' + rc + '" data-range-iso="' + rIso + '" aria-label="Pilih rentang ' + OG.date.label(rIso) + '" aria-pressed="' + ((edge || mid) ? 'true' : 'false') + '"><span class="og-cal__num">' + i + '</span></button>';
      }
      for (var y = 0; y < sisaSel; y++) rh += '<span class="og-cal__day is-muted" aria-hidden="true"><span class="og-cal__num">·</span></span>';
      rg.innerHTML = rh;
      var pa = OG.date.parse(a), pb = OG.date.parse(b);
      var diff = Math.round((Date.UTC(pb.y, pb.m - 1, pb.d) - Date.UTC(pa.y, pa.m - 1, pa.d)) / 86400000) + 1;
      var out = $('#calRangeOut');
      if (out) out.textContent = OG.date.shortLabel(a) + ' – ' + OG.date.shortLabel(b) + ' (' + diff + ' hari)';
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
    var embedAktif = root.getAttribute('data-embed') === '1';
    var pertama = true;
    var jmlCocok = 0;
    $$('.og-palette__item', list).forEach(function (item) {
      var disembunyiEmbed = embedAktif && item.hasAttribute('data-embed-hide');
      var cocok = !disembunyiEmbed && (!k || item.textContent.toLowerCase().indexOf(k) >= 0);
      item.hidden = !cocok;
      item.classList.toggle('is-active', cocok && pertama);
      if (cocok) { pertama = false; jmlCocok++; }
    });
    var emp = $('#paletteEmpty');
    if (emp) emp.hidden = jmlCocok > 0;
  }
  OG._filterPalette = filterPalette;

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
        var aman = /^[=+\-@\t\r]/.test(sel) ? ("'" + sel) : sel;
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
    var bind = function (id, fn) { var el = doc.getElementById(id); if (el) el.addEventListener('click', fn); };
    bind('docZoomIn', function () { docState.zoom = Math.min(130, docState.zoom + 10); terapkanTransformDok(); });
    bind('docZoomOut', function () { docState.zoom = Math.max(70, docState.zoom - 10); terapkanTransformDok(); });
    bind('docRotateL', function () { docState.rot = (docState.rot - 90) % 360; terapkanTransformDok(); });
    bind('docRotateR', function () { docState.rot = (docState.rot + 90) % 360; terapkanTransformDok(); });
    bind('docPagePrev', function () { docState.page = 1; terapkanTransformDok(); });
    bind('docPageNext', function () { docState.page = 2; terapkanTransformDok(); });

    bind('calShowAll', function () { calSelectedIso = ''; renderKalender(); renderMiniDanRange(); });
    bind('calPrevMonth', function () {
      var prev = OG.date.addMonths(calYear, calMonth, -1);
      calYear = prev.y; calMonth = prev.m; calSelectedIso = '';
      renderKalender(); renderMiniDanRange();
    });
    bind('calNextMonth', function () {
      var next = OG.date.addMonths(calYear, calMonth, 1);
      calYear = next.y; calMonth = next.m; calSelectedIso = '';
      renderKalender(); renderMiniDanRange();
    });
    bind('calTodayBtn', function () {
      calYear = 2026; calMonth = 12; calSelectedIso = '2026-12-11';
      renderKalender(); renderMiniDanRange();
    });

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
      var cd = t.closest('[data-cal-iso]');
      if (cd) {
        calSelectedIso = cd.getAttribute('data-cal-iso') || '';
        renderKalender(); renderMiniDanRange();
        return;
      }
      var rd = t.closest('[data-range-iso]');
      if (rd) {
        var iso = rd.getAttribute('data-range-iso') || '2026-12-08';
        if (!rangeEndIso || rangeStartIso !== rangeEndIso) { rangeStartIso = iso; rangeEndIso = iso; }
        else { rangeEndIso = iso; }
        renderMiniDanRange();
      }
    });

    /* Navigasi keyboard di dalam Command Palette */
    var pi = $('#paletteInput');
    if (pi) {
      pi.addEventListener('keydown', function (e) {
        var vis = $$('#paletteList .og-palette__item:not([hidden])').filter(function (x) { return x.offsetParent !== null; });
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

    /* Reset filter saat Command Palette ditutup */
    var pal = $('#dlgPalette');
    if (pal) {
      pal.addEventListener('close', function () { if (pi) { pi.value = ''; filterPalette(''); } });
    }

    sinkronkanTampilanProfil();
    perbaruiDotNotif();
    renderKalender();
    renderMiniDanRange();
    renderHeatmapDanMatriks();
    renderLampiranDokumen();
    filterTabel();
    filterPalette('');
    terapkanTransformDok();
    perbaruiModeRahasiaDok();
    perbaruiPratinjauDokumen();
    jalankanCountUp();

    doc.addEventListener('og:route', function (ev) {
      if (ev.detail && ev.detail.route === 'dokumen') terapkanTransformDok();
      if (ev.detail && ev.detail.route === 'dasbor') jalankanCountUp();
    });
  });

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', OG._mulai);
  else OG._mulai();
})();
