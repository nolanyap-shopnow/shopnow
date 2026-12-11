/* admin/approvals.html: GET api/approvals.php?tab=, PUT ?id= {action, note} */
SN.boot({ roles: ['admin', 'super_admin'], title: 'Approvals' }).then(function () {
  var tab = SN.qs('tab') || 'pending', box = document.getElementById('approvals'), tabsEl = document.getElementById('tabs');
  function load() {
    SN.api('GET', 'approvals.php?tab=' + encodeURIComponent(tab)).then(function (r) {
      if (!r.ok) { SN.alert(box, r.data.message); return; }
      tab = r.data.tab;
      var c = r.data.counts;
      tabsEl.innerHTML = '<a class="' + (tab === 'pending' ? 'active' : '') + '" href="?tab=pending">New accounts' + (c.pending ? ' <small>' + c.pending + '</small>' : '') + '</a>' +
        '<a class="' + (tab === 'sellers' ? 'active' : '') + '" href="?tab=sellers">Seller applications' + (c.sellers ? ' <small>' + c.sellers + '</small>' : '') + '</a>' +
        '<a class="' + (tab === 'rejected' ? 'active' : '') + '" href="?tab=rejected">Rejected</a>';
      var rows = r.data.data, h = '';
      if (tab === 'sellers') {
        h = '<table class="table bg-white"><tr><th>Customer</th><th>Shop name</th><th>Contact</th><th>Applied</th><th>Action</th></tr>' + rows.map(function (x) {
          return '<tr><td><b>' + SN.esc(x.name) + '</b><br><small class="text-muted">' + SN.esc(x.email) + ' · ' + x.orders + ' order(s) · member since ' + SN.fmtDate(x.created_at) + '</small></td>' +
            '<td>' + SN.esc(x.shop_name) + '</td><td>' + SN.esc(x.contact_number || '') + '</td><td class="text-nowrap">' + SN.fmtDate(x.applied_at) + '</td>' +
            '<td><div class="seller-review"><button class="btn btn-sm btn-success" data-act="seller_approve" data-id="' + x.id + '">Approve</button>' +
            '<input class="form-control form-control-sm" data-note="' + x.id + '" placeholder="Reason if declining (optional)" maxlength="255">' +
            '<button class="btn btn-sm btn-outline-danger" data-act="seller_reject" data-id="' + x.id + '" data-confirm="Decline this seller application?">Decline</button></div></td></tr>';
        }).join('') + '</table>' + (rows.length ? '' : '<div class="empty-state"><h5>No seller applications</h5><p>Customers who press “Start selling” show up here.</p></div>');
      } else {
        h = '<table class="table bg-white"><tr><th>Name</th><th>Email</th><th>Type</th><th>Email verified</th><th>Registered</th><th>Action</th></tr>' + rows.map(function (x) {
          return '<tr><td>' + SN.esc(x.name) + (x.shop_name ? '<br><small class="text-muted">Shop: ' + SN.esc(x.shop_name) + '</small>' : '') + '</td><td>' + SN.esc(x.email) + '</td><td>' + SN.esc(x.role_label) + '</td>' +
            '<td>' + (x.verified ? '<span class="badge badge-success">Yes</span>' : '<span class="badge badge-secondary">Not yet</span>') + '</td><td>' + SN.fmtDate(x.created_at, true) + '</td>' +
            '<td class="text-nowrap"><button class="btn btn-sm btn-success" data-act="approve" data-id="' + x.id + '">Approve</button> ' +
            (tab === 'pending' ? '<button class="btn btn-sm btn-outline-danger" data-act="reject" data-id="' + x.id + '" data-confirm="Reject this account?">Reject</button>' : '') + '</td></tr>';
        }).join('') + '</table>' + (rows.length ? '' : '<div class="empty-state"><h5>Nothing here</h5><p>' + (tab === 'pending' ? 'No accounts are waiting for approval.' : 'No rejected accounts.') + '</p></div>') +
          '<p class="text-muted small">Users must verify their email <em>and</em> be approved here before they can log in.</p>';
      }
      box.innerHTML = h;
    });
  }
  box.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b) return;
    if (b.dataset.confirm && !confirm(b.dataset.confirm)) return;
    var note = box.querySelector('[data-note="' + b.dataset.id + '"]');
    SN.busy(b, true, '…');
    SN.api('PUT', 'approvals.php?id=' + b.dataset.id, { action: b.dataset.act, note: note ? note.value : '' }).then(function (r) {
      SN.alert('#flash', r.data.message, r.ok ? 'success' : 'danger'); load();
    });
  });
  load();
});
