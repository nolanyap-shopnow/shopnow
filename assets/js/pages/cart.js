/* cart.html: GET / PUT / DELETE api/cart.php */
SN.boot({ roles: ['customer', 'seller'], title: 'Shopping Cart', deniedText: 'Only customer and seller accounts have a cart.' }).then(function () {
  var box = document.getElementById('cart');
  function draw(d) {
    SN.setCartCount(d.count);
    if (!d.items.length) {
      box.innerHTML = '<div class="empty-state" data-reveal><h5>Your cart is empty</h5><p>Find something you like and add it here.</p><a class="btn btn-primary" href="index.html#items">Start shopping</a></div>';
      SN.after(box); return;
    }
    var h = '<form id="cart-form"><div id="cart-msg"></div><table class="table cart-table" data-reveal style="--d:.06s"><tr><th>Product</th><th>Price</th><th>Qty</th><th>Subtotal</th><th></th></tr>';
    d.items.forEach(function (it) {
      var p = it.product, st = p.stock;
      h += '<tr class="' + (it.sold_out ? 'soldout' : '') + '"><td><a class="cart-thumb" href="product.html?id=' + p.id + '">' + (p.image ? '<img src="' + SN.esc(p.image) + '" alt="">' : '<span class="ph">' + SN.esc(SN.firstLetter(p.name)) + '</span>') +
        '<span>' + SN.esc(p.name) + '<small class="d-block text-muted">' + SN.esc(p.seller.shop_name) + (it.sold_out ? ' · Sold out' : '') + '</small></span></a></td>' +
        '<td>' + SN.money(p.price) + '</td><td><input class="form-control form-control-sm cart-qty" type="number" data-pid="' + p.id + '" value="' + it.quantity + '" min="0" max="' + Math.max(1, st) + '" aria-label="Quantity of ' + SN.esc(p.name) + '"></td>' +
        '<td>' + SN.money(it.subtotal) + '</td><td><button type="button" class="btn btn-sm btn-danger" data-remove="' + p.id + '">Remove</button></td></tr>';
    });
    h += '</table><div class="cart-summary" data-reveal style="--d:.12s"><button type="submit" class="btn btn-outline-secondary" data-go="update">Update cart</button><span>Total<br><strong>' + SN.money(d.total) + '</strong></span><button type="submit" class="btn btn-primary" data-go="checkout">Check out</button></div></form>';
    box.innerHTML = h; SN.after(box);
  }
  function quantities() {
    var items = {}; box.querySelectorAll('[data-pid]').forEach(function (i) { items[i.dataset.pid] = parseInt(i.value, 10) || 0; }); return items;
  }
  box.addEventListener('submit', function (e) {
    e.preventDefault();
    var go = (e.submitter && e.submitter.dataset.go) || 'update';
    SN.api('PUT', 'cart.php', { items: quantities() }).then(function (r) {
      if (!r.ok) { SN.alert('#cart-msg', r.data.message); return; }
      if (go === 'checkout') { location.href = 'checkout.html'; return; }
      draw(r.data); SN.toast('Cart updated.');
    });
  });
  box.addEventListener('click', function (e) {
    var b = e.target.closest('[data-remove]'); if (!b) return;
    b.disabled = true;
    SN.api('DELETE', 'cart.php?product_id=' + b.dataset.remove).then(function (r) { if (r.ok) { draw(r.data); SN.toast('Removed from cart.'); } });
  });
  SN.api('GET', 'cart.php').then(function (r) { if (r.ok) draw(r.data); else SN.alert(box, r.data.message); });
});
