/* index.html (Explore): GET api/products.php with search, price range, sort and pages */
SN.boot({ title: 'Explore' }).then(function (s) {
  var q = SN.qs('q') || '', min = SN.qs('min') || '', max = SN.qs('max') || '';
  var sort = ['newest', 'low', 'high'].indexOf(SN.qs('sort')) >= 0 ? SN.qs('sort') : 'newest';
  var page = Math.max(1, parseInt(SN.qs('page'), 10) || 1);
  var searching = q || min || max, online = s.payments && s.payments.online, u = s.user;

  // header: tabs, search box, filters
  var form = document.getElementById('explore');
  form.elements.sort.value = sort; form.elements.q.value = q; form.elements.min.value = min; form.elements.max.value = max;
  document.querySelectorAll('[data-sort]').forEach(function (a) {
    a.classList.toggle('active', a.dataset.sort === sort);
    a.href = SN.withQs({ sort: a.dataset.sort === 'newest' ? '' : a.dataset.sort, page: '' }) + '#items';
  });
  if (min || max) { form.querySelector('.filter-pop').open = true; form.querySelector('summary').insertAdjacentHTML('beforeend', '<i class="dot"></i>'); }
  if (searching) document.getElementById('clear-all').hidden = false;

  // welcome boxes (first page, no search)
  if (!searching && page === 1) {
    document.getElementById('hero').hidden = false;
    document.getElementById('pay-title').textContent = online ? 'Pay your way' : 'Pay when it arrives';
    document.getElementById('pay-text').textContent = online ? 'Cash on delivery, GCash, Maya or card.' : 'Cash on delivery on every order. No card needed.';
    var sell = document.getElementById('sell-box');
    if (!u) sell.innerHTML = '<a class="go" href="register.html" aria-label="Create an account">' + SN.icon('arrow', 18) + '</a><h2>Sell on ShopNow</h2><p>Register as a seller. An admin reviews every account.</p>';
    else if (u.role === 'customer') sell.innerHTML = '<a class="go" href="seller/apply.html" aria-label="Start selling">' + SN.icon('arrow', 18) + '</a><h2>Start selling</h2><p>Open your own shop. You can keep shopping with the same account.</p>';
    else sell.innerHTML = '<a class="go" href="#items" aria-label="See products">' + SN.icon('arrow', 18) + '</a><h2>Fresh from sellers</h2><p>Every seller is reviewed by an admin before listing.</p>';
    var t = (online ? 'COD, GCash, Maya &amp; cards' : 'Cash on delivery');
    var one = '<span>' + t + '</span><span>Admin-verified sellers</span><span>Track every order</span><span>Save favourites with the heart</span><span>Quick view any product</span>';
    document.querySelector('.ticker-track').innerHTML = one + one;
  }

  // products
  var params = new URLSearchParams({ sort: sort, page: page, limit: 8 });
  if (q) params.set('q', q); if (min) params.set('min', min); if (max) params.set('max', max);
  var grid = document.getElementById('items'), pager = document.getElementById('pager');
  SN.api('GET', 'products.php?' + params).then(function (r) {
    if (!r.ok) { SN.alert('#flash', r.data.message); return; }
    var list = r.data.data;
    grid.innerHTML = list.map(function (p, i) { return SN.productCard(p, i, s); }).join('');
    document.getElementById('empty').hidden = list.length > 0;
    pager.innerHTML = SN.pagination(r.data.page, r.data.pages);
    SN.after(document.getElementById('page'));
  });
});
