/* profile.html: GET / PUT api/profile.php, POST picture, PUT api/password.php */
SN.boot({ login: true, title: 'My Profile' }).then(function (s) {
  var form = document.getElementById('profile-form'), pw = document.getElementById('pw-form'), msg = document.getElementById('profile-msg');
  function fill(d) {
    form.elements.name.value = d.name; form.elements.contact_number.value = d.contact_number || ''; document.getElementById('email').value = d.email;
    var shop = document.getElementById('shop-field');
    shop.hidden = d.role !== 'seller'; form.elements.shop_name.required = d.role === 'seller'; form.elements.shop_name.value = d.shop_name || '';
    var pic = document.getElementById('pic'); pic.hidden = !d.picture; if (d.picture) pic.src = d.picture;
    var shopBox = document.getElementById('shopper');
    if (d.role === 'customer' || d.role === 'seller') {
      shopBox.hidden = false;
      var a = d.default_address;
      document.getElementById('def-addr').innerHTML = a ? '<b>' + SN.esc(a.full_name) + '</b> ' + SN.esc(a.phone) + ' <span class="tag orange">Default</span><br>' + SN.esc(a.text)
        : 'No address yet. <a href="address_form">Add one</a> so checkout is quick.';
      document.getElementById('apply-link').hidden = d.role !== 'customer';
    }
  }
  SN.api('GET', 'profile.php').then(function (r) { if (r.ok) fill(r.data.data); else SN.alert(msg, r.data.message); });
  document.getElementById(SN.inApp ? 'push-test' : 'browser-notif').hidden = false; SN.desktopNotes.paint();

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var btn = form.querySelector('button[type=submit]'); SN.busy(btn, true);
    var file = form.elements.profile_picture.files[0];
    var body = { name: form.elements.name.value, contact_number: form.elements.contact_number.value };
    if (!document.getElementById('shop-field').hidden) body.shop_name = form.elements.shop_name.value;
    SN.api('PUT', 'profile.php', body).then(function (r) {
      if (!r.ok || !file) return r;
      var fd = new FormData(); fd.append('profile_picture', file);
      return SN.api('POST', 'profile.php', fd, { form: true });
    }).then(function (r) {
      SN.busy(btn, false);
      SN.alert(msg, r.data.message, r.ok ? 'success' : 'danger');
      if (r.ok) { fill(r.data.data); form.elements.profile_picture.value = ''; }
    });
  });
  pw.addEventListener('submit', function (e) {
    e.preventDefault();
    var btn = pw.querySelector('button[type=submit]'); SN.busy(btn, true);
    SN.api('PUT', 'password.php', SN.formData(pw)).then(function (r) {
      SN.busy(btn, false); SN.alert(msg, r.data.message, r.ok ? 'success' : 'danger'); if (r.ok) pw.reset();
    });
  });
  document.getElementById('pw-email').addEventListener('click', function () {
    var btn = this; SN.busy(btn, true, 'Sending…');
    SN.api('POST', 'password.php', { by_email: true }).then(function (r) { SN.busy(btn, false); SN.alert(msg, r.data.message, r.ok ? 'success' : 'danger'); });
  });
  document.getElementById('push-test').addEventListener('click', function () {
    SN.api('POST', 'profile.php?action=push_test', {}).then(function (r) { SN.alert(msg, r.data.message, r.ok ? 'success' : 'danger'); });
  });
});
