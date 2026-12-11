/* addresses.html: GET api/addresses.php, PUT ?id= {is_default: true} */
SN.boot({ login: true, title: 'My Addresses' }).then(function () {
  var box = document.getElementById('addr-list');
  function load() {
    SN.api('GET', 'addresses.php').then(function (r) {
      if (!r.ok) { SN.alert(box, r.data.message); return; }
      if (!r.data.data.length) {
        box.innerHTML = '<div class="empty-state"><h5>No addresses yet</h5><p>Add where you want your orders delivered.</p><a class="btn btn-orange" href="address_form.html">Add New Address</a></div>'; return;
      }
      box.innerHTML = '<div class="addr-list">' + r.data.data.map(function (a, i) {
        return '<article class="addr-item" data-reveal style="--d:' + (Math.min(i, 6) * 0.05) + 's"><div class="addr-main"><p class="addr-who"><b>' + SN.esc(a.full_name) + '</b><span>' + SN.esc(a.phone) + '</span></p>' +
          '<p class="addr-line">' + SN.esc(a.street) + '</p><p class="addr-line">' + SN.esc(a.area) + '</p><p class="addr-tags">' + (a.is_default ? '<span class="tag orange">Default</span>' : '') + '<span class="tag">' + SN.esc(a.label) + '</span></p></div>' +
          '<div class="addr-side"><a class="btn btn-sm btn-outline-primary" href="address_form.html?id=' + a.id + '">Edit</a>' + (a.is_default ? '' : '<button class="btn btn-sm btn-outline-secondary" data-default="' + a.id + '">Set as default</button>') + '</div></article>';
      }).join('') + '</div>';
      SN.after(box);
    });
  }
  box.addEventListener('click', function (e) {
    var b = e.target.closest('[data-default]'); if (!b) return;
    SN.api('PUT', 'addresses.php?id=' + b.dataset.default, { is_default: true }).then(function (r) { SN.toast(r.data.message, !r.ok); load(); });
  });
  load();
});
