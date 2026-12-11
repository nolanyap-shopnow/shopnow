/* product.html?id=...: GET api/products.php?id=  (+ more from the same shop) */
SN.boot({ title: 'Product' }).then(function (s) {
  var id = parseInt(SN.qs('id'), 10) || 0, box = document.getElementById('product');
  SN.api('GET', 'products.php?id=' + id).then(function (r) {
    if (!r.ok) {
      box.innerHTML = '<div class="empty-state"><h5>Product not found</h5><p>It may have been removed by the seller.</p><a class="btn btn-primary" href="index.html#items">Back to shop</a></div>';
      return;
    }
    var p = r.data.data;
    document.title = p.name + ' · ShopNow';
    box.innerHTML = SN.productDetail(p, s, false);
    SN.after(box);
    SN.api('GET', 'products.php?seller=' + p.seller.id + '&exclude=' + p.id + '&limit=4').then(function (rr) {
      if (!rr.ok || !rr.data.data.length) return;
      var more = document.getElementById('more');
      more.innerHTML = '<div class="section-heading" data-reveal><h3>More from ' + SN.esc(p.seller.shop_name) + '</h3></div><div class="p-grid spotlight">' +
        rr.data.data.map(SN.relatedCard).join('') + '</div>';
      SN.after(more);
    });
  });
});
