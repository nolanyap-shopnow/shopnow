/* Shopee-style location picker: Region > Province > City/Municipality > Barangay.
   Data: Philippine Standard Geographic Code (PSGC) from https://psgc.gitlab.io/api/ (free, no key).
   Lists are cached in sessionStorage so each one downloads only once per visit. */
(function () {
  var form = document.querySelector('[data-address-form]');
  if (!form) return;

  var API = 'https://psgc.gitlab.io/api/';
  var NCR = '130000000';
  var LEVELS = ['region', 'province', 'city', 'barangay'];
  var TITLE = { region: 'Region', province: 'Province', city: 'City / Municipality', barangay: 'Barangay' };

  var sheet = document.querySelector('[data-loc-sheet]');
  var listEl = sheet.querySelector('[data-loc-list]');
  var trailEl = sheet.querySelector('[data-loc-trail]');
  var headEl = sheet.querySelector('[data-loc-head]');
  var msgEl = sheet.querySelector('[data-loc-msg]');
  var searchEl = sheet.querySelector('[data-loc-search]');
  var textEl = form.querySelector('[data-loc-text]');
  var manualBox = form.querySelector('[data-loc-manual]');

  var saved = {};           // what is in the form now
  LEVELS.forEach(function (l) {
    var name = form.elements[l].value;
    if (name) saved[l] = { code: form.elements[l + '_code'].value, name: name };
  });
  var draft = {};           // what the user is picking in the sheet
  var level = 'region';
  var options = [];
  var cache = {};
  var lastFocus = null;

  /* ---------- data ---------- */
  function get(path) {
    if (cache[path]) return Promise.resolve(cache[path]);
    try { var c = sessionStorage.getItem('psgc:' + path); if (c) { cache[path] = JSON.parse(c); return Promise.resolve(cache[path]); } } catch (e) {}
    return fetch(API + path).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (d) { cache[path] = d; try { sessionStorage.setItem('psgc:' + path, JSON.stringify(d)); } catch (e) {} return d; });
  }
  function byName(a, b) { return a.name.localeCompare(b.name); }
  function regionCities(rc) { return get('regions/' + rc + '/cities-municipalities/'); }

  function load(lv) {
    if (lv === 'region') {
      return get('regions/').then(function (d) {
        return d.map(function (r) { return { code: r.code, name: r.code === NCR ? 'Metro Manila' : r.name, sub: r.regionName }; }).sort(byName);
      });
    }
    var rc = draft.region.code;
    if (lv === 'province') {
      if (rc === NCR) return Promise.resolve([{ code: 'NCR', name: 'Metro Manila', sub: 'National Capital Region' }]);
      return Promise.all([get('regions/' + rc + '/provinces/'), regionCities(rc)]).then(function (res) {
        var out = res[0].map(function (p) { return { code: p.code, name: p.name }; });
        // cities that belong to no province (rare) are listed as their own "province"
        res[1].forEach(function (c) { if (!c.provinceCode) out.push({ code: 'IC-' + c.code, name: c.name, sub: 'Independent city', city: c }); });
        return out.sort(byName);
      });
    }
    if (lv === 'city') {
      var pc = draft.province.code;
      return regionCities(rc).then(function (d) {
        return d.filter(function (c) {
          if (rc === NCR) return true;
          if (pc.indexOf('IC-') === 0) return 'IC-' + c.code === pc;
          return c.provinceCode === pc;
        }).map(function (c) { return { code: c.code, name: c.name, sub: c.isCity ? 'City' : 'Municipality' }; }).sort(byName);
      });
    }
    return get('cities-municipalities/' + draft.city.code + '/barangays/').then(function (d) {
      return d.map(function (b) { return { code: b.code, name: b.name }; }).sort(function (a, b) {
        return a.name.localeCompare(b.name, undefined, { numeric: true });   // Barangay 2 before Barangay 10
      });
    });
  }

  /* ---------- UI ---------- */
  function norm(s) { return (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
  function li(cls, text) { var n = document.createElement('li'); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }

  function renderTrail() {
    trailEl.textContent = '';
    LEVELS.forEach(function (l) {
      if (!draft[l] && l !== level) return;
      var item = li(l === level ? 'on' : '');
      var b = document.createElement('button'); b.type = 'button';
      b.innerHTML = '<small></small><span></span>';
      b.firstChild.textContent = TITLE[l];
      b.lastChild.textContent = draft[l] ? draft[l].name : 'Select ' + TITLE[l];
      b.addEventListener('click', function () { if (l !== level) show(l); });
      item.appendChild(b); trailEl.appendChild(item);
    });
  }

  function renderList() {
    var q = norm(searchEl.value.trim());
    listEl.textContent = '';
    var shown = options.filter(function (o) { return !q || norm(o.name).indexOf(q) > -1; });
    shown.forEach(function (o) {
      var item = li(''); var b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'option');
      var picked = draft[level] && draft[level].code === o.code;
      if (picked) { b.className = 'on'; b.setAttribute('aria-selected', 'true'); }
      var nm = document.createElement('span'); nm.textContent = o.name; b.appendChild(nm);
      if (o.sub) { var sm = document.createElement('small'); sm.textContent = o.sub; b.appendChild(sm); }
      b.addEventListener('click', function () { choose(o); });
      item.appendChild(b); listEl.appendChild(item);
    });
    if (!shown.length && options.length) listEl.appendChild(li('loc-empty', 'No match for "' + searchEl.value.trim() + '"'));
  }

  function message(html) { msgEl.hidden = !html; msgEl.innerHTML = html || ''; }

  function show(lv) {
    level = lv; options = []; searchEl.value = '';
    searchEl.placeholder = 'Search ' + TITLE[lv];
    headEl.textContent = TITLE[lv];
    renderTrail(); listEl.textContent = '';
    message('<span class="spin"></span> Loading…');
    load(lv).then(function (opts) {
      if (level !== lv) return;            // user moved on while loading
      message(''); options = opts;
      // only one choice (e.g. Metro Manila) -> pick it automatically
      if (opts.length === 1 && lv !== 'barangay') { choose(opts[0]); return; }
      renderList();
      var on = listEl.querySelector('button.on'); if (on) on.scrollIntoView({ block: 'center' });
      if (window.matchMedia('(hover: hover)').matches) searchEl.focus();
    }).catch(function () {
      if (level !== lv) return;
      message('We couldn\'t load the location list. Check your internet connection.<div class="loc-msg-actions"><button type="button" class="btn btn-sm btn-primary" data-loc-retry>Try again</button><button type="button" class="btn btn-sm btn-outline-secondary" data-loc-manual-on>Type it manually</button></div>');
    });
  }

  function choose(o) {
    draft[level] = { code: o.code, name: o.name };
    var i = LEVELS.indexOf(level);
    LEVELS.slice(i + 1).forEach(function (l) { delete draft[l]; });
    if (level === 'barangay') { commit(); close(); return; }
    show(LEVELS[i + 1]);
  }

  function commit() {
    LEVELS.forEach(function (l) {
      form.elements[l].value = draft[l] ? draft[l].name : '';
      form.elements[l + '_code'].value = draft[l] ? draft[l].code : '';
    });
    saved = JSON.parse(JSON.stringify(draft));
    paintText();
  }
  function paintText() {
    var parts = LEVELS.map(function (l) { return form.elements[l].value; }).filter(Boolean);
    textEl.textContent = parts.length ? parts.join(', ') : 'Select your location';
    textEl.classList.toggle('ph', !parts.length);
  }

  function open() {
    if (!manualBox.hidden) return;
    lastFocus = document.activeElement;
    draft = JSON.parse(JSON.stringify(saved));
    sheet.hidden = false; document.body.classList.add('sheet-open');
    requestAnimationFrame(function () { sheet.classList.add('show'); });
    // start where the user left off
    var start = 'region';
    if (draft.city) start = 'barangay'; else if (draft.province) start = 'city'; else if (draft.region) start = 'province';
    show(start);
  }
  function close() {
    sheet.classList.remove('show'); document.body.classList.remove('sheet-open');
    setTimeout(function () { sheet.hidden = true; }, 250);
    if (lastFocus) lastFocus.focus();
  }

  function manualMode() {
    close();
    manualBox.hidden = false;
    form.querySelector('[data-loc-open]').hidden = true;
    manualBox.querySelectorAll('[data-manual]').forEach(function (inp) {
      var l = inp.dataset.manual;
      inp.value = form.elements[l].value;
      inp.addEventListener('input', function () { form.elements[l].value = inp.value.trim(); form.elements[l + '_code'].value = ''; });
    });
  }

  /* ---------- events ---------- */
  form.querySelector('[data-loc-open]').addEventListener('click', open);
  sheet.querySelector('[data-loc-close]').addEventListener('click', close);
  sheet.addEventListener('click', function (e) {
    if (e.target === sheet) close();
    if (e.target.closest('[data-loc-retry]')) show(level);
    if (e.target.closest('[data-loc-manual-on]')) manualMode();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !sheet.hidden) close(); });
  searchEl.addEventListener('input', renderList);
  searchEl.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); var first = listEl.querySelector('button'); if (first) first.click(); }
  });

  // "×" buttons clear their field
  form.addEventListener('click', function (e) {
    var x = e.target.closest('[data-clear]'); if (!x) return;
    e.preventDefault();
    var inp = x.parentNode.querySelector('input'); inp.value = ''; inp.focus();
  });
  // postal code: digits only
  form.elements.postal_code.addEventListener('input', function () { this.value = this.value.replace(/\D/g, '').slice(0, 4); });

  // friendly checks before sending (the server checks again)
  form.addEventListener('submit', function (e) {
    if (e.submitter && e.submitter.getAttribute('form')) return;   // the Delete button belongs to another form
    var miss = LEVELS.some(function (l) { return !form.elements[l].value; });
    if (miss) { e.preventDefault(); if (manualBox.hidden) open(); else manualBox.querySelector('input').focus(); return; }
    var bad = ['full_name', 'phone', 'postal_code', 'street'].filter(function (n) { return !form.elements[n].checkValidity(); })[0];
    if (bad) { e.preventDefault(); form.elements[bad].focus(); form.elements[bad].closest('.uline').classList.add('invalid'); }
  });
  form.addEventListener('input', function (e) { var u = e.target.closest('.uline'); if (u) u.classList.remove('invalid'); });
})();
