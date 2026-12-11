/* superadmin/index.html: GET api/dashboard.php */
SN.boot({ roles: ['super_admin'], title: 'Super Admin Dashboard' }).then(function () {
  SN.api('GET', 'dashboard.php').then(function (r) {
    if (!r.ok) { SN.alert('#flash', r.data.message); return; }
    var d = r.data;
    function stat(label, value, link, text) { return '<div class="col-6 col-md-3 mb-3"><div class="card stat-card"><div class="card-body"><small>' + label + '</small><div class="stat">' + value + '</div>' + (link ? '<a href="' + link + '">' + text + '</a>' : '') + '</div></div></div>'; }
    document.getElementById('stats').innerHTML =
      stat('Customers', d.counts.customer, 'users.html?role=customer', 'Manage') + stat('Sellers', d.counts.seller, 'users.html?role=seller', 'Manage') +
      stat('Admins', d.counts.admin + d.counts.super_admin, 'users.html?role=admin', 'Manage') + stat('Awaiting approval', d.pending, 'users.html?status=pending', 'Review') +
      stat('Seller applications', d.seller_apps, SN.url('admin/approvals.html?tab=sellers'), 'Review') + stat('Suspended', d.suspended, 'users.html?status=suspended', 'View') +
      stat('Orders', d.orders, 'transactions.html', 'View all') + stat('Sales (excl. cancelled)', SN.money(d.sales), d.refunds ? 'transactions.html?pay=refund' : '', '⚠ ' + d.refunds + ' refund(s) to do');
    document.getElementById('newest').innerHTML = d.newest.map(function (n) {
      return '<tr><td><a href="users.html?edit=' + n.id + '"><b>' + SN.esc(n.name) + '</b></a><br><small class="text-muted">' + SN.esc(n.email) + '</small></td><td><span class="tag role-' + SN.esc(n.role) + '">' + SN.esc(n.role_label) + '</span></td><td class="text-nowrap small">' + SN.fmtDate(n.created_at) + '</td></tr>';
    }).join('');
    document.getElementById('logs').innerHTML = '<tr><th>Time</th><th>User</th><th>Action</th><th>Details</th></tr>' + d.logs.map(function (l) {
      return '<tr><td class="text-nowrap small">' + SN.esc(l.created_at) + '</td><td>' + SN.esc(l.user || '—') + '</td><td><code>' + SN.esc(l.action) + '</code></td><td class="small">' + SN.esc(l.details) + '</td></tr>';
    }).join('');
  });
});
