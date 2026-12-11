/* payment_return.html?ref=...&r=success|cancel  (PayMongo sends the buyer here): POST api/payment.php */
SN.boot({ title: 'Payment' }).then(function () {
  var box = document.getElementById('pay-result');
  SN.api('POST', 'payment.php', { ref: SN.qs('ref') || '', result: SN.qs('r') || '' }).then(function (r) {
    if (r.data.next) { location.replace(SN.url(r.data.next)); return; }
    box.innerHTML = '<h3>' + (r.data.paid ? 'Payment received ✓' : 'Payment update') + '</h3><p>' + SN.esc(r.data.message || 'Something went wrong.') + '</p>' +
      '<p class="text-muted small mb-0">If you ordered in the ShopNow app, you can close this page and go back to the app.</p>';
  });
});
