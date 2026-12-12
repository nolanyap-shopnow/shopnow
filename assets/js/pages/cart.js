/* cart.html: Shopee-style cart, grouped by store.
     GET    api/cart.php                     items (each with its store)
     PUT    api/cart.php {items: {id: qty}}  change a quantity (the − / + buttons)
     DELETE api/cart.php?product_id=         remove an item (Edit > Delete)
   Ticked items are remembered in this browser; "Check out" sends only those to checkout. */
SN.boot({ roles: ['customer', 'seller'], title: 'Shopping Cart', deniedText: 'Only customer and seller accounts have a cart.' }).then(function () {
  var box = document.getElementById('cart'), data = null, editing = {}, timers = {};
  var SEL_KEY = 'sn_cart_sel';
  function loadSel() { try { return JSON.parse(sessionStorage.getItem(SEL_KEY) || '{}'); } catch (e) { return {}; } }
  function saveSel() { try { sessionStorage.setItem(SEL_KEY, JSON.stringify(sel)); } catch (e) {} }
  var sel = loadSel();   // sel[product id] = true / false

  /* group items by store, in the order they appear */
  function stores(items) {
    var order = [], map = {};
    items.forEach(function (it) {
      var sid = it.product.seller.id;
      if (!map[sid]) { map[sid] = { id: sid, name: it.product.seller.shop_name, items: [] }; order.push(map[sid]); }
      map[sid].items.push(it);
    });
    return order.map(function (k) { return k; });
  }
  function isSel(it) { return !it.sold_out && sel[it.product.id] !== false; }   // new items start ticked

  function itemHTML(it, edit) {
    var p = it.product, st = p.stock;
    var h = '<div class="sc-item' + (it.sold_out ? ' soldout' : '') + '" data-item="' + p.id + '">';
    h += '<input type="checkbox" class="sn-check" data-sel="' + p.id + '"' + (isSel(it) ? ' checked' : '') + (it.sold_out ? ' disabled' : '') + ' aria-label="Select ' + SN.esc(p.name) + '">';
    h += '<a class="sc-thumb" href="' + SN.url('product?id=' + p.id) + '">' + (p.image ? '<img src="' + SN.esc(p.image) + '" alt="">' : '<span class="ph">' + SN.esc(SN.firstLetter(p.name)) + '</span>') + '</a>';
    h += '<div class="sc-info"><a class="sc-name" href="' + SN.url('product?id=' + p.id) + '">' + SN.esc(p.name) + '</a><div class="sc-row">';
    if (it.sold_out) h += '<span class="tag bad">Sold out</span>';
    else h += '<span class="qty-box"><button type="button" data-q="-1" data-pid="' + p.id + '"' + (it.quantity <= 1 ? ' disabled' : '') + ' aria-label="Less">−</button>' +
      '<input type="number" min="1" max="' + st + '" value="' + it.quantity + '" data-qty="' + p.id + '" aria-label="Quantity">' +
      '<button type="button" data-q="1" data-pid="' + p.id + '"' + (it.quantity >= st ? ' disabled' : '') + ' aria-label="More">+</button></span>' +
      (st <= 5 ? '<span class="sc-meta">Only ' + st + ' left</span>' : '');
    h += '</div><span class="sc-price">' + SN.money(p.price) + '</span></div>';
    h += edit ? '<button type="button" class="sc-del" data-del="' + p.id + '">Delete</button>'
              : '<div class="sc-sub"><small>Subtotal</small><b>' + SN.money(it.subtotal) + '</b></div>';
    return h + '</div>';
  }
  function draw() {
    var d = data;
    SN.setCartCount(d.count);
    if (!d.items.length) {
      box.innerHTML = '<div class="empty-state" data-reveal><h5>Your cart is empty</h5><p>Find something you like and add it here.</p><a class="btn btn-primary" href="' + SN.url('./#items') + '">Start shopping</a></div>';
      SN.after(box); return;
    }
    var h = '<div id="cart-msg"></div>';
    stores(d.items).forEach(function (st) {
      var avail = st.items.filter(function (it) { return !it.sold_out; });
      var allOn = avail.length > 0 && avail.every(isSel), edit = !!editing[st.id];
      var storeSel = st.items.filter(isSel), storeTotal = storeSel.reduce(function (a, it) { return a + it.subtotal; }, 0);
      h += '<section class="sc-store" data-store="' + st.id + '"><header class="sc-head">' +
        '<input type="checkbox" class="sn-check" data-store-sel="' + st.id + '"' + (allOn ? ' checked' : '') + (avail.length ? '' : ' disabled') + ' aria-label="Select all from ' + SN.esc(st.name) + '">' +
        '<a class="sc-shop" href="' + SN.url('store?id=' + st.id) + '">' + SN.icon('store', 18) + '<span>' + SN.esc(st.name) + '</span>' + SN.icon('right', 15) + '</a>' +
        '<button type="button" class="sc-edit" data-edit="' + st.id + '">' + (edit ? 'Done' : 'Edit') + '</button></header>';
      st.items.forEach(function (it) { h += itemHTML(it, edit); });
      h += '<div class="sc-foot">' + SN.icon('store', 15) + '<span>' + (storeSel.length ? storeSel.length + ' selected from this store · ' + SN.money(storeTotal) : 'Nothing selected from this store') +
        ' · <a href="' + SN.url('store?id=' + st.id) + '">Add more from this store</a></span></div></section>';
    });
    var chosen = d.items.filter(isSel), n = chosen.reduce(function (a, it) { return a + it.quantity; }, 0);
    var total = chosen.reduce(function (a, it) { return a + it.subtotal; }, 0);
    var avail = d.items.filter(function (it) { return !it.sold_out; });
    h += '<div class="sc-bar"><label><input type="checkbox" class="sn-check" id="sel-all"' + (avail.length && avail.every(isSel) ? ' checked' : '') + '> Select All</label>' +
      (chosen.length ? '<button type="button" class="btn btn-sm btn-link text-danger" id="del-sel">Delete (' + chosen.length + ')</button>' : '') +
      '<span class="sc-total">Total (' + n + ' item' + (n === 1 ? '' : 's') + '):<br><b>' + SN.money(total) + '</b></span>' +
      '<button type="button" class="btn btn-orange" id="go-checkout"' + (chosen.length ? '' : ' disabled') + '>Check out (' + chosen.length + ')</button></div>';
    box.innerHTML = h;
  }
  function load() { SN.api('GET', 'cart.php').then(function (r) { if (!r.ok) { SN.alert(box, r.data.message); return; } data = r.data; draw(); SN.after(box); }); }

  /* change a quantity: update the screen now, save after a short pause */
  function setQty(pid, q) {
    var it = data.items.filter(function (x) { return x.product.id === +pid; })[0]; if (!it) return;
    q = Math.max(1, Math.min(it.product.stock, q || 1));
    it.quantity = q; it.subtotal = Math.round(it.product.price * q * 100) / 100;
    sel[pid] = true; saveSel(); draw();
    clearTimeout(timers[pid]);
    timers[pid] = setTimeout(function () {
      var items = {}; items[pid] = q;
      SN.api('PUT', 'cart.php', { items: items }).then(function (r) { if (!r.ok) SN.toast(r.data.message, true); else { data = r.data; draw(); } });
    }, 350);
  }
  function remove(ids) {
    Promise.all(ids.map(function (pid) { return SN.api('DELETE', 'cart.php?product_id=' + pid); })).then(function (rs) {
      var last = rs[rs.length - 1]; ids.forEach(function (k) { delete sel[k]; }); saveSel();
      if (last && last.ok) { data = last.data; draw(); SN.toast(ids.length > 1 ? ids.length + ' items removed.' : 'Removed from cart.'); }
    });
  }

  box.addEventListener('click', function (e) {
    var t = e.target;
    var q = t.closest('[data-q]'); if (q) { var inp = box.querySelector('[data-qty="' + q.dataset.pid + '"]'); setQty(q.dataset.pid, (parseInt(inp.value, 10) || 1) + (+q.dataset.q)); return; }
    var ed = t.closest('[data-edit]'); if (ed) { editing[ed.dataset.edit] = !editing[ed.dataset.edit]; draw(); return; }
    var del = t.closest('[data-del]'); if (del) { remove([del.dataset.del]); return; }
    if (t.id === 'del-sel') { var ids = data.items.filter(isSel).map(function (it) { return it.product.id; }); if (confirm('Remove ' + ids.length + ' selected item(s) from your cart?')) remove(ids); return; }
    if (t.id === 'go-checkout') {
      var chosen = data.items.filter(isSel).map(function (it) { return it.product.id; });
      if (chosen.length) location.href = SN.url('checkout?items=' + chosen.join(','));
    }
  });
  box.addEventListener('change', function (e) {
    var t = e.target;
    if (t.dataset.sel) { sel[t.dataset.sel] = t.checked; saveSel(); draw(); }
    else if (t.dataset.storeSel) {
      data.items.forEach(function (it) { if (it.product.seller.id === +t.dataset.storeSel && !it.sold_out) sel[it.product.id] = t.checked; });
      saveSel(); draw();
    } else if (t.id === 'sel-all') { data.items.forEach(function (it) { if (!it.sold_out) sel[it.product.id] = t.checked; }); saveSel(); draw(); }
    else if (t.dataset.qty) setQty(t.dataset.qty, parseInt(t.value, 10));
  });
  load();
});
