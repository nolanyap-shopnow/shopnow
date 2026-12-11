/* admin/users.html (Admin: sellers + customers) and superadmin/users.html (Super Admin: everyone)
     GET    api/users.php?q=&role=&status=&page=      list
     GET    api/users.php?id=                         one user (+ details for Super Admin)
     POST   api/users.php                             add
     PUT    api/users.php?id=                         edit, or {action: approve|suspend|reactivate|send_link}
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
      if (u.id) h += '<div class="user-edit-actions">' + (SUPER ? '<button class="btn btn-outline-secondary" data-link="' + u.id + '">Email password link</button> ' : '') + (self ? '' : '<button class="btn btn-outline-danger" data-del="' + u.id + '" data-name="' + SN.esc(u.name) + '">Delete user</button>') + '</div>';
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
        panel.innerHTML = formHTML(r.data.data, r.data.detail); bindForm(editId);
      });
    }
    function bindForm(id) {
      var f = document.getElementById('uform');
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var body = SN.formData(f), btn = f.querySelector('button[type=submit]');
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
      if (lk) SN.api('PUT', 'users.php?id=' + lk.dataset.link, { action: 'send_link' }).then(function (r) { SN.alert('#form-msg', r.data.message, r.ok ? 'info' : 'danger'); });
    });
    load();
  });
})();
