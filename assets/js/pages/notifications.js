/* notifications.html: GET api/notifications.php, then PUT (mark all read), DELETE to clear */
SN.boot({ login: true, title: 'Notifications' }).then(function () {
  var box = document.getElementById('notes'), page = parseInt(SN.qs('page'), 10) || 1;
  if (!SN.inApp) document.getElementById('browser-notif').hidden = false;
  document.getElementById('browser-notif').addEventListener('click', function () { if (window.enableBrowserNotifications) window.enableBrowserNotifications(); });
  function load() {
    SN.api('GET', 'notifications.php?page=' + page).then(function (r) {
      if (!r.ok) { SN.alert(box, r.data.message); return; }
      document.getElementById('clear-all').hidden = !r.data.total;
      box.innerHTML = r.data.data.map(function (n) {
        return '<div class="card mb-2' + (n.read ? '' : ' border-primary') + '"><div class="card-body"><button class="close" type="button" data-del="' + n.id + '" aria-label="Delete">&times;</button><strong>' + SN.esc(n.title) + '</strong>' +
          '<p class="mb-1">' + SN.esc(n.message) + '</p><small>' + SN.fmtDate(n.created_at, true) + '</small></div></div>';
      }).join('') || '<div class="empty-state"><h5>No notifications yet</h5><p>Order and account updates will show up here.</p></div>';
      box.insertAdjacentHTML('beforeend', SN.pagination(r.data.page, r.data.pages));
      if (r.data.unread) SN.api('PUT', 'notifications.php').then(function () { var d = document.querySelector('.chip .badge-dot'); if (d) d.remove(); });
    });
  }
  box.addEventListener('click', function (e) {
    var b = e.target.closest('[data-del]'); if (!b) return;
    SN.api('DELETE', 'notifications.php?id=' + b.dataset.del).then(load);
  });
  document.getElementById('clear-all').addEventListener('click', function () {
    if (confirm('Delete all notifications?')) SN.api('DELETE', 'notifications.php').then(load);
  });
  load();
});
