/* superadmin/logs.html: GET api/logs.php (filters) */
SN.boot({ roles: ['super_admin'], title: 'Activity Logs' }).then(function () {
  var f = document.getElementById('filters'), box = document.getElementById('logs');
  ['q', 'from', 'to'].forEach(function (k) { f.elements[k].value = SN.qs(k) || ''; });
  SN.api('GET', 'logs.php?' + new URLSearchParams(location.search)).then(function (r) {
    if (!r.ok) { SN.alert(box, r.data.message); return; }
    var d = r.data;
    f.elements.action.insertAdjacentHTML('beforeend', d.actions.map(function (a) { return '<option>' + SN.esc(a) + '</option>'; }).join(''));
    f.elements.action.value = SN.qs('action') || '';
    document.getElementById('summary').innerHTML = '<strong>' + d.total + '</strong> log entr' + (d.total === 1 ? 'y' : 'ies');
    box.innerHTML = '<table class="table bg-white"><tr><th>Time</th><th>User</th><th>Action</th><th>Details</th><th>IP</th></tr>' + d.data.map(function (l) {
      return '<tr><td class="text-nowrap">' + SN.esc(l.created_at) + '</td><td>' + SN.esc(l.user || '—') + '</td><td><code>' + SN.esc(l.action) + '</code></td><td>' + SN.esc(l.details) + '</td><td>' + SN.esc(l.ip || '') + '</td></tr>';
    }).join('') + '</table>' + (d.data.length ? '' : '<div class="empty-state"><h5>No log entries found</h5></div>') + SN.pagination(d.page, d.pages);
  });
});
