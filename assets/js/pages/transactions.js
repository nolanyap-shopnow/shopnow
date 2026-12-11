/* superadmin/transactions.html: GET api/transactions.php (filters), PUT ?id= {action: "refunded"} */
SN.boot({ roles: ['super_admin'], title: 'All Transactions' }).then(function () {
  var f = document.getElementById('filters'), box = document.getElementById('tx'), filled = false;
  ['q', 'status', 'pay', 'from', 'to'].forEach(function (k) { f.elements[k].value = SN.qs(k) || ''; });
  function load() {
    var p = new URLSearchParams(location.search);
    SN.api('GET', 'transactions.php?' + p).then(function (r) {
      if (!r.ok) { SN.alert(box, r.data.message); return; }
      var d = r.data;
      if (!filled) {
        filled = true;
        f.elements.status.insertAdjacentHTML('beforeend', d.statuses.map(function (x) { return '<option>' + x + '</option>'; }).join(''));
        f.elements.pay.insertAdjacentHTML('beforeend', Object.keys(d.payment_methods).map(function (k) { return '<option value="' + k + '">' + SN.esc(d.payment_methods[k]) + '</option>'; }).join('') + '<option value="refund">Refund needed</option>');
        f.elements.status.value = SN.qs('status') || ''; f.elements.pay.value = SN.qs('pay') || '';
      }
      document.getElementById('summary').innerHTML = '<strong>' + d.total + '</strong> order(s) &middot; Sales (excl. cancelled): <strong>' + SN.money(d.sales) + '</strong>';
      box.innerHTML = '<table class="table bg-white"><tr><th>Order</th><th>Date</th><th>Customer</th><th>Items (seller)</th><th>Total</th><th>Payment</th><th>Status</th></tr>' + d.data.map(function (o) {
        return '<tr><td>#' + o.id + '</td><td class="text-nowrap">' + SN.esc(o.created_at) + '</td><td>' + SN.esc(o.customer.name) + '<br><small>' + SN.esc(o.customer.email) + '</small>' +
          (o.ship.address ? '<br><small class="text-muted">' + SN.esc(o.ship.phone) + ' · ' + SN.esc(o.ship.address) + '</small>' : '') + '</td>' +
          '<td>' + o.items.map(function (i) { return SN.esc(i.name + ' ×' + i.quantity + ' (' + i.seller + ')'); }).join('; ') + '</td><td>' + SN.money(o.total) + '</td>' +
          '<td>' + SN.esc(o.payment_label) + '<br>' + SN.paymentBadge(o.payment_status) + (o.refund_due ? '<br><button class="btn btn-sm btn-outline-danger mt-1" data-refund="' + o.id + '">Mark refunded</button>' : '') + '</td><td>' + SN.statusBadge(o.status) + '</td></tr>';
      }).join('') + '</table>' + (d.data.length ? '' : '<div class="empty-state"><h5>No transactions found</h5></div>') + SN.pagination(d.page, d.pages);
    });
  }
  box.addEventListener('click', function (e) {
    var b = e.target.closest('[data-refund]'); if (!b) return;
    if (!confirm('Did you already refund this payment in the PayMongo dashboard (or by cash)?')) return;
    SN.api('PUT', 'transactions.php?id=' + b.dataset.refund, { action: 'refunded' }).then(function (r) { SN.alert('#flash', r.data.message, r.ok ? 'info' : 'danger'); load(); });
  });
  load();
});
