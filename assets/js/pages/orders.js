/* customer/orders.html (My Purchases): GET api/orders.php?tab=, PUT api/orders.php?id= {action} */
SN.boot({ roles: ['customer', 'seller'], title: 'My Purchases' }).then(function () {
  var tab = SN.qs('tab') || 'all', box = document.getElementById('orders'), tabsEl = document.getElementById('tabs');
  var sort = ['oldest', 'high', 'low'].indexOf(SN.qs('sort')) >= 0 ? SN.qs('sort') : 'newest';
  var sortSel = document.getElementById('sort');
  sortSel.value = sort;
  sortSel.addEventListener('change', function () { location.href = SN.withQs({ sort: sortSel.value === 'newest' ? '' : sortSel.value }); });

  // In the app: open the PayMongo page that checkout asked for (it opens in the phone's browser)
  try { var pay = sessionStorage.getItem('open_pay'); sessionStorage.removeItem('open_pay');
    if (pay && /^https:\/\/[a-z0-9.-]*paymongo\.com\//i.test(pay)) setTimeout(function () { location.href = pay; }, 400); } catch (x) {}
  if (SN.inApp) document.addEventListener('visibilitychange', function () { if (!document.hidden && box.querySelector('.btn-orange')) load(); });

  function card(o) {
    var canCancel = o.status === 'Pending' && o.payment_status !== 'paid';
    var h = '<article class="o-card" data-reveal><header class="o-head"><span class="o-shop">' + SN.icon('store', 17) + (o.seller_id ? '<a href="' + SN.url('store?id=' + o.seller_id) + '"><b>' + SN.esc(o.shop_name || 'ShopNow seller') + '</b></a>' : '<b>' + SN.esc(o.shop_name || 'ShopNow seller') + '</b>') + '</span>' +
      '<span class="o-meta">Order #' + o.id + ' · ' + SN.fmtDate(o.created_at, true) + '</span><span class="o-status">' + SN.statusBadge(o.status) + '</span></header>';
    o.items.forEach(function (it) {
      h += '<a class="co-item" href="' + SN.url('product?id=' + it.product_id) + '"><span class="cart-thumb">' + (it.image ? '<img src="' + SN.esc(it.image) + '" alt="">' : '<span class="ph">' + SN.esc(SN.firstLetter(it.name)) + '</span>') +
        '</span><span class="co-name">' + SN.esc(it.name) + '<small>× ' + it.quantity + '</small></span><b>' + SN.money(it.subtotal) + '</b></a>';
    });
    if (o.ship.address) h += '<p class="o-ship">' + SN.icon('pin', 15) + '<span><b>' + SN.esc(o.ship.name) + '</b> ' + SN.esc(o.ship.phone) + '<br>' + SN.esc(o.ship.address) + '</span></p>';
    h += '<footer class="o-foot"><span class="o-pay">' + SN.esc(o.payment_label) + ' ' + SN.paymentBadge(o.payment_status) + (o.refund_due ? ' <span class="tag warn">Refund in progress</span>' : '') + '</span>' +
      '<span class="o-total">Order total <b>' + SN.money(o.total) + '</b></span><span class="o-actions">';
    if (o.payment_status === 'pending' && o.status !== 'Cancelled') {
      if (o.payment_url) h += '<a class="btn btn-sm btn-orange" href="' + SN.esc(o.payment_url) + '">Pay now</a> ';
      h += '<button class="btn btn-sm btn-outline-secondary" data-act="check_payment" data-id="' + o.id + '">Check payment</button> ';
    }
    if (o.status === 'Shipped') h += '<button class="btn btn-sm btn-primary" data-act="received" data-id="' + o.id + '" data-confirm="Confirm you received this order?">Order Received</button> ';
    if (canCancel) h += '<button class="btn btn-sm btn-outline-danger" data-act="cancel" data-id="' + o.id + '" data-confirm="Cancel this order?' + (o.payment_status === 'pending' ? ' Other shops paid in the same checkout will be cancelled too.' : '') + '">Cancel</button>';
    return h + '</span></footer></article>';
  }
  function load() {
    SN.api('GET', 'orders.php?tab=' + encodeURIComponent(tab) + '&sort=' + sort).then(function (r) {
      if (!r.ok) { SN.alert(box, r.data.message); return; }
      tab = r.data.tab;
      tabsEl.innerHTML = Object.keys(r.data.tabs).map(function (k) { return '<a class="' + (k === tab ? 'active' : '') + '" href="' + SN.esc(SN.withQs({ tab: k })) + '">' + SN.esc(r.data.tabs[k]) + '</a>'; }).join('');
      box.innerHTML = r.data.data.map(card).join('') || '<div class="empty-state"><h5>No orders here</h5><p>' + (tab === 'all' ? 'When you buy something it will show up here.' : 'Nothing in “' + SN.esc(r.data.tabs[tab]) + '” right now.') + '</p><a class="btn btn-primary" href="' + SN.url('./#items') + '">Start shopping</a></div>';
      SN.after(box);
    });
  }
  box.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b) return;
    if (b.dataset.confirm && !confirm(b.dataset.confirm)) return;
    SN.busy(b, true, '…');
    SN.api('PUT', 'orders.php?id=' + b.dataset.id, { action: b.dataset.act }).then(function (r) {
      SN.busy(b, false);
      SN.alert('#flash', r.data.message, r.ok ? 'info' : 'danger');
      if (r.ok && r.data.tab && r.data.tab !== tab) { SN.flashNext(r.data.message); location.href = SN.withQs({ tab: r.data.tab }); return; }
      load();
    });
  });
  load();
});
