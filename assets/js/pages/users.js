/* admin/users.html (Admin: sellers + customers) and superadmin/users.html (Super Admin: everyone)
     GET    api/users.php?q=&role=&status=&page=      list
     GET    api/users.php?id=                         one user (+ details for Super Admin)
     POST   api/users.php                             add
     PUT    api/users.php?id=                         edit, or {action: approve|suspend|reactivate|send_link}
                                              or {action: 'reset_password', password} (Admin and Super Admin)
     DELETE api/users.php?id=                         delete */
(function () {
  var SUPER = /^superadmin\//.test(SN.here);
  SN.boot({ roles: [SUPER ? 'super_admin' : 'admin'], title: SUPER ? 'All Users' : 'Sellers & Customers' }).then(function (s) {
    var q = SN.qs('q') || '', fr = SN.qs('role') || '', fs = SN.qs('status') || '', page = parseInt(SN.qs('page'), 10) || 1;
    var editId = parseInt(SN.qs('edit'), 10) || 0, isNew = !!SN.qs('new');
    var list = document.getElementById('user-list'), panel = document.getElementById('user-form'), msg = document.getElementById('users-msg');
    var STATS = { approved: 'Approved', pending: 'Pending', rejected: 'Rejected', suspended: 'Suspended' }, ROLES = {};
    var myId = s.user.id;
    document.getElementById('f-q').value = q; document.getElementById('f-role').value = fr;
    var fstat = document.getElementById('f-status'); if (fstat) fstat.value = fs;

    function statusTag(st) { return '<span class="tag ' + ({ approved: 'ok', pending: 'warn', rejected: 'bad', suspended: 'bad' }[st] || '') + '">' + SN.esc(STATS[st] || st) + '</span>'; }
    function load() {
      var p = new URLSearchParams({ page: page }); if (q) p.set('q', q); if (fr) p.set('role', fr); if (fs) p.set('status', fs);
      SN.api('GET', 'users.php?' + p).then(function (r) {
        if (!r.ok) { SN.alert(msg, r.data.message); return; }
        var d = r.data; ROLES = d.roles;
        var all = Object.keys(d.counts).reduce(function (a, k) { return a + d.counts[k]; }, 0);
        document.getElementById('role-tabs').innerHTML = '<a class="' + (fr === '' ? 'active' : '') + '" href="' + SN.esc(SN.withQs({ role: '', page: '', edit: '', 'new': '' })) + '">All <small>' + all + '</small></a>' +
          Object.keys(d.roles).map(function (k) { return '<a class="' + (fr === k ? 'active' : '') + '" href="' + SN.esc(SN.withQs({ role: k, page: '', edit: '', 'new': '' })) + '">' + SN.esc(d.roles[k]) + 's <small>' + d.counts[k] + '</small></a>'; }).join('');
        document.getElementById('total').textContent = d.total + ' user' + (d.total === 1 ? '' : 's');
        list.innerHTML = '<table class="table bg-white"><tr><th>User</th><th>Role</th><th>Status</th><th>Joined</th><th>Actions</th></tr>' + d.data.map(function (u) {
          var me = u.id === myId, act = '';
          if (!me) {
            if (u.approval_status === 'pending') act = '<button class="btn btn-sm btn-success" data-qa="approve" data-id="' + u.id + '">Approve</button>';
            else if (u.approval_status === 'approved') act = '<button class="btn btn-sm btn-outline-danger" data-qa="suspend" data-id="' + u.id + '" data-confirm="Suspend this account? They will be logged out.">Suspend</button>';
            else act = '<button class="btn btn-sm btn-outline-secondary" data-qa="reactivate" data-id="' + u.id + '">Reactivate</button>';
            act += ' <a class="btn btn-sm btn-outline-warning" href="' + SN.esc(SN.withQs({ edit: u.id, 'new': '', reset: 1 })) + '">Reset password</a>';
            if (!SUPER) act += ' <button class="btn btn-sm btn-danger" data-del="' + u.id + '" data-name="' + SN.esc(u.name) + '">Delete</button>';
          }
          return '<tr><td><a class="user-cell" href="' + SN.esc(SN.withQs({ edit: u.id, 'new': '' })) + '">' + (u.picture ? '<img class="avatar sm" src="' + SN.esc(u.picture) + '" alt="">' : '<span class="avatar sm">' + SN.esc(SN.firstLetter(u.name)) + '</span>') +
            '<span><b>' + SN.esc(u.name) + (me ? ' (you)' : '') + '</b><small>' + SN.esc(u.email) + (u.shop_name ? ' · ' + SN.esc(u.shop_name) : '') + '</small></span></a></td>' +
            '<td><span class="tag role-' + SN.esc(u.role) + '">' + SN.esc(u.role_label) + '</span>' + (u.seller_status === 'pending' ? ' <span class="tag warn">Wants to sell</span>' : '') + '</td>' +
            '<td>' + statusTag(u.approval_status) + (u.verified ? '' : ' <span class="tag">Email not verified</span>') + '</td><td class="text-nowrap">' + SN.fmtDate(u.created_at) + '</td>' +
            '<td class="text-nowrap"><a class="btn btn-sm btn-outline-primary" href="' + SN.esc(SN.withQs({ edit: u.id, 'new': '' })) + '">Edit</a> ' + act + '</td></tr>';
        }).join('') + '</table>' + (d.data.length ? '' : '<div class="empty-state"><h5>No users found</h5><p>Try another search or filter.</p></div>') + SN.pagination(d.page, d.pages);
        if ((editId || isNew) && !panel.dataset.ready) openForm();
      });
    }

    /* random password without look-alike characters (no 0/O, 1/l/I) */
    function genPass() {
      var c = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789', a = new Uint32Array(10), out = '';
      (window.crypto || window.msCrypto).getRandomValues(a);
      for (var i = 0; i < a.length; i++) out += c[a[i] % c.length];
      return out;
    }
    function opts(map, sel) { return Object.keys(map).map(function (k) { return '<option value="' + k + '"' + (k === sel ? ' selected' : '') + '>' + SN.esc(map[k]) + '</option>'; }).join(''); }
    function formHTML(u, detail) {
      var self = u.id === myId, h = '<div class="card mb-4 user-edit"><div class="card-body"><div class="section-heading"><h5 class="mb-0">' + (u.id ? 'Edit ' + SN.esc(u.name) : 'Add user') + '</h5><a href="' + SN.esc(SN.withQs({ edit: '', 'new': '' })) + '" class="small">Close</a></div>';
      h += '<div id="form-msg"></div><form id="uform" class="form-row">';
      h += '<div class="col-md-4 mb-2"><label>Name</label><input required class="form-control" name="name" value="' + SN.esc(u.name) + '"></div>';
      h += '<div class="col-md-4 mb-2"><label>Email</label><input required type="email" class="form-control" name="email" value="' + SN.esc(u.email) + '"></div>';
      if (SUPER) h += '<div class="col-md-4 mb-2"><label>Contact number</label><input class="form-control" name="contact_number" inputmode="tel" placeholder="09XX XXX XXXX" value="' + SN.esc(u.contact_number || '') + '"></div>';
      h += '<div class="col-md-3 mb-2"><label>Role</label><select name="role" class="form-control"' + (self ? ' disabled' : '') + '>' + opts(ROLES, u.role) + '</select></div>';
      if (SUPER) {
        h += '<div class="col-md-3 mb-2"><label>Status</label><select name="approval_status" class="form-control"' + (self ? ' disabled' : '') + '>' + opts(STATS, u.approval_status) + '</select></div>';
        h += '<div class="col-md-3 mb-2"><label>Shop name <small class="text-muted">(sellers)</small></label><input class="form-control" name="shop_name" value="' + SN.esc(u.shop_name || '') + '"></div>';
        h += '<div class="col-md-3 mb-2"><label>' + (u.id ? 'New password' : 'Password') + ' <small class="text-muted">(optional)</small></label><input class="form-control" type="password" name="password" minlength="8" autocomplete="new-password" placeholder="' + (u.id ? 'Leave blank to keep' : 'Blank = email a setup link') + '"></div>';
        h += '<div class="col-12 mb-3"><label class="check"><input type="checkbox" name="is_verified" value="1"' + (u.verified ? ' checked' : '') + (self ? ' disabled' : '') + '> Email verified</label></div>';
      }
      h += '<div class="col-12"><button type="submit" class="btn btn-success">' + (u.id ? 'Save changes' : (SUPER ? 'Create user' : 'Add user')) + '</button></div></form>';
      if (!SUPER && !u.id) h += '<p class="small text-muted mt-2 mb-0">The new user gets an email link to set their own password.</p>';
      if (u.id && !self) {
        h += '<div class="pw-reset" id="pw-reset"><h6>Reset password</h6><p class="small text-muted mb-2">Type a new password for ' + SN.esc(u.name) + ' (or press Generate). It is emailed to <b>' + SN.esc(u.email) + '</b>, and they must choose their own password when they log in.</p>' +
          '<div id="rp-msg"></div><div class="rp-row"><input id="rp-pass" class="form-control" type="text" minlength="8" maxlength="72" autocomplete="off" spellcheck="false" placeholder="New password (at least 8 characters)">' +
          '<button type="button" class="btn btn-outline-secondary" data-gen>Generate</button><button type="button" class="btn btn-warning" data-rp="' + u.id + '">Reset password</button></div>' +
          '<p class="small mb-0 mt-2">Or <button type="button" class="btn btn-link btn-sm p-0 align-baseline" data-link="' + u.id + '">email them a reset link</button> so they choose their own password.</p></div>';
      }
      if (u.id) h += '<div class="user-edit-actions">' + (self ? '<span class="small text-muted">To change your own password, use your <a href="' + SN.esc(SN.url('profile')) + '">Profile</a> page.</span>' : '<button class="btn btn-outline-danger" data-del="' + u.id + '" data-name="' + SN.esc(u.name) + '">Delete user</button>') + '</div>';
      if (detail) {
        h += '<div class="user-detail"><div class="mini-stats"><div><b>' + detail.bought + '</b><span>Orders placed</span></div><div><b>' + SN.money(detail.spent) + '</b><span>Spent</span></div><div><b>' + detail.products + '</b><span>Products</span></div><div><b>' + detail.sold + '</b><span>Orders received</span></div></div><div class="row">';
        h += '<div class="col-lg-6 mb-3"><h6>Addresses</h6>' + (detail.addresses.map(function (a) { return '<p class="small mb-2"><b>' + SN.esc(a.full_name) + '</b> ' + SN.esc(a.phone) + (a.is_default ? ' <span class="tag orange">Default</span>' : '') + '<br>' + SN.esc(a.text) + '</p>'; }).join('') || '<p class="small text-muted">No saved addresses.</p>') + '</div>';
        h += '<div class="col-lg-6 mb-3"><h6>Recent activity</h6>' + (detail.logs.map(function (l) { return '<p class="small mb-1"><code>' + SN.esc(l.action) + '</code> ' + SN.esc(l.created_at) + ' <span class="text-muted">' + SN.esc(l.ip_address || '') + '</span></p>'; }).join('') || '<p class="small text-muted">No activity yet.</p>') + '</div></div></div>';
      }
      return h + '</div></div>';
    }
    function openForm() {
      panel.dataset.ready = '1';
      if (!editId) { panel.innerHTML = formHTML({ id: 0, name: '', email: '', role: fr && ROLES[fr] ? fr : 'customer', approval_status: 'approved', verified: true }); bindForm(0); return; }
      SN.api('GET', 'users.php?id=' + editId).then(function (r) {
        if (!r.ok) { SN.alert(msg, r.data.message); return; }
        panel.innerHTML = formHTML(r.data.data, r.data.detail); bindForm(editId, r.data.data, r.data.product_count || 0);
        var rp = document.getElementById('pw-reset');
        if (rp && SN.qs('reset')) { rp.scrollIntoView({ block: 'center' }); rp.classList.add('flash'); document.getElementById('rp-pass').focus(); }
      });
    }
    function bindForm(id, u, nProducts) {
      var f = document.getElementById('uform');
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var body = SN.formData(f), btn = f.querySelector('button[type=submit]');
        if (u && u.role === 'seller' && nProducts && f.elements.role && !f.elements.role.disabled && f.elements.role.value !== 'seller' &&
            !confirm(u.name + ' has ' + nProducts + ' product' + (nProducts > 1 ? 's' : '') + '.\n\nIf this account is no longer a Seller, ' + (nProducts > 1 ? 'they' : 'it') +
              ' will be hidden from the shop (not deleted). ' + (nProducts > 1 ? 'They come' : 'It comes') + ' back if you make the account a Seller again.\n\nChange the role anyway?')) return;
        if (f.elements.is_verified) body.is_verified = f.elements.is_verified.checked || f.elements.is_verified.disabled;
        if (f.elements.role.disabled) delete body.role;
        SN.busy(btn, true);
        SN.api(id ? 'PUT' : 'POST', 'users.php' + (id ? '?id=' + id : ''), body).then(function (r) {
          SN.busy(btn, false);
          if (!r.ok) { SN.alert('#form-msg', r.data.message); return; }
          SN.alert(msg, r.data.message, 'info');
          if (!id) { editId = r.data.data.id; history.replaceState(null, '', SN.withQs({ 'new': '', edit: editId })); }
          panel.dataset.ready = ''; openForm(); load();
        });
      });
    }
    function del(b) {
      if (!confirm('Delete ' + b.dataset.name + ' permanently?')) return;
      SN.api('DELETE', 'users.php?id=' + b.dataset.del).then(function (r) {
        SN.alert(msg, r.data.message, r.ok ? 'info' : 'danger');
        if (r.ok && editId === +b.dataset.del) { SN.flashNext(r.data.message); location.href = SN.withQs({ edit: '' }); return; }
        load();
      });
    }
    document.getElementById('page').addEventListener('click', function (e) {
      var qk = e.target.closest('[data-qa]'), d = e.target.closest('[data-del]'), lk = e.target.closest('[data-link]');
      if (qk) {
        if (qk.dataset.confirm && !confirm(qk.dataset.confirm)) return;
        SN.api('PUT', 'users.php?id=' + qk.dataset.id, { action: qk.dataset.qa }).then(function (r) { SN.alert(msg, r.data.message, r.ok ? 'info' : 'danger'); load(); });
      }
      if (d) del(d);
      if (lk) {
        SN.busy(lk, true);
        SN.api('PUT', 'users.php?id=' + lk.dataset.link, { action: 'send_link' }).then(function (r) { SN.busy(lk, false); SN.alert(document.getElementById('rp-msg') || '#form-msg', r.data.message, r.ok ? 'info' : 'danger'); });
      }
      if (e.target.closest('[data-gen]')) document.getElementById('rp-pass').value = genPass();
      var rb = e.target.closest('[data-rp]');
      if (rb) {
        var inp = document.getElementById('rp-pass'), pw = inp.value.trim(), box = document.getElementById('rp-msg');
        if (pw.length < 8) { SN.alert(box, 'The new password must be at least 8 characters.'); inp.focus(); return; }
        if (!confirm('Reset this password?\n\nThe new password will be emailed to the account\'s registered email, and they must choose their own password when they log in.')) return;
        SN.busy(rb, true);
        SN.api('PUT', 'users.php?id=' + rb.dataset.rp, { action: 'reset_password', password: pw }).then(function (r) {
          SN.busy(rb, false);
          if (!r.ok) { SN.alert(box, r.data.message); return; }
          SN.alert(box, r.data.message + (r.data.emailed ? '' : ' New password: ' + pw), r.data.emailed ? 'success' : 'warning');
          inp.value = '';
        });
      }
    });
    load();
  });
})();
