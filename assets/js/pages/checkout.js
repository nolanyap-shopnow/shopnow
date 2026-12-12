/* checkout?items=5,8 (the items ticked in the cart): GET api/checkout.php, then POST api/checkout.php to place the order(s) */
SN.boot({ roles: ['customer', 'seller'], title: 'Checkout', deniedText: 'Only customer and seller accounts can place orders.' }).then(function () {
  var box = document.getElementById('checkout'), pick = parseInt(SN.qs('address'), 10) || 0, items = (SN.qs('items') || '').replace(/[^0-9,]/g, '');
  var addNew = 'address_form?return=checkout' + (items ? '&items=' + items : '');
  SN.api('GET', 'checkout.php' + (items ? '?items=' + items : '')).then(function (r) {
    if (!r.ok) { if (r.data.next) { SN.flashNext(r.data.message); location.replace(SN.url(r.data.next)); return; } SN.alert(box, r.data.message); return; }
    var d = r.data, addr = d.addresses, chosen = addr.filter(function (a) { return a.id === pick; })[0] || addr[0];
    var h = '';
    if (d.adjusted) h += '<div class="alert alert-info">Some items were removed or adjusted because they are no longer available.</div>';
    h += '<div id="co-msg"></div><form class="co" id="co-form"><section class="co-card co-addr"><div class="co-head"><h2>' + SN.icon('pin', 19) + ' Delivery Address</h2>' + (addr.length ? '<a href="addresses">Manage</a>' : '') + '</div>';
    if (!addr.length) h += '<div class="co-empty"><p>You don\'t have a delivery address yet.</p><a class="btn btn-orange" href="' + addNew + '">' + SN.icon('plus', 16) + ' Add New Address</a></div>';
    else {
      h += '<div class="addr-pick">';
      addr.forEach(function (a) {
        h += '<label class="addr-opt-card"><input type="radio" name="address_id" value="' + a.id + '"' + (a.id === chosen.id ? ' checked' : '') + '><span class="addr-opt-body"><b>' + SN.esc(a.full_name) + '</b> <span class="text-muted">' + SN.esc(a.phone) + '</span>' +
          (a.is_default ? '<span class="tag orange">Default</span>' : '') + '<span class="tag">' + SN.esc(a.label) + '</span><small>' + SN.esc(a.text) + '</small></span></label>';
      });
      h += '</div><a class="co-add" href="' + addNew + '">' + SN.icon('plus', 15) + ' Add a new address</a>';
    }
    h += '</section>';
    d.groups.forEach(function (g) {
      h += '<section class="co-card"><div class="co-head"><h2>' + SN.icon('store', 19) + ' <a href="' + SN.url('store?id=' + g.seller_id) + '">' + SN.esc(g.shop_name) + '</a></h2></div>';
      g.items.forEach(function (it) {
        var p = it.product;
        h += '<div class="co-item"><span class="cart-thumb">' + (p.image ? '<img src="' + SN.esc(p.image) + '" alt="">' : '<span class="ph">' + SN.esc(SN.firstLetter(p.name)) + '</span>') + '</span><span class="co-name">' + SN.esc(p.name) + '<small>' + SN.money(p.price) + ' × ' + it.quantity + '</small></span><b>' + SN.money(it.subtotal) + '</b></div>';
      });
      h += '<div class="co-sub">Order total (' + g.items.length + ' item' + (g.items.length > 1 ? 's' : '') + '): <b>' + SN.money(g.subtotal) + '</b></div></section>';
    });
    h += '<section class="co-card"><div class="co-head"><h2>' + SN.icon('wallet', 19) + ' Payment Method</h2>' + (d.test_mode ? '<span class="tag warn">Test mode – no real money</span>' : '') + '</div><div class="pay-grid">';
    d.payment_methods.forEach(function (m, i) {
      h += '<label class="pay-tile ' + (m.enabled ? '' : 'off') + '"><input type="radio" name="payment_method" value="' + SN.esc(m.code) + '"' + (m.code === 'COD' && m.enabled ? ' checked' : '') + (m.enabled ? '' : ' disabled') + '>' +
        '<span class="pay-ic pay-' + m.code.toLowerCase() + '">' + SN.icon(m.icon, 20) + '</span><span class="pay-txt"><b>' + SN.esc(m.label) + '</b><small>' + (m.enabled ? SN.esc(m.description) : 'Not available yet') + '</small></span></label>';
    });
    h += '</div>' + (d.online ? '<p class="small text-muted mt-2 mb-0">GCash, Maya, card and GrabPay payments open PayMongo\'s secure page. Your card details never touch ShopNow.</p>' : '') + '</section>';
    h += '<section class="co-card co-total"><div><span>Merchandise subtotal</span><b>' + SN.money(d.total) + '</b></div><div class="grand"><span>Total Payment</span><b>' + SN.money(d.total) + '</b></div>' +
      '<button type="submit" class="btn btn-orange btn-lg"' + (addr.length ? '' : ' disabled') + '>Place Order</button>' + (addr.length ? '' : '<small class="text-muted">Add a delivery address first.</small>') + '</section></form>';
    box.innerHTML = h;

    var form = document.getElementById('co-form'), sent = false;
    form.addEventListener('submit', function (e) {
      e.preventDefault(); if (sent) return;   // never send the order twice
      var f = SN.formData(form), btn = form.querySelector('button[type=submit]');
      sent = true; SN.busy(btn, true);
      SN.api('POST', 'checkout.php', { address_id: +f.address_id, payment_method: f.payment_method, items: d.items }).then(function (r) {
        if (!r.ok) { sent = false; SN.busy(btn, false); SN.alert('#co-msg', r.data.message); return; }
        if (r.data.pay_url) {
          // In the app the payment page opens in the phone's browser; the app waits on My Purchases (it opens it from there).
          if (r.data.open_in_browser) { try { sessionStorage.setItem('open_pay', r.data.pay_url); } catch (x) {} location.href = SN.url(r.data.next); }
          else location.href = r.data.pay_url;
          return;
        }
        location.href = SN.url(r.data.next);
      });
    });
  });
});
