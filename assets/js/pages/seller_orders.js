/* seller/orders.html: GET api/seller_orders.php?tab=, PUT ?id= {status} */
SN.boot({ roles: ['seller'], title: 'Seller Orders', deniedText: 'Only seller accounts have seller orders.' }).then(function () {
  var tab = SN.qs('tab') || 'all', box = document.getElementById('orders'), tabsEl = document.getElementById('tabs');
  var sort = ['oldest', 'high', 'low'].indexOf(SN.qs('sort')) >= 0 ? SN.qs('sort') : 'newest';
  var sortSel = document.getElementById('sort');
  sortSel.value = sort;
  sortSel.addEventListener('change', function () { location.href = SN.withQs({ sort: sortSel.value === 'newest' ? '' : sortSel.value }); });

  function card(o) {
    var h = '<article class="o-card" data-reveal><header class="o-head"><span class="o-shop">' + SN.icon('user', 17) + '<b>' + SN.esc(o.buyer.name) + '</b></span>' +
      '<span class="o-meta">Order #' + o.id + ' · ' + SN.fmtDate(o.created_at, true) + '</span><span class="o-status">' + SN.statusBadge(o.status) + '</span></header>';
    o.items.forEach(function (it) {
      h += '<div class="co-item"><span class="cart-thumb">' + (it.image ? '<img src="' + SN.esc(it.image) + '" alt="">' : '<span class="ph">' + SN.esc(SN.firstLetter(it.name)) + '</span>') +
        '</span><span class="co-name">' + SN.esc(it.name) + '<small>' + SN.money(it.price) + ' × ' + it.quantity + '</small></span><b>' + SN.money(it.subtotal) + '</b></div>';
    });
    h += '<p class="o-ship">' + SN.icon('pin', 15) + '<span>' + (o.ship.address ? '<b>' + SN.esc(o.ship.name) + '</b> ' + SN.esc(o.ship.phone) + '<br>' + SN.esc(o.ship.address)
      : '<span class="text-muted">No delivery address saved for this older order. Contact the buyer: ' + SN.esc(o.buyer.email) + '</span>') + '</span></p>';
    h += '<footer class="o-foot"><span class="o-pay">' + SN.esc(o.payment_label) + ' ' + SN.paymentBadge(o.payment_status) + '</span><span class="o-total">Your items <b>' + SN.money(o.items_total) + '</b></span><span class="o-actions">';
    if (o.locked) h += '<span class="text-muted small">No further updates</span>';
    else h += '<form class="status-form" data-id="' + o.id + '"><select name="status" class="form-control form-control-sm" aria-label="New status">' +
      o.next_statuses.map(function (st) { return '<option' + (st === o.status ? ' selected' : '') + '>' + st + '</option>'; }).join('') + '</select> <button class="btn btn-sm btn-primary">Update</button></form>';
    return h + '</span></footer></article>';
  }
  function load() {
    SN.api('GET', 'seller_orders.php?tab=' + encodeURIComponent(tab) + '&sort=' + sort).then(function (r) {
      if (!r.ok) { SN.alert(box, r.data.message); return; }
      tab = r.data.tab;
      tabsEl.innerHTML = Object.keys(r.data.tabs).map(function (k) { return '<a class="' + (k === tab ? 'active' : '') + '" href="' + SN.esc(SN.withQs({ tab: k })) + '">' + SN.esc(r.data.tabs[k]) + '</a>'; }).join('');
      box.innerHTML = r.data.data.map(card).join('') || '<div class="empty-state"><h5>No orders here</h5><p>Orders for your products will show up here.</p></div>';
      SN.after(box);
    });
  }
  box.addEventListener('submit', function (e) {
    var f = e.target.closest('.status-form'); if (!f) return;
    e.preventDefault();
    var btn = f.querySelector('button'); SN.busy(btn, true, '…');
    SN.api('PUT', 'seller_orders.php?id=' + f.dataset.id, { status: f.elements.status.value }).then(function (r) {
      SN.busy(btn, false); SN.alert('#flash', r.data.message, r.ok ? 'info' : 'danger'); load();
    });
  });
  load();
});
