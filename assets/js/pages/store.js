/* store?id=<seller id>: a seller's store, like Shopee.
     GET  api/shops.php?id=          store name, number of products, items sold
     GET  api/products.php?seller=   the store's products (search, category, sort, pages)
     POST api/cart.php {items: [...]} add all ticked products to the cart at once */
SN.boot({ title: 'Store' }).then(function (s) {
  var id = parseInt(SN.qs('id'), 10) || 0, u = s.user;
  var q = SN.qs('q') || '', sort = ['newest', 'low', 'high'].indexOf(SN.qs('sort')) >= 0 ? SN.qs('sort') : 'newest', page = parseInt(SN.qs('page'), 10) || 1;
  var head = document.getElementById('store-head'), grid = document.getElementById('store-items'), bar = document.getElementById('pick-bar');
  var picked = {}, list = [];   // picked[product id] = quantity
  var canShop = u && (u.role === 'customer' || u.role === 'seller') && u.id !== id;

  SN.api('GET', 'shops.php?id=' + id).then(function (r) {
    if (!r.ok) { document.getElementById('page').innerHTML = '<div class="empty-state"><h5>Store not found</h5><p>This seller may no longer be active.</p><a class="btn btn-primary" href="' + SN.url('./') + '">Back to shop</a></div>'; return; }
    var d = r.data.data;
    document.title = d.shop_name + ' · ShopNow';
    head.innerHTML = '<span class="store-ava">' + (d.picture ? '<img src="' + SN.esc(d.picture) + '" alt="">' : SN.esc(SN.firstLetter(d.shop_name))) + '</span>' +
      '<div><h1 class="store-name">' + SN.esc(d.shop_name) + '</h1><p class="store-sub">' + SN.icon('check', 14) + ' Seller verified by ShopNow admins · Joined ' + SN.fmtDate(d.joined) + '</p></div>' +
      '<div class="store-stats"><span><b>' + d.products + '</b>Products</span><span><b>' + d.available + '</b>In stock</span><span><b>' + d.sold + '</b>Items sold</span></div>';
    var cats = document.getElementById('store-cats');
    if (d.categories.length > 1) cats.innerHTML = '<a class="' + (!q ? 'on' : '') + '" href="' + SN.esc(SN.withQs({ q: '', page: '' })) + '">All</a>' +
      d.categories.map(function (c) { return '<a class="' + (q === c.name ? 'on' : '') + '" href="' + SN.esc(SN.withQs({ q: c.name, page: '' })) + '">' + SN.esc(c.name) + ' (' + c.count + ')</a>'; }).join('');
    var note = document.getElementById('store-note');
    if (u && u.id === id) { note.hidden = false; note.innerHTML = 'This is your store. This is how buyers see it. <a href="' + SN.url('seller/products') + '">Manage your products</a>'; }
    else if (!u) { note.hidden = false; note.innerHTML = '<a href="' + SN.url('login?next=' + encodeURIComponent('store?id=' + id)) + '">Log in</a> to tick several products and add them to your cart at once.'; }
    else if (canShop) { note.hidden = false; note.innerHTML = 'Tick the products you want, choose how many, then press <b>Add to cart</b>.'; }
  });

  var f = document.getElementById('store-search');
  f.elements.q.value = q; f.elements.sort.value = sort; f.elements.id.value = id;
  f.elements.sort.addEventListener('change', function () { f.submit(); });

  function card(p, i) {
    var st = p.stock, can = canShop && st > 0, imgs = p.images || [];
    var h = '<article class="p-card pickable" data-reveal style="--d:' + ((i % 4) * 0.06) + 's" data-id="' + p.id + '">';
    if (can) h += '<label class="pick" title="Select"><input type="checkbox" class="sn-check" data-pick="' + p.id + '" aria-label="Select ' + SN.esc(p.name) + '"></label>';
    h += '<a class="p-link" href="' + SN.url('product?id=' + p.id) + '">';
    h += imgs.length ? '<div class="p-media"><img src="' + SN.esc(imgs[0]) + '" alt="" loading="lazy">' : '<div class="p-media t' + (p.id % 4) + '">' + SN.esc(SN.firstLetter(p.name));
    if (st <= 0) h += '<span class="stock-tag out">Sold out</span>'; else if (st <= 5) h += '<span class="stock-tag low">Only ' + st + ' left</span>';
    h += '</div><div class="p-info"><div><small>' + SN.esc(p.category) + '</small><h3 class="p-name">' + SN.esc(p.name) + '</h3><small>' + (st > 0 ? st + ' in stock' : 'Out of stock') + '</small></div><span class="price-pill">' + SN.money(p.price) + '</span></div></a>';
    if (can) h += '<div class="pick-qty">Qty <span class="qty-box"><button type="button" data-step="-1" data-pid="' + p.id + '" aria-label="Less">−</button><input type="number" min="1" max="' + st + '" value="1" data-qty="' + p.id + '" aria-label="Quantity"><button type="button" data-step="1" data-pid="' + p.id + '" aria-label="More">+</button></span></div>';
    return h + '</article>';
  }
  function updateBar() {
    var ids = Object.keys(picked), n = 0, total = 0;
    ids.forEach(function (k) { var p = list.filter(function (x) { return x.id === +k; })[0]; if (p) { n += picked[k]; total += p.price * picked[k]; } });
    grid.querySelectorAll('[data-pick]').forEach(function (c) { c.checked = !!picked[c.dataset.pick]; c.closest('.p-card').classList.toggle('picked', c.checked); });
    var avail = grid.querySelectorAll('[data-pick]');
    var all = document.getElementById('pick-all'); all.checked = avail.length > 0 && ids.length === avail.length; all.disabled = !avail.length;
    document.getElementById('pick-count').textContent = ids.length ? ids.length + ' product' + (ids.length > 1 ? 's' : '') + ' (' + n + ' item' + (n > 1 ? 's' : '') + ')' : 'Nothing selected';
    document.getElementById('pick-total').textContent = SN.money(total);
    document.getElementById('pick-add').disabled = !ids.length;
  }
  function qtyOf(pid) { var i = grid.querySelector('[data-qty="' + pid + '"]'); var v = Math.max(1, Math.min(+i.max, parseInt(i.value, 10) || 1)); i.value = v; return v; }

  var params = new URLSearchParams({ seller: id, sort: sort, page: page, limit: 24 }); if (q) params.set('q', q);
  SN.api('GET', 'products.php?' + params).then(function (r) {
    if (!r.ok) { SN.alert(grid, r.data.message); return; }
    list = r.data.data;
    grid.innerHTML = list.map(card).join('');
    document.getElementById('store-empty').hidden = list.length > 0;
    document.getElementById('store-pager').innerHTML = SN.pagination(r.data.page, r.data.pages);
    bar.hidden = !canShop || !list.some(function (p) { return p.stock > 0; });
    updateBar(); SN.after(grid);
  });

  grid.addEventListener('change', function (e) {
    var c = e.target.closest('[data-pick]'), qi = e.target.closest('[data-qty]');
    if (c) { if (c.checked) picked[c.dataset.pick] = qtyOf(c.dataset.pick); else delete picked[c.dataset.pick]; updateBar(); }
    if (qi) { var v = qtyOf(qi.dataset.qty); if (picked[qi.dataset.qty]) picked[qi.dataset.qty] = v; else picked[qi.dataset.qty] = v; updateBar(); }
  });
  grid.addEventListener('click', function (e) {
    var b = e.target.closest('[data-step]'); if (!b) return;
    var i = grid.querySelector('[data-qty="' + b.dataset.pid + '"]');
    i.value = Math.max(1, Math.min(+i.max, (parseInt(i.value, 10) || 1) + (+b.dataset.step)));
    picked[b.dataset.pid] = +i.value; updateBar();   // changing the quantity also ticks the product
  });
  document.getElementById('pick-all').addEventListener('change', function (e) {
    grid.querySelectorAll('[data-pick]').forEach(function (c) { if (e.target.checked) picked[c.dataset.pick] = qtyOf(c.dataset.pick); else delete picked[c.dataset.pick]; });
    updateBar();
  });
  document.getElementById('pick-add').addEventListener('click', function () {
    var items = Object.keys(picked).map(function (k) { return { product_id: +k, quantity: picked[k] }; });
    var btn = this; SN.busy(btn, true, 'Adding…');
    SN.api('POST', 'cart.php', { items: items }).then(function (r) {
      SN.busy(btn, false);
      if (!r.ok) { SN.toast(r.data.message || 'Could not add to cart', true); return; }
      try {   // the products just added start ticked in the cart
        var sel = JSON.parse(sessionStorage.getItem('sn_cart_sel') || '{}');
        (r.data.added || []).forEach(function (k) { sel[k] = true; }); sessionStorage.setItem('sn_cart_sel', JSON.stringify(sel));
      } catch (x) {}
      var first = grid.querySelector('.p-card.picked .p-media img'); if (window.flyToCart) window.flyToCart(first);
      SN.setCartCount(r.data.count); SN.toast(r.data.message);
      picked = {}; grid.querySelectorAll('[data-qty]').forEach(function (i) { i.value = 1; }); updateBar();
      document.getElementById('view-cart').hidden = false;
    });
  });
});
