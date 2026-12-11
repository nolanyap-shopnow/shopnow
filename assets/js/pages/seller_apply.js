/* seller/apply.html ("Start selling"): GET + POST api/seller_apply.php */
SN.boot({ login: true, title: 'Start Selling' }).then(function (s) {
  var box = document.getElementById('apply');
  if (s.user.role === 'seller') { location.replace('products.html'); return; }
  if (s.user.role !== 'customer') { box.innerHTML = '<p>Only customer accounts can apply to sell.</p>'; return; }
  function load() {
    SN.api('GET', 'seller_apply.php').then(function (r) {
      if (!r.ok) { SN.alert(box, r.data.message); return; }
      var d = r.data.data, h = '<h3>Start selling on ShopNow</h3><div id="apply-msg"></div>';
      if (d.status === 'pending') {
        h += '<div class="apply-state"><span class="tag warn">Under review</span><p>Your application for <b>' + SN.esc(d.shop_name) + '</b> was sent on ' + SN.fmtDate(d.applied_at) + '. An admin will review it soon. You can keep shopping in the meantime.</p></div>';
      } else {
        if (d.status === 'rejected') h += '<div class="alert alert-danger">Your last application was not approved' + (d.note ? ': ' + SN.esc(d.note) : '.') + ' You can update the details and apply again.</div>';
        h += '<p class="text-muted">Your account stays the same: you can still buy as a customer. After an admin approves your shop you will also get <b>My products</b> and <b>Seller orders</b>.</p>' +
          '<form id="apply-form"><div class="form-group"><label>Shop name</label><input class="form-control" name="shop_name" required minlength="3" maxlength="60" value="' + SN.esc(d.shop_name || '') + '" placeholder="e.g. Maria Home Studio"></div>' +
          '<div class="form-group"><label>Contact number</label><input class="form-control" name="contact_number" required inputmode="tel" value="' + SN.esc(d.contact_number || '') + '" placeholder="09XX XXX XXXX"></div>' +
          '<div class="form-group"><label>Pickup / business address</label>' + (d.has_address ? '<p class="small mb-0">We\'ll use your default address from <a href="' + SN.url('addresses.html') + '">My Addresses</a>.</p>'
            : '<p class="small mb-0"><a class="btn btn-sm btn-outline-primary" href="' + SN.url('address_form.html') + '">' + SN.icon('plus', 14) + ' Add an address first</a></p>') + '</div>' +
          '<label class="check mb-3"><input type="checkbox" name="agree" value="1" required> I will only sell items I own, describe them honestly and ship orders on time.</label>' +
          '<button class="btn btn-primary" type="submit">Submit application</button></form>';
      }
      box.innerHTML = h;
      var f = document.getElementById('apply-form'); if (!f) return;
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var btn = f.querySelector('button'); SN.busy(btn, true);
        SN.api('POST', 'seller_apply.php', SN.formData(f)).then(function (x) {
          SN.busy(btn, false);
          if (!x.ok) { SN.alert('#apply-msg', x.data.message); return; }
          SN.alert('#flash', x.data.message, 'info'); load();
        });
      });
    });
  }
  load();
});
