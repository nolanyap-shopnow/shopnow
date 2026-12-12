# ShopNow (front end)

ShopNow is an online marketplace (customers, sellers, admins, super admin) for the Philippines.

This repository is the **front end**: plain **HTML, CSS (Bootstrap 4) and JavaScript**, hosted on **GitHub Pages**.
It has no PHP and no database. Every page gets and sends its data through the **PHP REST API** (the back end),
which runs separately on Z.com together with the MySQL database.

| Part | Technology | Hosted on |
|---|---|---|
| Front end (this repository) | HTML, CSS, Bootstrap 4, JavaScript (`fetch`) | GitHub Pages: https://store.shopnowtest.online/ |
| Back end | PHP REST API (GET, POST, PUT, DELETE), JSON | Z.com: https://shopnowtest.online/api/ |
| Database | MySQL | Z.com |
| Mobile app | Apache Cordova (Android), Firebase push | opens this front end |

## How the front end talks to the back end

- `assets/js/config.js` holds the API address (`SHOPNOW_API`).
- `assets/js/core.js` sends every request (`SN.api('GET', 'products.php')`), draws the shared menu, and checks the user's role.
- `assets/js/pages/*.js` is one script per page. For example, `pages/seller_products.js` uses **GET, POST, PUT and DELETE** on `api/products.php`.
- Login: `POST api/auth.php` returns an `X-Session-Token` header. The browser keeps it and sends it back with each request.
- The API only accepts browser requests from this site (CORS, set in the back end's `config/app.php`).

## Pages

`index.html` (shop), `product.html`, `store.html` (a seller's store), `cart.html`, `checkout.html`, `payment_return.html`, `login.html`, `register.html`,
`forgot.html`, `reset.html`, `verify.html`, `resend_verification.html`, `profile.html`, `addresses.html`, `address_form.html`,
`notifications.html`, `customer/orders.html`, `seller/products.html`, `seller/orders.html`, `seller/apply.html`,
`admin/approvals.html`, `admin/users.html`, `superadmin/index.html`, `superadmin/users.html`, `superadmin/transactions.html`,
`superadmin/logs.html`.

The full API list is at https://shopnowtest.online/api/
