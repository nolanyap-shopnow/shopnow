/* login.html: POST api/auth.php */
SN.boot({ guest: true, title: 'Login' }).then(function () {
  var form = document.getElementById('login-form'), box = document.getElementById('login-msg');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var btn = form.querySelector('button[type=submit]'); SN.busy(btn, true, 'Logging in…');
    SN.api('POST', 'auth.php', SN.formData(form)).then(function (r) {
      SN.busy(btn, false);
      if (!r.ok) {
        SN.alert(box, r.data.message);
        if (r.data.need_verify) box.querySelector('.alert').insertAdjacentHTML('beforeend', ' <a href="resend_verification">Resend verification email</a>');
        return;
      }
      location.href = r.data.user.must_change ? SN.url('profile') : (SN.safeNext(SN.qs('next')) || SN.url(r.data.user.home));
    });
  });
});
