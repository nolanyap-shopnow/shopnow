/* profile.html: GET / PUT api/profile.php, POST picture, PUT api/password.php */
SN.boot({ login: true, title: 'My Profile' }).then(function (s) {
  var form = document.getElementById('profile-form'), pw = document.getElementById('pw-form'), msg = document.getElementById('profile-msg');
  var mustChange = !!(s.user && s.user.must_change);
  if (mustChange) {   // after an admin reset: only the password form is usable until a new password is chosen
    var note = document.createElement('div');
    note.className = 'alert alert-warning'; note.setAttribute('role', 'alert');
    note.textContent = 'Your password was reset by an administrator. Type the temporary password from your email as the current password, then choose your own new password.';
    pw.parentNode.insertBefore(note, pw);
    Array.prototype.forEach.call(form.elements, function (el) { el.disabled = true; });
    var b2 = document.getElementById('pw-email'); if (b2) b2.disabled = true;
    setTimeout(function () { pw.scrollIntoView({ block: 'center' }); pw.elements.current_password.focus(); }, 300);
  }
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

  /* Photos up to 10 MB are accepted. Before uploading, the browser resizes the picture
     to 800 px (JPEG), so even a 10 MB photo uploads as a small file on any host. */
  function shrinkPic(file) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type) || !window.createImageBitmap) return Promise.resolve(file);
    return createImageBitmap(file).then(function (bmp) {
      var scale = Math.min(1, 800 / Math.max(bmp.width, bmp.height));
      if (scale === 1 && file.size <= 1024 * 1024) return file;
      var c = document.createElement('canvas'); c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
      var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
      return new Promise(function (res) {
        c.toBlob(function (blob) { res(blob && blob.size < file.size ? new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : file); }, 'image/jpeg', 0.88);
      });
    }).catch(function () { return file; });
  }
  /* warn as soon as a too-big file is chosen */
  form.elements.profile_picture.addEventListener('change', function () {
    var f = this.files[0];
    if (f && f.size > 10 * 1024 * 1024) { SN.alert(msg, 'Image must be 10 MB or smaller. This one is ' + (f.size / 1048576).toFixed(2) + ' MB. Please choose a smaller photo.', 'danger'); this.value = ''; }
    else SN.alert(msg, '');
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var btn = form.querySelector('button[type=submit]'); SN.busy(btn, true);
    var file = form.elements.profile_picture.files[0];
    if (file && file.size > 10 * 1024 * 1024) { SN.busy(btn, false); SN.alert(msg, 'Image must be 10 MB or smaller. This one is ' + (file.size / 1048576).toFixed(2) + ' MB.', 'danger'); return; }
    var body = { name: form.elements.name.value, contact_number: form.elements.contact_number.value };
    if (!document.getElementById('shop-field').hidden) body.shop_name = form.elements.shop_name.value;
    SN.api('PUT', 'profile.php', body).then(function (r) {
      if (!r.ok || !file) return r;
      return shrinkPic(file).then(function (small) {
        var fd = new FormData(); fd.append('profile_picture', small);
        return SN.api('POST', 'profile.php', fd, { form: true });
      });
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
      if (r.ok && mustChange) { SN.flashNext(r.data.message); location.href = SN.url(r.data.next || s.user.home); return; }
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
