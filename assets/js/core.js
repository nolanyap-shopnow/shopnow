/* ShopNow front end: shared code for every .html page.
   The pages are plain HTML. All data comes from the PHP back end through the JSON REST API in /api/.
   This file:
     - SN.api(method, path, body)  calls the API (GET, POST, PUT, DELETE)
     - SN.boot({...})              loads who is logged in (GET api/session.php), checks the role,
                                   and draws the shared layout (sidebar + top bar) around the page
     - small helpers (escape, money, dates, badges, pagination) and the product card / product viewer templates */
(function () {
  'use strict';
  var script = document.currentScript;
  var BASE = script.src.replace(/assets\/js\/core\.js.*$/, '');          // absolute address of the site root
  var BASE_PATH = new URL(BASE).pathname;                                 // e.g. "/" or "/shopnow/"
  /* Page names without ".html": GitHub Pages serves "login.html" at "/login" too, so links leave ".html" out. */
  function pageKey(p) {
    p = String(p || '').split(/[?#]/)[0].replace(/^\.\//, '').replace(/\.html$/, '');
    if (p === '' || p.slice(-1) === '/') p += 'index';
    return p;
  }
  var HERE = pageKey(location.pathname.slice(BASE_PATH.length));   // e.g. "seller/orders"
  var IN_APP = /ShopNowApp/.test(navigator.userAgent);
  /* The back end (PHP REST API) can be on another website (Z.com) than these pages (GitHub Pages). */
  var API = (window.SHOPNOW_API || (BASE + 'api/')).replace(/\/?$/, '/');
  var TOKEN_KEY = 'shopnow_token';
  function getToken() { try { return localStorage.getItem(TOKEN_KEY) || ''; } catch (e) { return ''; } }
  function setToken(t) { try { if (t) localStorage.setItem(TOKEN_KEY, t); else localStorage.removeItem(TOKEN_KEY); } catch (e) {} }

  document.body.dataset.base = BASE_PATH;
  if (IN_APP) document.body.classList.add('is-app');

  /* ---------------- icons (same set as before) ---------------- */
  var ICONS = {
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
    bag: '<path d="M6 7h12l1 13H5z"/><path d="M9 7a3 3 0 0 1 6 0"/>',
    cart: '<circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2 3h3l2.4 11.5a2 2 0 0 0 2 1.5h7.7a2 2 0 0 0 2-1.5L21 8H6"/>',
    bell: '<path d="M18 9a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20a7 7 0 0 1 14 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7"/><path d="M18 14a7 7 0 0 1 4 6"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/>',
    box: '<path d="m21 8-9-5-9 5v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
    check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/>',
    receipt: '<path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
    clipboard: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>',
    login: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="m10 17-5-5 5-5M5 12h12"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    heart: '<path d="M20.8 5.6a5.2 5.2 0 0 0-7.4 0L12 7l-1.4-1.4a5.2 5.2 0 0 0-7.4 7.4L12 21.7l8.8-8.7a5.2 5.2 0 0 0 0-7.4z"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    arrow: '<path d="M7 17 17 7M8 7h9v9"/>',
    left: '<path d="m15 18-6-6 6-6"/>',
    right: '<path d="m9 18 6-6-6-6"/>',
    expand: '<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    zoom: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M11 8v6M8 11h6"/>',
    truck: '<path d="M3 6h11v10H3zM14 9h4l3 3v4h-7"/><circle cx="7" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/>',
    cash: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 10v4M18 10v4"/>',
    pin: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    store: '<path d="M3 9 4.5 4h15L21 9"/><path d="M4 9v11h16V9"/><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/><path d="M10 20v-5h4v5"/>',
    wallet: '<path d="M3 7a2 2 0 0 1 2-2h13v4"/><path d="M3 7v11a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2z"/><circle cx="16" cy="14.5" r="1.3"/>',
    card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>'
  };
  function icon(name, size) {
    size = size || 19;
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
  }

  /* ---------------- small helpers ---------------- */
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function money(n) { return '₱' + Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function parseDate(s) { return s ? new Date(String(s).replace(' ', 'T')) : null; }
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function fmtDate(s, withTime) {
    var d = parseDate(s); if (!d || isNaN(d)) return esc(s || '');
    var out = MONTHS[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear();
    if (withTime) { var h = d.getHours(), m = d.getMinutes(); out += ' ' + ((h % 12) || 12) + ':' + (m < 10 ? '0' : '') + m + ' ' + (h < 12 ? 'AM' : 'PM'); }
    return out;
  }
  function firstLetter(s) { return (String(s || '?').charAt(0) || '?').toUpperCase(); }
  /* full address of a page or file; "seller/orders.html?tab=x" becomes ".../seller/orders?tab=x" */
  function url(path) {
    var p = String(path || '').replace(/^\//, '').replace(/^\.\//, '');
    p = p.replace(/(^|\/)index\.html(?=$|[?#])/, '$1').replace(/\.html(?=$|[?#])/, '');
    return BASE + p;
  }
  function qs(name) { return new URLSearchParams(location.search).get(name); }
  /* this page's address with some query values changed ("" or null removes one) */
  function withQs(changes) {
    var p = new URLSearchParams(location.search);
    Object.keys(changes).forEach(function (k) { var v = changes[k]; if (v === '' || v == null) p.delete(k); else p.set(k, v); });
    var s = p.toString(); return location.pathname + (s ? '?' + s : '');
  }
  function statusBadge(st) {
    var c = { Pending: 'warn', Processing: 'info', Shipped: 'info', Completed: 'ok', Cancelled: 'bad' }[st] || '';
    return '<span class="tag ' + c + '">' + esc(st) + '</span>';
  }
  function paymentBadge(ps) {
    var m = { unpaid: ['', 'Unpaid'], pending: ['warn', 'Awaiting payment'], paid: ['ok', 'Paid'], failed: ['bad', 'Payment failed'], refunded: ['', 'Refunded'] }[ps] || ['', ps];
    return '<span class="tag ' + m[0] + '">' + esc(m[1]) + '</span>';
  }
  function pagination(page, pages) {
    if (pages <= 1) return '';
    var h = '<nav class="mt-3"><ul class="pagination flex-wrap">';
    for (var i = 1; i <= pages; i++) h += '<li class="page-item ' + (i === page ? 'active' : '') + '"><a class="page-link" href="' + esc(withQs({ page: i })) + '">' + i + '</a></li>';
    return h + '</ul></nav>';
  }
  /* shows a Bootstrap alert inside box (or clears it) */
  function alertIn(box, text, type) {
    if (typeof box === 'string') box = document.querySelector(box);
    if (!box) return;
    box.innerHTML = text ? '<div class="alert alert-' + (type || 'danger') + '" role="alert">' + esc(text) + '</div>' : '';
    if (text) box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  /* disables a button while a request runs */
  function busy(btn, on, label) {
    if (!btn) return;
    if (on) { btn.dataset.label = btn.innerHTML; btn.disabled = true; btn.textContent = label || 'Please wait…'; }
    else { btn.disabled = false; if (btn.dataset.label) btn.innerHTML = btn.dataset.label; }
  }
  function formData(form) {
    var o = {};
    Array.prototype.forEach.call(form.elements, function (el) {
      if (!el.name || el.disabled) return;
      if (el.type === 'checkbox') o[el.name] = el.checked;
      else if (el.type === 'radio') { if (el.checked) o[el.name] = el.value; }
      else o[el.name] = el.value;
    });
    return o;
  }
  /* a message to show on the next page (after a redirect) */
  function flashNext(m) { try { sessionStorage.setItem('sn_flash', m); } catch (e) {} }
  function toastMsg(m, err) { if (typeof window.toast === 'function') window.toast(m, err); else if (err) alert(m); }

  /* ---------------- the API ---------------- */
  /* SN.api('GET', 'products.php?id=5')  /  SN.api('POST', 'cart.php', {product_id: 5, quantity: 1})
     Resolves to {ok, status, data}. Never rejects for HTTP errors; network errors give ok:false, status 0.
     Login: the API answers with an X-Session-Token header; it is kept in this browser and sent back each time. */
  function api(method, path, body, opts) {
    opts = opts || {};
    var init = { method: method, credentials: 'same-origin', headers: { 'Accept': 'application/json' } };
    var tok = getToken(); if (tok) init.headers['X-Session-Token'] = tok;
    if (opts.form) { init.body = body; init.headers['X-Requested-With'] = 'ShopNow'; }
    else if (body !== undefined && method !== 'GET') { init.body = JSON.stringify(body); init.headers['Content-Type'] = 'application/json'; }
    return fetch(API + path, init).then(function (r) {
      var t = r.headers.get('X-Session-Token'); if (t) setToken(t);
      return r.json().catch(function () { return { ok: false, message: 'The server sent an unexpected answer (HTTP ' + r.status + ').' }; })
        .then(function (data) {
          if (r.status === 401 && data && data.login && !opts.noRedirect) goLogin();
          return { ok: r.ok && data.ok !== false, status: r.status, data: data || {} };
        });
    }).catch(function () { return { ok: false, status: 0, data: { ok: false, message: 'Could not reach the server. Check your internet connection and try again.' } }; });
  }
  function goLogin() { location.href = url('login.html?next=' + encodeURIComponent(location.pathname.slice(BASE_PATH.length).replace(/\.html$/, '') + location.search)); }
  /* safe "next" target after login: only pages on this site */
  function safeNext(n) { return n && /^[a-z0-9_\-\/]*(\.html)?(\?[^#]*)?$/i.test(n) && n.indexOf('//') < 0 ? url(n) : null; }

  /* ---------------- shared layout ---------------- */
  function navFor(s) {
    var u = s.user, role = u ? u.role : null, nav, quick;
    if (!u) return { nav: [['compass', 'Explore', 'index.html']], quick: [] };
    if (role === 'super_admin') { nav = [['chart', 'Dashboard', 'superadmin/index.html'], ['users', 'All users', 'superadmin/users.html'], ['check', 'Approvals', 'admin/approvals.html', s.pending], ['receipt', 'Transactions', 'superadmin/transactions.html'], ['clipboard', 'Logs', 'superadmin/logs.html'], ['compass', 'Website', 'index.html']]; quick = [['plus', 'Add user', 'superadmin/users.html?new=1']]; }
    else if (role === 'admin') { nav = [['check', 'Approvals', 'admin/approvals.html', s.pending], ['users', 'Users', 'admin/users.html'], ['compass', 'Website', 'index.html']]; quick = [['plus', 'Add user', 'admin/users.html?new=1']]; }
    else if (role === 'seller') { nav = [['compass', 'Explore', 'index.html'], ['cart', 'Cart', 'cart.html', s.cart_count], ['bag', 'My purchases', 'customer/orders.html'], ['box', 'My products', 'seller/products.html'], ['list', 'Seller orders', 'seller/orders.html', s.stat[0]], ['wallet', 'My income', 'seller/income.html'], ['store', 'My store', 'store.html?id=' + u.id]]; quick = [['plus', 'Add product', 'seller/products.html?new=1']]; }
    else { nav = [['compass', 'Explore', 'index.html'], ['cart', 'Cart', 'cart.html', s.cart_count], ['bag', 'My purchases', 'customer/orders.html'], ['store', u.seller_status === 'pending' ? 'Seller application' : 'Start selling', 'seller/apply.html']]; quick = [['plus', 'Start shopping', 'index.html#items']]; }
    if (role === 'customer' || role === 'seller') nav.push(['pin', 'My addresses', 'addresses.html']);
    nav.push(['bell', 'Notifications', 'notifications.html', s.unread]);
    nav.push(['user', 'Profile', 'profile.html']);
    return { nav: nav, quick: quick };
  }
  function isActive(href) { return pageKey(href) === HERE; }
  function dashFor(u) { return u.role === 'customer' ? 'customer/orders.html' : u.home; }

  function shellHTML(s) {
    var u = s.user, n = navFor(s), h = '';
    h += '<aside class="sidebar" id="sidebar"><a class="brand" href="' + url('index.html') + '">Shop<span>N</span>ow</a><nav>';
    n.nav.forEach(function (it) {
      h += '<a class="side-link ' + (isActive(it[2]) ? 'active' : '') + '" href="' + url(it[2]) + '">' + icon(it[0]) + '<span>' + esc(it[1]) + '</span>' + (it[3] ? '<em class="count">' + (+it[3]) + '</em>' : '') + '</a>';
    });
    h += '</nav>';
    if (n.quick.length) { h += '<div class="side-sec"><h6>Quick actions</h6>'; n.quick.forEach(function (q) { h += '<a class="quick" href="' + url(q[2]) + '"><i>' + icon(q[0], 15) + '</i><span>' + esc(q[1]) + '</span></a>'; }); h += '</div>'; }
    if (s.categories && s.categories.length) {
      h += '<div class="side-sec"><h6>Browse categories</h6>';
      s.categories.forEach(function (c) { h += '<a class="quick" href="' + url('index.html?q=' + encodeURIComponent(c.name)) + '#items"><i>' + icon('box', 15) + '</i><span>' + esc(c.name) + '<small class="d-block text-muted">' + c.count + ' item' + (c.count > 1 ? 's' : '') + '</small></span></a>'; });
      h += '</div>';
    }
    if (!u) h += '<div class="side-sec side-note"><p>Log in or register from the top bar to shop, track orders and sell.</p></div>';
    if (s.last_orders && s.last_orders.length) {
      h += '<div class="side-sec"><h6>Last orders</h6>';
      s.last_orders.forEach(function (o) { h += '<a class="last-order" href="' + url('customer/orders.html') + '"><i>' + icon('bag', 15) + '</i><span>Order #' + o.id + '<small>' + esc(o.status) + ' · ' + money(o.total) + '</small></span></a>'; });
      h += '<a class="see-all" href="' + url('customer/orders.html') + '">See all</a></div>';
    }
    if (u) h += '<div class="side-foot"><a class="side-link" href="' + url('logout.html') + '">' + icon('logout') + '<span>Log out</span></a></div>';
    h += '</aside><div class="scrim"></div><div class="main-col"><header class="topbar"><div class="top-left">';
    h += '<button class="chip icon menu-btn" type="button" data-nav-toggle aria-label="Open menu">' + icon('menu') + '</button>';
    h += '<div class="stat"><b>' + (+s.stat[0] || 0) + '</b><span><strong>' + esc(s.stat[1]) + '</strong>' + esc(s.stat[2]) + '</span></div></div>';
    if (u) {
      var onWeb = HERE === 'index';
      h += '<nav class="seg"><a class="' + (!onWeb ? 'on' : '') + '" href="' + url(dashFor(u)) + '">Dashboard</a><a class="' + (onWeb ? 'on' : '') + '" href="' + url('index.html') + '">Website</a></nav>';
    } else h += '<span></span>';
    h += '<div class="top-right">';
    if (u) {
      h += '<a class="chip icon" href="' + url('notifications.html') + '" aria-label="Notifications">' + icon('bell') + (s.unread > 0 ? '<i class="badge-dot"></i>' : '') + '</a>';
      if (u.role === 'customer' || u.role === 'seller') h += '<a class="chip" href="' + url('cart.html') + '" data-cart-chip>' + icon('cart', 18) + '<span class="chip-label">Cart</span><em class="count"' + (s.cart_count ? '' : ' hidden') + '>' + (s.cart_count || 0) + '</em></a>';
      h += '<a class="chip me" href="' + url('profile.html') + '">' + (u.picture ? '<img class="avatar" src="' + esc(u.picture) + '" alt="">' : '<span class="avatar">' + esc(firstLetter(u.name)) + '</span>') + '<span class="chip-label">' + esc(String(u.name).trim().split(' ')[0]) + '</span></a>';
    } else {
      h += '<a class="chip" href="' + url('login.html') + '">Login</a><a class="chip primary" href="' + url('register.html') + '">Register</a>';
    }
    h += '</div></header><main class="content" id="content"></main><footer class="foot">&copy; ' + new Date().getFullYear() + ' ShopNow</footer></div>';
    return h;
  }

  /* Draws the layout around the page. The page's own HTML sits in <div id="page"> and is moved into <main>. */
  function render(s) {
    var page = document.getElementById('page');
    var bg = document.createElement('div'); bg.className = 'app-bg';
    var shell = document.createElement('div'); shell.className = 'app-shell'; shell.innerHTML = shellHTML(s);
    bg.appendChild(shell);
    document.body.insertBefore(bg, document.body.firstChild);
    var main = shell.querySelector('#content');
    var flash = document.createElement('div'); flash.id = 'flash'; main.appendChild(flash);
    var carried = null; try { carried = sessionStorage.getItem('sn_flash'); sessionStorage.removeItem('sn_flash'); } catch (e) {}
    var msgs = [s.flash, carried].filter(Boolean);
    if (msgs.length) flash.innerHTML = msgs.map(function (m) { return '<div class="alert alert-info">' + esc(m) + '</div>'; }).join('');
    if (page) { page.hidden = false; main.appendChild(page); }
    document.body.classList.remove('booting');
  }
  function denied(text) {
    var page = document.getElementById('page');
    if (page) page.innerHTML = '<div class="empty-state"><h5>Access denied</h5><p>' + esc(text) + '</p><a class="btn btn-primary" href="' + url('index.html') + '">Go to the shop</a></div>';
  }

  /* Inside the ShopNow app: push script + the app's plugin files (uploaded to app-cordova/ after building).
     Order matters: mobile.js must be listening before cordova.js fires "deviceready". */
  function loadAppScripts() {
    if (!IN_APP) return;
    [url('assets/js/mobile.js?v=11'), url('app-cordova/cordova.js')].forEach(function (src) {
      var sc = document.createElement('script'); sc.src = src; sc.async = false; document.head.appendChild(sc);
    });
  }

  /* SN.boot({login: true})              page needs a logged-in user
     SN.boot({roles: ['seller']})        page only for these account types
     SN.boot({guest: true})              login/register pages: logged-in users go to their home page
     SN.boot({title: 'Cart'})            browser tab title
     Resolves with the session, or never resolves when the visitor is sent elsewhere. */
  function boot(opts) {
    opts = opts || {};
    if (opts.title) document.title = opts.title + ' · ShopNow';
    return api('GET', 'session.php', undefined, { noRedirect: true }).then(function (r) {
      var s = r.data || {};
      if (!r.ok) s = { user: null, stat: [0, '', ''], flash: r.data.message || 'Could not load your session.' };
      s.stat = s.stat || [0, '', ''];
      SN.session = s;
      document.body.dataset.user = s.user ? s.user.id : 0;
      if (opts.guest && s.user) { location.replace(safeNext(qs('next')) || url(s.user.home)); return new Promise(function () {}); }
      if ((opts.login || opts.roles) && !s.user) { goLogin(); return new Promise(function () {}); }
      // password reset by an administrator: choose a new password before anything else
      if (s.user && s.user.must_change && HERE !== 'profile' && HERE !== 'logout') {
        flashNext('Your password was reset by an administrator. Please choose your own new password to continue.');
        location.replace(url('profile.html')); return new Promise(function () {});
      }
      render(s);
      loadAppScripts();
      if (!(s.user && s.user.must_change)) Desk.start(s);
      if (opts.roles && opts.roles.indexOf(s.user.role) < 0) {
        denied(opts.deniedText || 'This page is not available for your account type.');
        return new Promise(function () {});
      }
      return s;
    });
  }

  /* ---------------- desktop notifications ----------------
     While any ShopNow page is open in a computer's browser, check every 30 seconds for new notifications
     (GET api/notifications.php?since=<last id>) and show each one as a desktop pop-up.
     The ShopNow phone app uses real push notifications instead (Firebase). */
  var Desk = (function () {
    var timer = null, uid = 0, busy = false;
    function supported() { return 'Notification' in window && !IN_APP; }
    function key() { return 'sn_note_last_' + uid; }
    function last(v) { try { if (v !== undefined) localStorage.setItem(key(), String(v)); return parseInt(localStorage.getItem(key()), 10); } catch (e) { return NaN; } }
    function show(n) {
      var opts = { body: n.message, icon: url('assets/img/icon-192.png'), tag: 'shopnow-' + n.id };
      try {
        var pop = new Notification(n.title, opts);
        pop.onclick = function () { window.focus(); location.href = url('notifications.html'); pop.close(); };
      } catch (e) {   // some browsers only allow pop-ups through the service worker
        if (navigator.serviceWorker && navigator.serviceWorker.ready) navigator.serviceWorker.ready.then(function (reg) { reg.showNotification(n.title, opts); }).catch(function () {});
      }
    }
    function badge(unread) {
      var chip = document.querySelector('.top-right a[href$="/notifications"]');
      if (chip && unread > 0 && !chip.querySelector('.badge-dot')) chip.insertAdjacentHTML('beforeend', '<i class="badge-dot"></i>');
      var side = document.querySelector('.sidebar a[href$="/notifications"]');
      if (side && unread > 0) { var c = side.querySelector('.count'); if (!c) { c = document.createElement('em'); c.className = 'count'; side.appendChild(c); } c.textContent = unread; }
    }
    function check() {
      if (busy || document.hidden || Notification.permission !== 'granted') return;
      var since = last(); busy = true;
      api('GET', 'notifications.php?since=' + (isNaN(since) ? 2147483647 : since), undefined, { noRedirect: true }).then(function (r) {
        busy = false;
        if (!r.ok) return;
        if (isNaN(since)) { last(r.data.latest); return; }   // first time: start from now, don't pop old ones
        var lastShown = since;
        r.data.data.forEach(function (n) { if (n.id > last()) { last(n.id); show(n); } lastShown = n.id; });   // another open tab may have shown it already
        if (r.data.latest > last()) last(r.data.latest);
        badge(r.data.unread);
      });
    }
    function start(s) {
      if (!supported() || !s.user || timer) return;
      uid = s.user.id;
      if (Notification.permission !== 'granted') return;
      check(); timer = setInterval(check, 30000);
      document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
    }
    /* the "Enable desktop notifications" button */
    function enable() {
      if (!('Notification' in window)) { toastMsg('This browser does not support desktop notifications.', true); return Promise.resolve(false); }
      return Promise.resolve(Notification.requestPermission()).then(function (p) {
        if (p === 'granted') {
          try { new Notification('ShopNow notifications are on', { body: 'New orders and updates will pop up here while ShopNow is open.', icon: url('assets/img/icon-192.png') }); } catch (e) {}
          if (SN.session) start(SN.session);
          toastMsg('Desktop notifications are on.');
        } else {
          toastMsg('Notifications are blocked. Click the icon left of the address bar → Site settings → Notifications → Allow, then reload.', true);
        }
        paintButtons();
        return p === 'granted';
      });
    }
    function state() { return !('Notification' in window) ? 'unsupported' : Notification.permission; }
    function paintButtons() {
      document.querySelectorAll('[data-desktop-notes]').forEach(function (b) {
        var st = state();
        b.disabled = st === 'granted' || st === 'unsupported';
        b.textContent = st === 'granted' ? 'Desktop notifications are on ✓' : st === 'denied' ? 'Desktop notifications are blocked (allow them in site settings)' : st === 'unsupported' ? 'This browser has no desktop notifications' : 'Enable desktop notifications';
      });
    }
    document.addEventListener('click', function (e) { if (e.target.closest('[data-desktop-notes]')) enable(); });
    return { start: start, enable: enable, check: check, paint: paintButtons, state: state };
  })();

  /* re-run the visual effects (reveal, gallery, steppers, favourites) on new content */
  function after(root) { if (window.SNUI) window.SNUI.refresh(root); }
  function setCartCount(n) {
    document.querySelectorAll('[data-cart-chip] .count, .sidebar a[href$="/cart"] .count').forEach(function (c) { c.textContent = n; c.hidden = !n; });
    var side = document.querySelector('.sidebar a[href$="/cart"]');
    if (side && !side.querySelector('.count') && n) { var em = document.createElement('em'); em.className = 'count'; em.textContent = n; side.appendChild(em); }
  }

  /* ---------------- product templates (shop grid, quick view, product page) ---------------- */
  function canBuy(p, s) { var u = s && s.user; return u && (u.role === 'customer' || u.role === 'seller') && u.id !== p.seller.id; }
  function productCard(p, i, s) {
    var u = s && s.user, st = p.stock, imgs = p.images || [];
    var h = '<article class="p-card" data-reveal data-tilt style="--d:' + ((i % 4) * 0.07) + 's" data-id="' + p.id + '" data-name="' + esc(p.name) + '" data-img="' + esc(imgs[0] || '') + '">';
    h += '<button type="button" class="heart" aria-label="Save to favourites" aria-pressed="false">' + icon('heart', 18) + '</button>';
    h += '<div class="p-media-wrap"><a class="p-link" href="' + url('product.html?id=' + p.id) + '" tabindex="-1" aria-hidden="true">';
    if (imgs.length) h += '<div class="p-media"><img src="' + esc(imgs[0]) + '" alt="" loading="lazy">' + (imgs[1] ? '<img class="alt-img" src="' + esc(imgs[1]) + '" alt="" loading="lazy">' : '');
    else h += '<div class="p-media t' + (p.id % 4) + '">' + esc(firstLetter(p.name));
    if (st <= 0) h += '<span class="stock-tag out">Sold out</span>'; else if (st <= 5) h += '<span class="stock-tag low">Only ' + st + ' left</span>';
    h += '</div></a><button type="button" class="quick-btn" data-quick="' + p.id + '">' + icon('eye', 16) + 'Quick view</button></div>';
    h += '<a class="p-link" href="' + url('product.html?id=' + p.id) + '"><div class="p-info"><div><small>' + esc(p.seller.shop_name) + '</small><h3 class="p-name">' + esc(p.name) + '</h3><small>' + (st > 0 ? st + ' in stock' : 'Out of stock') + '</small></div><span class="price-pill">' + money(p.price) + '</span></div></a>';
    if (canBuy(p, s) && st > 0) h += '<form class="add-row" data-ajax-cart><input type="hidden" name="product_id" value="' + p.id + '"><input class="form-control form-control-sm qty" type="number" name="quantity" value="1" min="1" max="' + st + '" aria-label="Quantity"><button class="btn btn-primary btn-sm">Add to cart</button></form>';
    else if (!u) h += '<a class="buy-hint" href="' + url('login.html') + '">Log in to buy</a>';
    return h + '</article>';
  }
  function relatedCard(p, i) {
    var imgs = p.images || [];
    return '<article class="p-card" data-reveal style="--d:' + (i * 0.08) + 's" data-id="' + p.id + '" data-name="' + esc(p.name) + '" data-img="' + esc(imgs[0] || '') + '"><a class="p-link" href="' + url('product.html?id=' + p.id) + '">' +
      (imgs.length ? '<div class="p-media"><img src="' + esc(imgs[0]) + '" alt="' + esc(p.name) + '" loading="lazy"></div>' : '<div class="p-media t' + (p.id % 4) + '" aria-hidden="true">' + esc(firstLetter(p.name)) + '</div>') +
      '<div class="p-info"><div><small>' + esc(p.category) + '</small><h3 class="p-name">' + esc(p.name) + '</h3></div><span class="price-pill">' + money(p.price) + '</span></div></a></article>';
  }
  /* The product viewer + buy box. partial = inside the Quick view pop-up. */
  function productDetail(p, s, partial) {
    var u = s && s.user, imgs = p.images || [], stock = p.stock, tint = 't' + (p.id % 4), online = s && s.payments && s.payments.online;
    var isOwn = u && u.id === p.seller.id;
    var stockClass = stock <= 0 ? 'out' : (stock <= 5 ? 'low' : ''), stockText = stock <= 0 ? 'Out of stock' : (stock <= 5 ? 'Only ' + stock + ' left' : 'In stock');
    var favBtn = '<button class="btn btn-ghost" type="button" data-fav="' + p.id + '" data-fav-name="' + esc(p.name) + '" data-fav-img="' + esc(imgs[0] || '') + '" aria-pressed="false">' + icon('heart', 19) + '<span>Save</span></button>';
    var h = '<section class="pd" data-product="' + p.id + '"><div class="pd-gallery" data-gallery data-images="' + esc(JSON.stringify(imgs)) + '" data-name="' + esc(p.name) + '"><div class="pd-thumbs" role="tablist" aria-label="Product images">';
    if (imgs.length) imgs.forEach(function (src, i) { h += '<button type="button" class="pd-thumb ' + (i === 0 ? 'on' : '') + '" data-go="' + i + '" role="tab" aria-selected="' + (i === 0) + '" aria-label="Image ' + (i + 1) + '"><img src="' + esc(src) + '" alt=""></button>'; });
    else h += '<button type="button" class="pd-thumb on" data-go="0" aria-label="Image 1"><span class="ph p-media ' + tint + '">' + esc(firstLetter(p.name)) + '</span></button>';
    h += '</div><div class="pd-stage" data-stage tabindex="0" aria-label="Product image viewer. Click to zoom, use arrow keys to browse."><div class="slide">';
    h += imgs.length ? '<img src="' + esc(imgs[0]) + '" alt="' + esc(p.name) + '">' : '<span class="ph p-media ' + tint + '">' + esc(firstLetter(p.name)) + '</span>';
    h += '</div>';
    if (imgs.length) h += '<button type="button" class="pd-fab pd-expand" data-expand aria-label="View full screen">' + icon('expand', 17) + '</button>';
    if (imgs.length > 1) {
      h += '<div class="pd-dots">'; imgs.forEach(function (x, i) { h += '<button type="button" class="' + (i === 0 ? 'on' : '') + '" data-go="' + i + '" aria-label="Image ' + (i + 1) + '"></button>'; }); h += '</div>';
      h += '<button type="button" class="pd-fab pd-prev" data-prev aria-label="Previous image">' + icon('left', 20) + '</button><button type="button" class="pd-fab pd-next" data-next aria-label="Next image">' + icon('right', 20) + '</button>';
    }
    if (imgs.length) h += '<span class="pd-hint">' + icon('zoom', 14) + 'Click to zoom' + (imgs.length > 1 ? ' · swipe to browse' : '') + '</span>';
    h += '</div></div><div class="pd-info">';
    h += '<nav class="crumbs" aria-label="Breadcrumb"><a href="' + url('index.html') + '">Shop</a><i>›</i><a href="' + url('index.html?q=' + encodeURIComponent(p.category)) + '#items">' + esc(p.category) + '</a><i>›</i><b>' + esc(p.name) + '</b></nav>';
    h += '<span class="stock-badge ' + stockClass + '">' + esc(stockText) + '</span><h1 class="pd-title">' + esc(p.name) + '</h1><div class="pd-price">' + money(p.price) + '</div>';
    h += String(p.description || '').trim() !== '' ? '<p class="pd-desc">' + esc(p.description) + '</p>'
      : '<p class="pd-desc">Sold by <b>' + esc(p.seller.shop_name) + '</b>, a seller reviewed by our admins. ' + (online ? 'Pay by cash on delivery, GCash, Maya or card.' : 'Pay in cash when your order arrives.') + '</p>';
    h += '<div class="pd-meta"><span><b>SKU :</b>' + esc(p.sku) + '</span><span><b>Category :</b>' + esc(p.category) + '</span><span><b>Seller :</b><a href="' + url('store.html?id=' + p.seller.id) + '">' + esc(p.seller.shop_name) + '</a></span></div><div class="pd-buy">';
    if (canBuy(p, s) && stock > 0) {
      h += '<form data-ajax-cart><input type="hidden" name="product_id" value="' + p.id + '"><div class="pd-qty"><b>QTY :</b><div class="stepper" data-stepper><button type="button" data-step="-1" aria-label="Decrease quantity">−</button><input type="number" name="quantity" value="01" min="1" max="' + stock + '" inputmode="numeric" aria-label="Quantity"><button type="button" data-step="1" aria-label="Increase quantity">+</button></div></div>';
      h += '<div class="pd-actions"><button class="btn btn-cart" type="submit">' + icon('bag', 19) + '<span>Add to cart</span></button>' + favBtn + '</div></form>';
    } else if (stock <= 0) {
      h += '<div class="pd-actions"><button class="btn btn-cart" type="button" disabled>' + icon('bag', 19) + '<span>Sold out</span></button>' + favBtn + '</div>';
    } else if (!u) {
      h += '<div class="pd-actions"><a class="btn btn-cart" href="' + url('login.html?next=' + encodeURIComponent('product.html?id=' + p.id)) + '">' + icon('bag', 19) + '<span>Log in to buy</span></a><a class="btn btn-ghost" href="' + url('register.html') + '">' + icon('user', 19) + '<span>Create account</span></a></div>';
    } else if (isOwn) {
      h += '<div class="pd-actions"><a class="btn btn-cart" href="' + url('seller/products.html?edit=' + p.id) + '">' + icon('box', 19) + '<span>Edit your product</span></a></div><p class="text-muted small mt-2 mb-0">This is your own listing, so you can\'t buy it.</p>';
    } else {
      h += '<p class="text-muted mb-0">Admin accounts can\'t place orders. Use a customer or seller account to shop.</p>';
    }
    h += '</div><div class="pd-perks"><div><b>' + (online ? 'COD, GCash, Maya, card' : 'Cash on delivery') + '</b>' + (online ? 'Pay the way you like' : 'Pay when it arrives') + '</div><div><b>Verified seller</b>Reviewed by an admin</div><div><b>Order tracking</b>Updates in My orders</div></div>';
    h += '<a class="pd-store" href="' + url('store.html?id=' + p.seller.id) + '">' + icon('store', 18) + '<span><b>' + esc(p.seller.shop_name) + '</b><small>Visit store · pick more items from this seller</small></span>' + icon('right', 16) + '</a>';
    if (partial) h += '<a class="btn btn-outline-secondary btn-sm pd-full" href="' + url('product.html?id=' + p.id) + '">Open full details</a>';
    return h + '</div></section>';
  }

  /* ---------------- "Add to cart" forms (shop grid, product page, quick view) ---------------- */
  document.addEventListener('submit', function (e) {
    var form = e.target.closest('form[data-ajax-cart]'); if (!form) return;
    e.preventDefault();
    var btn = form.querySelector('[type=submit], button:not([type])');
    if (btn) btn.disabled = true;
    api('POST', 'cart.php', { product_id: +form.elements.product_id.value, quantity: parseInt(form.elements.quantity.value, 10) || 1 }).then(function (r) {
      if (btn) btn.disabled = false;
      if (!r.ok) { toastMsg(r.data.message || 'Could not add to cart', true); return; }
      var scope = form.closest('.pd, .p-card');
      var img = scope && (scope.querySelector('.pd-stage .slide img') || scope.querySelector('.p-media img'));
      if (window.flyToCart) window.flyToCart(img);
      setCartCount(r.data.count); toastMsg(r.data.message);
      if (btn) {
        var label = btn.querySelector('span') || btn, old = label.textContent;
        btn.classList.add('added'); label.textContent = 'Added ✓';
        setTimeout(function () { btn.classList.remove('added'); label.textContent = old; }, 1600);
      }
    });
  });

  window.SN = {
    base: BASE, basePath: BASE_PATH, here: HERE, inApp: IN_APP, session: null, apiBase: API, setToken: setToken,
    api: api, boot: boot, after: after, url: url, qs: qs, withQs: withQs, goLogin: goLogin, safeNext: safeNext,
    icon: icon, esc: esc, money: money, fmtDate: fmtDate, firstLetter: firstLetter, statusBadge: statusBadge, paymentBadge: paymentBadge,
    pagination: pagination, alert: alertIn, flashNext: flashNext, busy: busy, formData: formData, toast: toastMsg, setCartCount: setCartCount,
    productCard: productCard, relatedCard: relatedCard, productDetail: productDetail, desktopNotes: Desk
  };
})();
