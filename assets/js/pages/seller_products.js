/* seller/products.html: the seller's own products through the REST API
     GET    api/products.php?mine=1     list
     POST   api/products.php            add
     PUT    api/products.php?id=        change
     DELETE api/products.php?id=        delete */
SN.boot({ roles: ['seller'], title: 'My Products', deniedText: 'Only seller accounts have products.' }).then(function () {
  var form = document.getElementById('product-form'), msg = document.getElementById('prod-msg'), table = document.getElementById('prod-table');
  var page = parseInt(SN.qs('page'), 10) || 1, editing = 0, cache = {};

  function setForm(p) {
    editing = p ? p.id : 0;
    document.getElementById('form-title').textContent = p ? 'Edit product' : 'Add product';
    document.getElementById('cancel-edit').hidden = !p;
    form.elements.name.value = p ? p.name : ''; form.elements.price.value = p ? p.price : ''; form.elements.stock.value = p ? p.stock : '';
    form.elements.image.value = p ? (p.image || '') : ''; form.elements.category.value = p && p.category !== 'General' ? p.category : '';
    form.elements.gallery.value = p ? p.gallery.join('\n') : ''; form.elements.description.value = p ? p.description : '';
    if (p) form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function load() {
    SN.api('GET', 'products.php?mine=1&limit=20&page=' + page).then(function (r) {
      if (!r.ok) { SN.alert(msg, r.data.message); return; }
      cache = {}; r.data.data.forEach(function (p) { cache[p.id] = p; });
      table.innerHTML = '<table class="table bg-white"><tr><th>Product</th><th>Price</th><th>Stock</th><th>Action</th></tr>' + r.data.data.map(function (p) {
        return '<tr><td><a href="' + SN.url('product.html?id=' + p.id) + '">' + SN.esc(p.name) + '</a><br><small class="text-muted">' + SN.esc(p.sku) + ' · ' + SN.esc(p.category) + '</small></td><td>' + SN.money(p.price) + '</td><td>' + p.stock + '</td>' +
          '<td class="text-nowrap"><button class="btn btn-sm btn-outline-primary" data-edit="' + p.id + '">Edit</button> <button class="btn btn-sm btn-danger" data-del="' + p.id + '">Delete</button></td></tr>';
      }).join('') + '</table>' + (r.data.total ? '' : '<div class="empty-state"><h5>No products yet</h5><p>Add your first product with the form above.</p></div>') + SN.pagination(r.data.page, r.data.pages);
      var want = parseInt(SN.qs('edit'), 10);
      if (want && !editing) {
        if (cache[want]) setForm(cache[want]);
        else SN.api('GET', 'products.php?id=' + want).then(function (x) { if (x.ok && x.data.data.seller.id === SN.session.user.id) setForm(x.data.data); });
      }
    });
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = SN.formData(form), btn = form.querySelector('button[type=submit]');
    var body = { name: f.name, price: f.price === '' ? null : +f.price, stock: f.stock === '' ? 0 : +f.stock, image: f.image, category: f.category, description: f.description,
                 gallery: f.gallery.split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean) };
    SN.busy(btn, true);
    SN.api(editing ? 'PUT' : 'POST', 'products.php' + (editing ? '?id=' + editing : ''), body).then(function (r) {
      SN.busy(btn, false);
      if (!r.ok) { SN.alert(msg, r.data.message); return; }
      SN.alert(msg, editing ? 'Product saved.' : 'Product added.', 'info');
      setForm(null); history.replaceState(null, '', SN.withQs({ edit: '', 'new': '' })); load();
    });
  });
  document.getElementById('cancel-edit').addEventListener('click', function () { setForm(null); history.replaceState(null, '', SN.withQs({ edit: '' })); });
  table.addEventListener('click', function (e) {
    var ed = e.target.closest('[data-edit]'), del = e.target.closest('[data-del]');
    if (ed) setForm(cache[ed.dataset.edit]);
    if (del && confirm('Delete product?')) {
      SN.api('DELETE', 'products.php?id=' + del.dataset.del).then(function (r) { SN.alert(msg, r.data.message, r.ok ? 'info' : 'danger'); if (r.ok) load(); });
    }
  });
  if (SN.qs('new')) form.elements.name.focus();
  load();
});
