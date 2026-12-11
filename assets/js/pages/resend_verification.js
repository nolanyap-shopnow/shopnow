/* resend_verification.html: POST api/verification.php */
SN.boot({ title: 'Resend verification email' }).then(function () {
  var form = document.getElementById('resend-form'), box = document.getElementById('resend-msg');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var btn = form.querySelector('button[type=submit]'); SN.busy(btn, true);
    SN.api('POST', 'verification.php', SN.formData(form)).then(function (r) {
      SN.busy(btn, false); SN.alert(box, r.data.message, r.ok ? 'info' : 'danger');
    });
  });
});
