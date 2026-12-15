/* seller/orders.html: GET api/seller_orders.php?tab=, PUT ?id= {status} */
SN.boot({ roles: ['seller'], title: 'Seller Orders', deniedText: 'Only seller accounts have seller orders.' }).then(function () {
  var tab = SN.qs('tab') || 'all', box = document.getElementById('orders'), tabsEl = document.getElementById('tabs');
  var sort = ['oldest', 'high', 'low'].indexOf(SN.qs('sort')) >= 0 ? SN.qs('sort') : 'newest';
  var sortSel = document.getElementById('sort');
  sortSel.value = sort;
  sortSel.addEventListener('change', function () { location.href = SN.withQs({ sort: sortSel.value === 'newest' ? '' : sortSel.value }); });

  /* Progressive status buttons: Pending > Processing > Shipped > Completed.
     Only the next step (and Cancel, before shipping) can be clicked; the rest are disabled. */
  var STEPS = ['Pending', 'Processing', 'Shipped', 'Completed'];
  function flow(o) {
    var cur = STEPS.indexOf(o.status), cancelled = o.status === 'Cancelled', next = o.next_statuses || [];
    var h = '<div class="st-flow" data-id="' + o.id + '" role="group" aria-label="Order status">';
    STEPS.forEach(function (st, i) {
      var cls = 'st-btn', can = next.indexOf(st) >= 0, label = st;
      if (cancelled) cls += ' off';
      else if (i < cur) { cls += ' done'; label = '✓ ' + st; }
      else if (i === cur) cls += ' now';
      else if (can) { cls += ' go'; label = 'Mark as ' + st; }
      else cls += ' off';
      h += (i ? '<span class="st-arrow" aria-hidden="true">›</span>' : '') +
        '<button type="button" class="' + cls + '" data-status="' + st + '"' + (can ? '' : ' disabled') + '>' + label + '</button>';
    });
    var canCancel = next.indexOf('Cancelled') >= 0;
    h += '<button type="button" class="st-btn st-cancel' + (cancelled ? ' now' : canCancel ? '' : ' off') + '" data-status="Cancelled"' + (canCancel ? '' : ' disabled') + '>' +
      (cancelled ? 'Cancelled' : 'Cancel order') + '</button>';
    if (o.payment_status === 'pending' && !cancelled) h += '<small class="st-note">Waiting for the buyer\'s online payment. Don\'t ship yet.</small>';
    return h + '</div>';
  }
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
    h += '</span></footer>' + flow(o);
    return h + '</article>';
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
  box.addEventListener('click', function (e) {
    var btn = e.target.closest('.st-flow .st-btn'); if (!btn || btn.disabled) return;
    var id = btn.closest('.st-flow').dataset.id, st = btn.dataset.status;
    if (st === 'Cancelled' && !window.confirm('Cancel order #' + id + '? The stock will be returned.')) return;
    SN.busy(btn, true, '…');
    SN.api('PUT', 'seller_orders.php?id=' + id, { status: st }).then(function (r) {
      SN.busy(btn, false); SN.alert('#flash', r.data.message, r.ok ? 'info' : 'danger'); load();
    });
  });
  load();
});
