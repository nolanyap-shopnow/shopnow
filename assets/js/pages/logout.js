/* logout.html: DELETE api/auth.php, then back to the shop */
SN.api('DELETE', 'auth.php').then(function () { location.replace(SN.url('index.html')); });
