/* reset?token=...: GET + PUT api/password.php (also used for "set your password" links) */
SN.boot({ title: 'Reset password' }).then(function () {
  var token = SN.qs('token') || '', form = document.getElementById('reset-form'), box = document.getElementById('reset-msg');
  if (SN.qs('change')) { document.getElementById('reset-title').textContent = 'Change your password'; document.title = 'Change password · ShopNow'; }
  SN.api('GET', 'password.php?token=' + encodeURIComponent(token)).then(function (r) {
    if (!r.ok || !r.data.valid) { SN.alert(box, 'Invalid or expired reset link.', 'info'); return; }
    form.hidden = false;
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var btn = form.querySelector('button[type=submit]'); SN.busy(btn, true);
    SN.api('PUT', 'password.php', { token: token, password: form.elements.password.value }).then(function (r) {
      SN.busy(btn, false);
      if (!r.ok) { SN.alert(box, r.data.message); return; }
      location.href = SN.url(r.data.next || 'login');   // logged in: back to the profile; otherwise: log in
    });
  });
});
