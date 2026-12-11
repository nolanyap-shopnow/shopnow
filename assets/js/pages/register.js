/* register.html: POST api/register.php */
SN.boot({ guest: true, title: 'Register' }).then(function () {
  var form = document.getElementById('register-form'), box = document.getElementById('register-msg');
  var role = form.elements.role, shop = document.querySelector('[data-shop-field]');
  role.addEventListener('change', function () { shop.hidden = role.value !== 'seller'; });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var btn = form.querySelector('button[type=submit]'); SN.busy(btn, true, 'Creating account…');
    SN.api('POST', 'register.php', SN.formData(form)).then(function (r) {
      SN.busy(btn, false);
      if (!r.ok) { SN.alert(box, r.data.message); return; }
      location.href = SN.url('login.html');   // the success message is shown there
    });
  });
});
