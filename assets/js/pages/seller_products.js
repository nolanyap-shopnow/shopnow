/* seller/products.html: the seller's own products through the REST API
     GET    api/products.php?mine=1     list
     POST   api/products.php            add
     PUT    api/products.php?id=        change
     DELETE api/products.php?id=        delete */
SN.boot({ roles: ['seller'], title: 'My Products', deniedText: 'Only seller accounts have products.' }).then(function () {
  var form = document.getElementById('product-form'), msg = document.getElementById('prod-msg'), table = document.getElementById('prod-table');
  var page = parseInt(SN.qs('page'), 10) || 1, editing = 0, cache = {};
  var gallery = [];   // extra photos: paths or links
  var status = document.getElementById('up-status');

  /* ---------- photo uploads (POST api/uploads.php) ---------- */
  function imgSrc(p) { return /^https?:\/\//i.test(p) ? p : SN.apiBase.replace(/api\/$/, '') + p; }   // uploaded paths live on the back end
  function paintMain() {
    var v = form.elements.image.value.trim(), box = document.getElementById('main-prev');
    box.innerHTML = v ? '<img src="' + SN.esc(imgSrc(v)) + '" alt="Main photo">' : '<small>No photo yet</small>';
    document.getElementById('main-clear').hidden = !v;
  }
  function paintGallery() {
    document.getElementById('gal-thumbs').innerHTML = gallery.map(function (g, i) {
      return '<span class="gal-thumb"><img src="' + SN.esc(imgSrc(g)) + '" alt=""><button type="button" data-gal-del="' + i + '" aria-label="Remove photo">×</button></span>';
    }).join('') || '<small class="text-muted">No extra photos.</small>';
  }
  /* Phone photos are often several MB: shrink big ones to max 1600 px (JPEG) before uploading. */
  function shrink(file) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type) || !window.createImageBitmap) return Promise.resolve(file);
    return createImageBitmap(file).then(function (bmp) {
      var max = 1600, scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
      if (scale === 1 && file.size <= 1024 * 1024) return file;   // already small
      var c = document.createElement('canvas'); c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
      var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
      return new Promise(function (res) { c.toBlob(function (blob) { res(blob && blob.size < file.size ? new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : file); }, 'image/jpeg', 0.85); });
    }).catch(function () { return file; });
  }
  function upload(file) {
    return shrink(file).then(send);
  }
  function send(file) {
    var fd = new FormData(); fd.append('image', file);
    return SN.api('POST', 'uploads.php', fd, { form: true }).then(function (r) {
      if (!r.ok) throw new Error(r.data.message || 'Upload failed');
      return r.data.path;
    });
  }
  document.getElementById('main-file').addEventListener('change', function () {
    var f = this.files[0]; if (!f) return; this.value = '';
    status.textContent = 'Uploading ' + f.name + '…';
    upload(f).then(function (path) { form.elements.image.value = path; paintMain(); status.textContent = 'Photo uploaded. Press Save product to keep it.'; })
      .catch(function (e) { status.textContent = ''; SN.alert(msg, e.message); });
  });
  document.getElementById('gal-files').addEventListener('change', function () {
    var files = Array.prototype.slice.call(this.files, 0, Math.max(0, 8 - gallery.length)); this.value = '';
    if (!files.length) { SN.alert(msg, 'You can have up to 8 extra photos.'); return; }
    var done = 0; status.textContent = 'Uploading ' + files.length + ' photo(s)…';
    files.reduce(function (chain, f) {   // one at a time
      return chain.then(function () { return upload(f).then(function (path) { gallery.push(path); done++; paintGallery(); }); });
    }, Promise.resolve()).then(function () { status.textContent = done + ' photo(s) uploaded. Press Save product to keep them.'; })
      .catch(function (e) { status.textContent = done ? done + ' uploaded.' : ''; SN.alert(msg, e.message); });
  });
  document.getElementById('gal-add-link').addEventListener('click', function () {
    var i = document.getElementById('gal-link'), v = i.value.trim();
    if (!/^https?:\/\//i.test(v)) { SN.alert(msg, 'Paste a full image link starting with https://'); return; }
    if (gallery.length >= 8) { SN.alert(msg, 'You can have up to 8 extra photos.'); return; }
    gallery.push(v); i.value = ''; paintGallery();
  });
  document.getElementById('gal-thumbs').addEventListener('click', function (e) {
    var b = e.target.closest('[data-gal-del]'); if (b) { gallery.splice(+b.dataset.galDel, 1); paintGallery(); }
  });
  document.getElementById('main-clear').addEventListener('click', function () { form.elements.image.value = ''; paintMain(); });
  form.elements.image.addEventListener('change', paintMain);

  function setForm(p) {
    editing = p ? p.id : 0;
    document.getElementById('form-title').textContent = p ? 'Edit product' : 'Add product';
    document.getElementById('cancel-edit').hidden = !p;
    form.elements.name.value = p ? p.name : ''; form.elements.price.value = p ? p.price : ''; form.elements.stock.value = p ? p.stock : '';
    form.elements.image.value = p ? (p.image || '') : ''; form.elements.category.value = p && p.category !== 'General' ? p.category : '';
    gallery = p ? p.gallery.slice() : []; form.elements.description.value = p ? p.description : '';
    paintMain(); paintGallery(); status.textContent = '';
    if (p) form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function load() {
    SN.api('GET', 'products.php?mine=1&limit=20&page=' + page).then(function (r) {
      if (!r.ok) { SN.alert(msg, r.data.message); return; }
      cache = {}; r.data.data.forEach(function (p) { cache[p.id] = p; });
      table.innerHTML = '<table class="table bg-white"><tr><th>Product</th><th>Price</th><th>Stock</th><th>Action</th></tr>' + r.data.data.map(function (p) {
        return '<tr><td><a href="' + SN.url('product?id=' + p.id) + '">' + SN.esc(p.name) + '</a><br><small class="text-muted">' + SN.esc(p.sku) + ' · ' + SN.esc(p.category) + '</small></td><td>' + SN.money(p.price) + '</td><td>' + p.stock + '</td>' +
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
                 gallery: gallery.slice() };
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
  paintMain(); paintGallery();
  if (SN.qs('new')) form.elements.name.focus();
  load();
});
