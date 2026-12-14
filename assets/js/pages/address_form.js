/* address_form.html (?id=5 to edit, &return=checkout): GET + POST / PUT / DELETE api/addresses.php
   The Region > Province > City > Barangay picker is assets/js/address.js (loaded after the form is filled). */
SN.boot({ login: true, title: 'Address' }).then(function () {
  var id = parseInt(SN.qs('id'), 10) || 0, toCheckout = SN.qs('return') === 'checkout';
  var items = (SN.qs('items') || '').replace(/[^0-9,]/g, '');
  var back = toCheckout ? 'checkout' + (items ? '?items=' + items : '') : 'addresses';
  var form = document.querySelector('[data-address-form]'), msg = document.getElementById('addr-msg');
  document.getElementById('back').href = back;
  document.getElementById('addr-title').textContent = id ? 'Edit Address' : 'New Address';
  document.title = (id ? 'Edit Address' : 'New Address') + ' · ShopNow';

  SN.api('GET', 'addresses.php?id=' + id).then(function (r) {
    if (!r.ok) { SN.alert(msg, r.data.message); return; }
    var a = r.data.data;
    ['full_name', 'phone', 'postal_code', 'street', 'region', 'region_code', 'province', 'province_code', 'city', 'city_code', 'barangay', 'barangay_code']
      .forEach(function (k) { form.elements[k].value = a[k] || ''; });
    form.querySelectorAll('input[name=label]').forEach(function (x) { x.checked = x.value === (a.label || 'Home'); });
    var def = form.elements.is_default; def.checked = !!a.is_default;
    if ((id && a.is_default) || r.data.first) def.disabled = true;
    if (id && a.is_default) document.getElementById('default-note').hidden = false;
    var loc = [a.region, a.province, a.city, a.barangay].filter(Boolean).join(', '), lt = form.querySelector('[data-loc-text]');
    if (loc) { lt.textContent = loc; lt.classList.remove('ph'); }
    if (id) document.getElementById('del-btn').hidden = false;
    var sc = document.createElement('script'); sc.src = SN.url('assets/js/address.js?v=10'); document.body.appendChild(sc);   // the location picker
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (e.defaultPrevented && form.dataset.blocked) return;
    setTimeout(function () {   // address.js checks the form first; it marks problems and stops here
      if (form.querySelector('.uline.invalid') || !['region', 'province', 'city', 'barangay'].every(function (k) { return form.elements[k].value; })) return;
      var body = SN.formData(form);
      body.is_default = form.elements.is_default.checked;
      var btn = form.querySelector('button[type=submit]'); SN.busy(btn, true);
      SN.api(id ? 'PUT' : 'POST', 'addresses.php' + (id ? '?id=' + id : ''), body).then(function (r) {
        SN.busy(btn, false);
        if (!r.ok) { SN.alert(msg, r.data.message); return; }
        SN.flashNext(r.data.message);
        location.href = toCheckout ? 'checkout?address=' + r.data.data.id + (items ? '&items=' + items : '') : 'addresses';
      });
    }, 0);
  });
  document.getElementById('del-btn').addEventListener('click', function () {
    if (!confirm('Delete this address?')) return;
    SN.api('DELETE', 'addresses.php?id=' + id).then(function (r) {
      if (!r.ok) { SN.alert(msg, r.data.message); return; }
      SN.flashNext(r.data.message); location.href = back;
    });
  });
});
