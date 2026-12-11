/* ShopNow app only: runs inside the Android app, never in a normal browser.
   core.js loads this file (once it knows who is logged in) and then app-cordova/cordova.js (the app's plugin files, uploaded after building).
   - Logged in:  asks for notification permission, then links this phone to the account (POST api/push_register.php).
   - Logged out: unlinks this phone, so it stops getting that account's notifications.
   - Tapping a notification opens the page it is about (e.g. Seller orders). */
(function () {
  if (!/ShopNowApp/.test(navigator.userAgent)) return;

  var body = document.body;
  var BASE = body.dataset.base || '/';
  var USER = body.dataset.user || '0';
  var KEY = 'shopnow_push_token';

  function store(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  function load(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function once(k) { try { if (sessionStorage.getItem(k)) return false; sessionStorage.setItem(k, '1'); } catch (e) {} return true; }

  function sendToken(token) {
    return window.SN.api('POST', 'push_register.php', { token: token, platform: 'android' }).then(function (r) { return r.data; });
  }

  function onNotification(d) {
    var extra = d.additionalData || {};
    if (extra.foreground) {
      // app is open: show a small message instead of a phone notification, and bump the bell
      if (typeof window.toast === 'function') window.toast((d.title ? d.title + ': ' : '') + (d.message || ''));
      var bell = document.querySelector('a.chip[href$="notifications.html"]');
      if (bell && !bell.querySelector('.badge-dot')) { var dot = document.createElement('i'); dot.className = 'badge-dot'; bell.appendChild(dot); }
      return;
    }
    // tapped in the phone's notification list
    if (extra.url && extra.url.indexOf('http') === 0 && extra.url !== location.href) location.href = extra.url;
  }

  document.addEventListener('deviceready', function () {
    if (!window.PushNotification) return;               // plugin missing: app was built without it

    if (USER === '0') {                                   // logged out: unlink this phone
      var old = load(KEY);
      if (old && once('shopnow_push_unlinked')) sendToken(old);
      return;
    }

    var push = window.PushNotification.init({ android: {} });   // Android 13+: shows "Allow ShopNow to send notifications?"
    push.on('registration', function (d) {
      var token = d.registrationId; if (!token) return;
      var changed = load(KEY) !== token;
      store(KEY, token);
      try { sessionStorage.removeItem('shopnow_push_unlinked'); } catch (e) {}
      // link once per login session (or when Firebase gives the phone a new token)
      if (changed || once('shopnow_push_linked_' + USER)) sendToken(token);
    });
    push.on('notification', onNotification);
    push.on('error', function (e) { if (window.console) console.warn('Push error', e && e.message); });
  }, false);
})();
