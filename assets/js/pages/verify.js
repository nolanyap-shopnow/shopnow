/* verify.html?token=... (link in the verification email): PUT api/verification.php */
SN.boot({ title: 'Verify email' }).then(function () {
  SN.api('PUT', 'verification.php', { token: SN.qs('token') || '' }).then(function (r) {
    location.replace(SN.url(r.data.next || 'login.html'));   // the result message is shown on the next page
  });
});
