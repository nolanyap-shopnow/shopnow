const APP_BASE = document.body.dataset.base || '/';
const IN_APP = document.body.classList.contains('is-app');   // running inside the Cordova shell
const REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const CAN_HOVER = window.matchMedia && matchMedia('(hover: hover)').matches;
if (!IN_APP && 'serviceWorker' in navigator) { navigator.serviceWorker.register(APP_BASE + 'service-worker.js').catch(()=>{}); }
/* Inside the ShopNow app, assets/js/core.js loads the push script once it knows who is logged in. */
async function enableBrowserNotifications(){
 if(!('Notification' in window)){alert('Browser notifications are not supported.');return;}
 const permission=await Notification.requestPermission();
 if(permission==='granted') new Notification('ShopNow notifications enabled',{body:'You may receive order updates while this page is open.'});
}

/* ---------------------------------------------------------------
   Mobile menu (off-canvas sidebar)
---------------------------------------------------------------- */
document.addEventListener('click', function (e) {
  if (e.target.closest('[data-nav-toggle]')) document.body.classList.toggle('nav-open');
  else if (e.target.closest('.scrim') || e.target.closest('.sidebar a')) document.body.classList.remove('nav-open');
});

/* small helpers */
function okImg(src) { return /^https?:\/\//i.test(src || '') || /^assets\//i.test(src || ''); }
function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }

/* ---------------------------------------------------------------
   Toast
---------------------------------------------------------------- */
var toast = (function () {
  var box, timer;
  return function (msg, isErr) {
    if (!box) { box = el('div', 'toast-box'); box.setAttribute('role', 'status'); box.appendChild(el('i')); box.appendChild(el('span')); document.body.appendChild(box); }
    box.classList.toggle('err', !!isErr);
    box.firstChild.textContent = isErr ? '!' : '✓';
    box.lastChild.textContent = msg;
    requestAnimationFrame(function () { box.classList.add('show'); });
    clearTimeout(timer); timer = setTimeout(function () { box.classList.remove('show'); }, 2600);
  };
})();

/* ---------------------------------------------------------------
   Favourites: saved on this device only (localStorage)
---------------------------------------------------------------- */
var Favs = (function () {
  var KEY = 'shopnow_favs';
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } }
  function save(a) { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {} }
  function strip(favs) {
    var box = document.getElementById('fav-strip'); if (!box) return;
    box.textContent = '';
    if (!favs.length) { box.appendChild(el('p', 'fav-empty', 'Tap the heart on a product to save it here.')); return; }
    favs.slice(-4).reverse().forEach(function (f) {
      var a = el('a', 'fav-item'); a.href = APP_BASE + 'product.html?id=' + encodeURIComponent(f.id);
      var t = el('span', 'fav-thumb');
      if (okImg(f.img)) { var im = document.createElement('img'); im.src = f.img; im.alt = ''; t.appendChild(im); } else { t.textContent = (f.name || '?').charAt(0).toUpperCase(); }
      a.appendChild(t); a.appendChild(el('span', 'fav-name', f.name)); box.appendChild(a);
    });
  }
  function paint() {
    var favs = load(), has = function (id) { return favs.some(function (f) { return String(f.id) === String(id); }); };
    document.querySelectorAll('.p-card .heart').forEach(function (btn) {
      var on = has(btn.closest('.p-card').dataset.id);
      btn.classList.toggle('on', on); btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    document.querySelectorAll('[data-fav]').forEach(function (btn) {
      var on = has(btn.dataset.fav);
      btn.classList.toggle('on', on); btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      var label = btn.querySelector('span'); if (label) label.textContent = on ? 'Saved' : 'Save';
    });
    strip(favs);
  }
  function toggle(id, name, img, btn) {
    var favs = load(), i = favs.findIndex(function (f) { return String(f.id) === String(id); });
    if (i > -1) favs.splice(i, 1); else favs.push({ id: String(id), name: name, img: img });
    save(favs); paint();
    if (btn) { btn.classList.remove('pop'); void btn.offsetWidth; btn.classList.add('pop'); }
    toast(i > -1 ? 'Removed from favourites' : 'Saved to favourites');
  }
  document.addEventListener('click', function (e) {
    var h = e.target.closest('.p-card .heart');
    if (h) { var c = h.closest('.p-card'); toggle(c.dataset.id, c.dataset.name, c.dataset.img, h); return; }
    var f = e.target.closest('[data-fav]');
    if (f) toggle(f.dataset.fav, f.dataset.favName, f.dataset.favImg, f);
  });
  document.addEventListener('DOMContentLoaded', paint);
  return { paint: paint };
})();

/* ---------------------------------------------------------------
   Reveal on scroll — elements arrive with a motion-blur streak
---------------------------------------------------------------- */
var Reveal = (function () {
  function done(n) { n.removeAttribute('data-reveal'); n.classList.remove('shown'); n.style.removeProperty('--d'); }
  if (REDUCED || !('IntersectionObserver' in window)) {
    return { watch: function (root) { (root || document).querySelectorAll('[data-reveal]').forEach(done); } };
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      var n = en.target; io.unobserve(n); n.classList.add('shown');
      // hand control back to normal CSS (hover, tilt) once the entrance finishes
      n.addEventListener('animationend', function () { done(n); }, { once: true });
      setTimeout(function () { done(n); }, 2500);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  return { watch: function (root) { (root || document).querySelectorAll('[data-reveal]').forEach(function (n) { io.observe(n); }); } };
})();
document.addEventListener('DOMContentLoaded', function () { Reveal.watch(); });

/* ---------------------------------------------------------------
   3D tilt on product cards (mouse only)
---------------------------------------------------------------- */
if (CAN_HOVER && !REDUCED) {
  document.addEventListener('mousemove', function (e) {
    var c = e.target.closest('[data-tilt]'); if (!c || c.hasAttribute('data-reveal')) return;
    var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    c.style.transform = 'perspective(900px) rotateY(' + (x * 7).toFixed(2) + 'deg) rotateX(' + (-y * 7).toFixed(2) + 'deg) translateY(-6px)';
  });
  document.addEventListener('mouseout', function (e) {
    var c = e.target.closest('[data-tilt]');
    if (c && !c.contains(e.relatedTarget)) c.style.transform = '';
  });
}

/* ---------------------------------------------------------------
   Overlay (used by the lightbox and the quick view)
---------------------------------------------------------------- */
function makeOverlay(extraClass) {
  var ov = el('div', 'overlay ' + (extraClass || ''));
  ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
  var close = el('button', 'overlay-close', '×'); close.type = 'button'; close.setAttribute('aria-label', 'Close');
  ov.appendChild(close); document.body.appendChild(ov);
  var lastFocus = null;
  var api = {
    node: ov, closeBtn: close,
    open: function () { lastFocus = document.activeElement; document.body.classList.add('locked'); requestAnimationFrame(function () { ov.classList.add('open'); close.focus(); }); },
    close: function () { ov.classList.remove('open'); document.body.classList.remove('locked'); if (api.onclose) api.onclose(); if (lastFocus) lastFocus.focus(); },
    isOpen: function () { return ov.classList.contains('open'); }
  };
  close.addEventListener('click', api.close);
  ov.addEventListener('click', function (e) { if (e.target === ov) api.close(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && api.isOpen()) api.close(); });
  return api;
}

/* ---------------------------------------------------------------
   Lightbox (full-screen viewer, page blurs behind it)
---------------------------------------------------------------- */
var Lightbox = (function () {
  var ov, img, count, prev, next, list = [], idx = 0, name = '';
  function build() {
    ov = makeOverlay('lightbox');
    img = el('img', 'lightbox-img'); ov.node.appendChild(img);
    prev = el('button', 'lb-nav lb-prev'); prev.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m15 18-6-6 6-6"/></svg>'; prev.setAttribute('aria-label', 'Previous image');
    next = el('button', 'lb-nav lb-next'); next.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m9 18 6-6-6-6"/></svg>'; next.setAttribute('aria-label', 'Next image');
    count = el('span', 'lb-count');
    ov.node.appendChild(prev); ov.node.appendChild(next); ov.node.appendChild(count);
    prev.addEventListener('click', function () { show(idx - 1); });
    next.addEventListener('click', function () { show(idx + 1); });
    document.addEventListener('keydown', function (e) {
      if (!ov.isOpen()) return;
      if (e.key === 'ArrowLeft') show(idx - 1); else if (e.key === 'ArrowRight') show(idx + 1);
    });
    swipe(ov.node, function (d) { show(idx + d); });
  }
  function show(i) {
    idx = (i + list.length) % list.length;
    img.style.filter = 'blur(10px)'; img.style.opacity = '.4';
    var src = list[idx];
    var pre = new Image(); pre.onload = pre.onerror = function () { img.src = src; img.alt = name; img.style.filter = ''; img.style.opacity = ''; }; pre.src = src;
    count.textContent = (idx + 1) + ' / ' + list.length;
    var multi = list.length > 1; prev.hidden = next.hidden = count.hidden = !multi;
  }
  return {
    open: function (images, start, title) {
      if (!images || !images.length) return;
      if (!ov) build();
      list = images; name = title || ''; show(start || 0); ov.open();
    }
  };
})();

/* swipe helper: calls fn(+1) for a left swipe and fn(-1) for a right swipe */
function swipe(node, fn) {
  var x0 = null, y0 = null;
  node.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  node.addEventListener('touchend', function (e) {
    if (x0 === null) return;
    var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) fn(dx < 0 ? 1 : -1);
  }, { passive: true });
}

/* ---------------------------------------------------------------
   Product gallery: thumbnails, dots, arrows, hover-zoom, swipe,
   keyboard, full-screen — slides change with a motion-blur sweep
---------------------------------------------------------------- */
function initGallery(root) {
  (root || document).querySelectorAll('[data-gallery]').forEach(function (g) {
    if (g.dataset.ready) return; g.dataset.ready = '1';
    var images = []; try { images = JSON.parse(g.dataset.images || '[]'); } catch (e) {}
    var stage = g.querySelector('[data-stage]'), idx = 0, busy = false;
    var name = g.dataset.name || '';

    function sync() {
      g.querySelectorAll('[data-go]').forEach(function (b) {
        var on = +b.dataset.go === idx; b.classList.toggle('on', on);
        if (b.classList.contains('pd-thumb')) b.setAttribute('aria-selected', on ? 'true' : 'false');
      });
    }
    function go(n, dir) {
      if (images.length < 2 || busy) return;
      n = (n + images.length) % images.length; if (n === idx) return;
      dir = dir || (n > idx ? 1 : -1);
      stage.classList.remove('zoom');
      var old = stage.querySelector('.slide'), fresh = el('div', 'slide');
      var im = document.createElement('img'); im.src = images[n]; im.alt = name; fresh.appendChild(im);
      if (REDUCED) { old.replaceWith(fresh); idx = n; sync(); return; }
      busy = true;
      old.classList.add(dir > 0 ? 'out-next' : 'out-prev');
      fresh.classList.add(dir > 0 ? 'in-next' : 'in-prev');
      stage.insertBefore(fresh, stage.firstChild);
      setTimeout(function () { old.remove(); fresh.className = 'slide'; busy = false; }, 600);
      idx = n; sync();
    }
    g.addEventListener('click', function (e) {
      var t;
      if ((t = e.target.closest('[data-go]'))) { go(+t.dataset.go); return; }
      if (e.target.closest('[data-prev]')) { go(idx - 1, -1); return; }
      if (e.target.closest('[data-next]')) { go(idx + 1, 1); return; }
      if (e.target.closest('[data-expand]')) { Lightbox.open(images, idx, name); return; }
      if (e.target.closest('[data-stage]') && images.length && !e.target.closest('button')) {
        stage.classList.toggle('zoom'); zoomAt(e);
      }
    });
    function zoomAt(e) {
      var r = stage.getBoundingClientRect(), img = stage.querySelector('.slide img'); if (!img) return;
      img.style.setProperty('--zx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
      img.style.setProperty('--zy', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
    }
    stage.addEventListener('mousemove', function (e) { if (stage.classList.contains('zoom')) zoomAt(e); });
    stage.addEventListener('mouseleave', function () { stage.classList.remove('zoom'); });
    stage.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { go(idx + 1, 1); e.preventDefault(); }
      else if (e.key === 'ArrowLeft') { go(idx - 1, -1); e.preventDefault(); }
      else if (e.key === 'Enter' && images.length) Lightbox.open(images, idx, name);
    });
    swipe(stage, function (d) { go(idx + d, d); });
  });
}
document.addEventListener('DOMContentLoaded', function () { initGallery(); });

/* ---------------------------------------------------------------
   Quantity stepper (−  01  +)
---------------------------------------------------------------- */
function pad(n) { return n < 10 ? '0' + n : String(n); }
document.addEventListener('click', function (e) {
  var b = e.target.closest('[data-stepper] [data-step]'); if (!b) return;
  var input = b.parentNode.querySelector('input'), min = +input.min || 1, max = +input.max || 99;
  var v = Math.min(max, Math.max(min, (parseInt(input.value, 10) || 1) + +b.dataset.step));
  input.value = pad(v);
  input.classList.remove('tick'); void input.offsetWidth; input.classList.add('tick');
  syncStepper(b.parentNode);
});
function syncStepper(s) {
  var input = s.querySelector('input'), v = parseInt(input.value, 10) || 1;
  s.querySelector('[data-step="-1"]').disabled = v <= (+input.min || 1);
  s.querySelector('[data-step="1"]').disabled = v >= (+input.max || 99);
}
document.addEventListener('change', function (e) {
  var s = e.target.closest('[data-stepper]'); if (!s) return;
  var input = e.target, v = Math.min(+input.max || 99, Math.max(+input.min || 1, parseInt(input.value, 10) || 1));
  input.value = pad(v); syncStepper(s);
});
function initSteppers(root) { (root || document).querySelectorAll('[data-stepper]').forEach(syncStepper); }
document.addEventListener('DOMContentLoaded', function () { initSteppers(); });

/* ---------------------------------------------------------------
   Add to cart without leaving the page + "fly to cart" animation.
   Falls back to a normal form post if anything goes wrong.
---------------------------------------------------------------- */
function flyToCart(fromImg) {
  var chip = document.querySelector('[data-cart-chip]');
  if (!fromImg || !chip || REDUCED || !fromImg.animate) return;
  var a = fromImg.getBoundingClientRect(), b = chip.getBoundingClientRect();
  if (!a.width) return;
  var f = fromImg.cloneNode(); f.className = 'fly'; f.removeAttribute('style');
  var size = Math.min(a.width, a.height, 160);
  Object.assign(f.style, { left: (a.left + a.width / 2 - size / 2) + 'px', top: (a.top + a.height / 2 - size / 2) + 'px', width: size + 'px', height: size + 'px' });
  document.body.appendChild(f);
  var dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
  f.animate([
    { transform: 'translate(0,0) scale(1)', filter: 'blur(0)', opacity: 1 },
    { transform: 'translate(' + dx * .45 + 'px,' + (dy * .45 - 80) + 'px) scale(.6)', filter: 'blur(3px)', opacity: .95, offset: .5 },
    { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.12)', filter: 'blur(6px)', opacity: .3 }
  ], { duration: 800, easing: 'cubic-bezier(.5,0,.3,1)' }).onfinish = function () {
    f.remove(); chip.classList.remove('bump'); void chip.offsetWidth; chip.classList.add('bump');
  };
}
/* "Add to cart" forms are sent through the REST API by assets/js/core.js (it calls flyToCart above). */

/* Forms marked data-once (checkout) can only be sent once: stops double orders on slow connections. */
document.addEventListener('submit', function (e) {
  var form = e.target.closest('form[data-once]'); if (!form) return;
  if (form.dataset.sent) { e.preventDefault(); return; }
  form.dataset.sent = '1';
  var btn = e.submitter || form.querySelector('[type=submit], button:not([type])');
  if (btn) {
    // keep the button's name/value in the request even though it gets disabled
    if (btn.name) { var h = document.createElement('input'); h.type = 'hidden'; h.name = btn.name; h.value = btn.value; form.appendChild(h); }
    setTimeout(function () { btn.disabled = true; btn.textContent = 'Please wait…'; }, 0);
  }
});

/* ---------------------------------------------------------------
   Quick view: opens the product viewer in a pop-up over a
   blurred page (product data from GET api/products.php?id=...)
---------------------------------------------------------------- */
var QuickView = (function () {
  var ov, panel;
  function build() {
    ov = makeOverlay('quickview');
    panel = el('div', 'qv-panel'); ov.node.appendChild(panel);
    panel.appendChild(ov.closeBtn);   // close button sits inside the panel
    ov.onclose = function () { setTimeout(function () { if (!ov.isOpen()) clear(); }, 400); };
  }
  function clear() { Array.prototype.slice.call(panel.children).forEach(function (c) { if (c !== ov.closeBtn) c.remove(); }); }
  return {
    open: function (id) {
      if (!ov) build();
      clear();
      var loading = el('div', 'qv-loading'); loading.appendChild(el('div', 'spinner')); panel.appendChild(loading);
      ov.open();
      SN.api('GET', 'products.php?id=' + encodeURIComponent(id)).then(function (r) {
        loading.remove();
        var wrap = el('div');
        wrap.innerHTML = r.ok ? SN.productDetail(r.data.data, SN.session, true)
          : '<div class="empty-state"><h5>Product not found</h5><p>' + SN.esc(r.data.message || 'It may have been removed by the seller.') + '</p></div>';
        panel.appendChild(wrap);
        initGallery(wrap); initSteppers(wrap); Favs.paint();
      });
    }
  };
})();
document.addEventListener('click', function (e) {
  var q = e.target.closest('[data-quick]'); if (!q) return;
  e.preventDefault(); QuickView.open(q.dataset.quick);
});

/* Lets assets/js/core.js and the page scripts re-run the effects on content they just drew. */
window.SNUI = { refresh: function (root) { Reveal.watch(root); initGallery(root); initSteppers(root); Favs.paint(); } };
