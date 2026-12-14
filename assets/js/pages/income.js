/* seller/income.html: "My Income", like Shopee Seller Centre.
     GET api/income.php?tab=release|released&from=&to=&page=   */
SN.boot({ roles: ['seller'], title: 'My Income', deniedText: 'Only seller accounts have an income page.' }).then(function () {
  var tab = SN.qs('tab') === 'released' ? 'released' : 'release';
  var f = document.getElementById('inc-filter'); f.elements.tab.value = tab;
  ['from', 'to'].forEach(function (k) { f.elements[k].value = SN.qs(k) || ''; });
  var p = new URLSearchParams(location.search); p.set('tab', tab);
  SN.api('GET', 'income.php?' + p).then(function (r) {
    if (!r.ok) { SN.alert('#flash', r.data.message); return; }
    var d = r.data, o = d.overview;
    document.getElementById('inc-overview').innerHTML =
      '<div class="inc-card release"><small>To release</small><b>' + SN.money(o.to_release) + '</b><span>' + o.to_release_orders + ' order(s) being prepared or delivered</span></div>' +
      '<div class="inc-card released"><small>Released</small><b>' + SN.money(o.released) + '</b><span>' + o.released_orders + ' completed order(s) · all time</span></div>' +
      '<div class="inc-card"><small>Released this week</small><b>' + SN.money(o.released_this_week) + '</b><span>This month: ' + SN.money(o.released_this_month) + '</span></div>' +
      '<div class="inc-card muted"><small>Awaiting buyer payment</small><b>' + SN.money(o.awaiting_payment) + '</b><span>' + o.awaiting_orders + ' online order(s) not paid yet</span></div>';
    var max = Math.max.apply(null, d.monthly.map(function (m) { return m.income; }).concat([1]));
    document.getElementById('inc-chart').innerHTML = d.monthly.map(function (m) {
      return '<div class="inc-bar" title="' + SN.esc(m.label) + ': ' + SN.money(m.income) + '"><span class="inc-val">' + (m.income ? SN.money(m.income).replace('.00', '') : '') + '</span>' +
        '<i style="height:' + Math.max(m.income ? 4 : 0, Math.round(m.income / max * 100)) + '%"></i><small>' + SN.esc(m.label.split(' ')[0]) + '</small></div>';
    }).join('');
    document.getElementById('inc-tabs').innerHTML = [['release', 'To release'], ['released', 'Released']].map(function (t) {
      return '<a class="' + (t[0] === tab ? 'active' : '') + '" href="' + SN.esc(SN.withQs({ tab: t[0], page: '' })) + '">' + t[1] + '</a>';
    }).join('');
    document.getElementById('inc-sum').innerHTML = '<b>' + d.total + '</b> order(s) · Total ' + (tab === 'released' ? 'released' : 'to release') + ': <b class="text-orange">' + SN.money(d.total_income) + '</b>';
    document.getElementById('inc-list').innerHTML = d.data.length ? '<table class="table bg-white inc-table"><tr><th>Order</th><th>Order date</th><th>Buyer</th><th>Payment</th><th>Status</th><th class="text-right">Product total</th><th class="text-right">Fees</th><th class="text-right">Your income</th></tr>' +
      d.data.map(function (x) {
        return '<tr><td><a href="' + SN.url('seller/orders') + '">#' + x.id + '</a><br><small class="text-muted">' + x.items + ' item(s)</small></td><td class="text-nowrap">' + SN.fmtDate(x.created_at, true) + '</td><td>' + SN.esc(x.buyer) + '</td>' +
          '<td>' + SN.esc(x.payment_label) + '<br>' + SN.paymentBadge(x.payment_status) + '</td><td>' + SN.statusBadge(x.status) + '</td>' +
          '<td class="text-right">' + SN.money(x.income) + '</td><td class="text-right text-muted">' + SN.money(x.fees) + '</td><td class="text-right"><b>' + SN.money(x.net) + '</b></td></tr>';
      }).join('') + '</table>' + SN.pagination(d.page, d.pages)
      : '<div class="empty-state"><h5>' + (tab === 'released' ? 'No released income yet' : 'Nothing to release') + '</h5><p>' + (tab === 'released' ? 'Income appears here when buyers receive their orders.' : 'Orders you are preparing or delivering show up here.') + '</p></div>';
    SN.after(document.getElementById('page'));
  });
});
