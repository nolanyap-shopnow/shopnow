/* forgot.html: POST api/password.php */
SN.boot({ title: 'Forgot password' }).then(function () {
  var form = document.getElementById('forgot-form'), box = document.getElementById('forgot-msg');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var btn = form.querySelector('button[type=submit]'); SN.busy(btn, true);
    SN.api('POST', 'password.php', SN.formData(form)).then(function (r) {
      SN.busy(btn, false);
      SN.alert(box, r.data.message, r.ok ? 'info' : 'danger');
      if (r.ok) form.reset();
    });
  });
});
