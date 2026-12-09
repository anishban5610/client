# E-Commerce Client

React (Vite) single-page app for the marketplace. **Buyers** search, filter, add to cart and check out (cash on delivery, delivery or pickup); **sellers** manage products and fulfil orders.
It talks to the Flask API in the sibling `server/` repository (see its `APIS.md`).

## Quick start
Requires Node 18+.

```powershell
npm install
copy .env.example .env     # optional; defaults work with the dev proxy
npm run dev                # http://localhost:5173
```
Start the server first (default `http://localhost:5000`). In development Vite proxies `/api` to it, so no CORS setup is needed.

| Script | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Production build in `dist/` |
| `npm run preview` | Serve the production build locally |

### Configuration (`.env`)
| Variable | Purpose |
|---|---|
| `VITE_API_URL` | API origin for production builds (e.g. `https://api.example.com`). Leave empty in dev. If set, add this site's origin to the server's `CORS_ORIGINS`. |
| `VITE_PROXY_TARGET` | Dev-proxy target (default `http://localhost:5000`) |

## Features
* Sign up as **buyer** or **seller**; role-protected pages and navigation
* Shop page: text search, **sort** (newest/oldest, price, name, rating, popularity), **filters** (delivery / pickup, category, city, price range, rating, in-stock), pagination. All state lives in the URL, so searches are shareable.
* Product detail with gallery, stock, pickup address, delivery fee and reviews
* Cart grouped by seller; checkout lets you choose **delivery or pickup per seller**; payment is **cash on delivery** only
* Order history, cancel, verified-purchase reviews
* Seller dashboard (cash collected/pending, low stock), product CRUD, order management (confirm → out for delivery / ready for pickup → delivered)

## Directory structure
```
client/
├── index.html
├── vite.config.js            # React plugin + /api dev proxy
├── package.json
├── .env.example
└── src/
    ├── main.jsx              # bootstraps Router + providers
    ├── App.jsx               # route table, <Protected> role guard
    ├── api.js                # fetch wrapper + one function per endpoint
    ├── context/
    │   ├── AuthContext.jsx   # user, login/register/logout, token persistence
    │   └── CartContext.jsx   # server-side cart state for buyers
    ├── components/
    │   ├── Navbar.jsx        # role-aware navigation
    │   ├── ProductCard.jsx   # grid card with add-to-cart
    │   └── common.jsx        # money(), Img, Stars, StatusBadge, Fulfillment, Alert
    ├── pages/
    │   ├── Browse.jsx        # search / filter / sort
    │   ├── ProductDetail.jsx
    │   ├── Login.jsx  Register.jsx  Profile.jsx
    │   ├── Cart.jsx  Checkout.jsx  Orders.jsx      # buyer
    │   └── seller/
    │       ├── Dashboard.jsx  Products.jsx  ProductForm.jsx  Orders.jsx
    └── styles/main.css
```

## Routes
| Path | Access | Page |
|---|---|---|
| `/` | public | Browse (`?q=&category=&city=&fulfillment=&min_price=&max_price=&min_rating=&in_stock=&sort=&page=`) |
| `/product/:id` | public | Product detail |
| `/login`, `/register` | public | Auth |
| `/profile` | any user | Profile & password |
| `/cart`, `/checkout`, `/orders` | buyer | Shopping |
| `/seller`, `/seller/products`, `/seller/products/new`, `/seller/products/:id/edit`, `/seller/orders` | seller | Seller console |

## Code reference (javadoc-style)

### `src/api.js`
* **`request(path, {method, body, params}) → Promise<object>`** – calls the API with the stored JWT, sends/parses JSON, drops empty query params. `@throws ApiError` (`.message` is the server's error text, `.status` the HTTP code; `0` if unreachable). A `401` while logged in dispatches an `auth:expired` event, which logs the user out.
* **`getToken()` / `setToken(t)`** – read/write the JWT in `localStorage`.
* **`api`** – one method per endpoint, e.g. `api.products(params)`, `api.checkout(body)`, `api.setOrderStatus(id, status)`. Mirrors [server APIS.md](../server/APIS.md).

### `context/AuthContext.jsx`
* **`<AuthProvider>`** – restores the session from the token on load.
* **`useAuth() → { user, loading, login(email, pw), register(data), logout(), setUser }`** – `user` is `null` when logged out; `user.role` is `'buyer' | 'seller'`.

### `context/CartContext.jsx`
* **`<CartProvider>`** – loads the cart for buyers; empty for everyone else.
* **`useCart() → { cart, add(id, qty), setQty(id, qty), remove(id), refresh() }`** – `cart` has `{groups, item_count, subtotal, has_unavailable}`; each group is one seller (= one order).

### `components/common.jsx`
`money(n)`, `when(iso)`, `<Img src alt>` (placeholder on missing/broken image), `<Stars value count>`, `<StatusBadge status>`, `<Fulfillment delivery pickup>`, `<Alert kind>`, `statusLabel(s)`.

### `components/ProductCard.jsx`
`<ProductCard product>` – `@param product` a product from `GET /api/products`. Redirects anonymous users to login when adding to cart; hides the button for sellers.

### `App.jsx → <Protected role?>`
Route guard: shows a loader while the session restores, redirects to `/login` (remembering the target) when logged out, and to `/` when the role does not match.

### `pages/Browse.jsx`
Reads and writes filters through `useSearchParams`; every change resets `page` to 1. Facet lists (categories, cities) come from `GET /api/products/categories`.

### `pages/Checkout.jsx`
Builds `{payment_method: 'cod', fulfillment: {sellerId: 'delivery'|'pickup'}, delivery_address?, phone, notes}` for `POST /api/orders/checkout`. The address form appears only when at least one seller is set to delivery; options a seller can't support are disabled.

### `pages/seller/*`
* `Dashboard` – `GET /api/seller/stats`
* `Products` / `ProductForm` – inventory CRUD (`/api/seller/products`), hide/show, soft-remove
* `Orders` – buttons come from the order's `next_statuses`, so the UI never offers an invalid transition

## Deploying
`npm run build` outputs static files in `dist/` – host on any static host/CDN. Set `VITE_API_URL` at build time to the API origin and add the site's origin to the server's `CORS_ORIGINS`. For client-side routing, configure the host to serve `index.html` for unknown paths.
