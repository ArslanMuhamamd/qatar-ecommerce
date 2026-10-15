# QatarStore — Project Handbook & Development Diary

**Snapshot date:** 15 October 2026  
**Project:** QatarStore — a bilingual English/Arabic ecommerce website for Qatar  
**Audience:** The store owner learning the code, and a future developer or ChatGPT conversation  
**Status:** Working production store plus several **locally committed, not-yet-deployed** improvements

> **Keep this file with the project.** This is a map of the functionality discussed, shared, implemented, and tested during our work together—not an automated audit of every file currently on your computer. Where a filename or behavior hasn't been inspected directly, this guide says so. Update the log after each future commit.

---

## 1. The one-minute summary

QatarStore is a **MERN** ecommerce store: **MongoDB** saves products and orders; **Express + Node.js** provide the backend API; **React + Vite** provide the customer and admin interfaces. The current frontend is hosted on **Cloudflare Pages**, the backend on **Render**, and the production database on **MongoDB Atlas**. Product images use **Cloudinary**, while **Resend** handles order notification emails.

- **Live storefront:** https://qatar-ecommerce.pages.dev
- **Live backend:** https://qatarstore-api.onrender.com
- **Git repository:** https://github.com/ArslanMuhamamd/qatar-ecommerce.git
- **Branch:** `master`
- **Local Windows folder:** `C:\Users\Dell\Projects\qatar-ecommerce`
- **Frontend during local development:** http://localhost:5173
- **Backend during safe local development:** http://localhost:5000
- **Cloudflare Pages Functions test server:** http://127.0.0.1:8788

**Payment status:** **Cash on Delivery (COD) only.** SADAD online payments have been discussed but **not integrated**.

**Brand status:** **QatarStore** is the current working brand. **Al Wali Store** is a possible future customer-facing name, with a possible new legal company name such as *Al Wali Trading and Services*. **Neither is confirmed for this project**; wait for Qatar government approval before buying a matching domain or renaming the website.

**Release caution:** Your local `master` contains improvements **not pushed/deployed**. In particular, the bilingual customer confirmation email feature has been tested with the Resend account's permitted address but needs a **verified sending domain** before it can email arbitrary customers. **Do not run `git push` without explicitly reviewing what the entire branch would deploy.**

---

## 2. The big picture: how the website works

```text
CUSTOMER (browser)
  |
  | React / Vite website — frontend
  | Cloudflare Pages (live) / localhost:5173 (local)
  |
  +--> Views products, searches, chooses variants, uses wishlist
  +--> Adds items to cart, enters coupon and delivery details
  |
  | HTTP requests to /api/... 
  v
NODE.JS + EXPRESS — backend
  | Render (live) / localhost:5000 (local)
  |
  +--> Product, review, coupon, admin and order APIs
  +--> Validates prices, stock, coupon use and COD checkout
  +--> Uses MongoDB transactions for order creation
  +--> Sends order notifications through Resend
  |
  +--> MongoDB Atlas (live database)
  +--> In-memory local MongoDB replica set (safe testing)
  +--> Cloudinary (product image storage)

SEARCH / SOCIAL CRAWLER
  |
  +--> Cloudflare Pages Function for /products/:slug
  |     -> fetch product from backend
  |     -> insert title, Open Graph image, description, canonical URL
  +--> /sitemap.xml Function -> list active products from backend
  +--> /robots.txt and response X-Robots-Tag rules
```

### Why two separate applications?

The **frontend** displays the store and handles customer interactions. The **backend** is the trusted authority for product stock, prices, orders, discount validation, and privileged actions. A customer must never be able to set a cheaper product price just by changing something in the browser.

---

## 3. Folder map: what lives where?

```text
qatar-ecommerce/
├── client/                           React + Vite frontend
│   ├── index.html                    Initial HTML, default SEO tags, favicon
│   ├── vite.config.js                Vite setup and React plugin
│   ├── public/
│   │   ├── favicon.svg               Website favicon
│   │   ├── icons.svg                 Icon asset
│   │   ├── robots.txt                Crawler instructions
│   │   └── _headers                  Cloudflare noindex HTTP headers
│   ├── functions/                     Cloudflare Pages Functions (not React)
│   │   ├── products/
│   │   │   └── [slug].js             Server-visible product metadata / previews
│   │   └── sitemap.xml.js            Dynamic XML sitemap
│   ├── src/
│   │   ├── App.jsx                   Frontend route map, homepage, footer
│   │   ├── components/               Shared interface components
│   │   ├── pages/                    Customer and admin screens
│   │   ├── context/                  Shared cart and wishlist state
│   │   └── utils/                    Reusable frontend helpers
│   └── .env.local                    Local frontend configuration (keep private)
│
├── server/                           Node.js + Express backend
│   ├── server.js                      Server startup and API wiring
│   ├── config/
│   │   ├── db.js                     MongoDB connection and safe local mode
│   │   └── deliveryFees.js           Delivery-area fee rules
│   ├── models/                        MongoDB document schemas
│   │   ├── Product.js
│   │   ├── Order.js
│   │   └── Coupon.js
│   ├── routes/                        Backend API endpoint handlers
│   │   ├── productRoutes.js
│   │   ├── productImageUploadRoutes.js
│   │   └── orderRoutes.js
│   ├── middleware/
│   │   └── adminAuth.js              Admin authorization
│   ├── utils/
│   │   ├── orderNumber.js
│   │   ├── couponPricing.js
│   │   ├── couponUsage.js
│   │   └── sendCustomerOrderEmail.js
│   └── .env                          Private backend configuration
│
└── .gitignore                        Files and folders Git should not track
```

**Note:** This diagram highlights files directly used or discussed. There are **additional pages, routes, models, components, localization files, and utilities** in the repository. Use the tables below and `git ls-files` to browse the definitive list. The file names listed above are grounded in the project's shared code and work log.

### The difference between `components`, `pages`, `context`, `routes` and `models`

| Folder | Think of it as | Example |
|---|---|---|
| `client/src/components/` | Reusable pieces of the interface | Header, category cards, Follow Us |
| `client/src/pages/` | Complete pages/screens | Checkout, Product Details, Admin Orders |
| `client/src/context/` | Data/state shared by multiple pages | Cart items, wishlist |
| `server/routes/` | API actions the server can perform | `POST /api/orders` |
| `server/models/` | Rules for storing documents in MongoDB | Product, Order, Coupon |
| `server/utils/` | Backend helper functions | Coupon calculations, order-number generation |
| `client/functions/` | Cloudflare edge code executed on HTTP requests | Share previews, sitemap |

---

## 4. Frontend file guide — what should I edit?

### Main customer-facing pages

| File | Responsibility | Edit it when… |
|---|---|---|
| `client/src/App.jsx` | Route definitions (`/`, `/products`, `/checkout`, etc.); homepage composition; `SiteFooter`; public and admin route wiring | You want to add/remove a page, change homepage section placement, or edit footer links |
| `client/src/pages/ProductDetails.jsx` | Fetch product by slug; choose images; select size/color; quantity; add to cart/wishlist; display reviews; dynamic browser title/description; Product JSON-LD | You want to change an individual product page, gallery, variants, ratings, or product SEO |
| `client/src/pages/CategoryPage.jsx` | Category-specific product listings | You want to change a category page |
| `client/src/pages/AllProductsPage.jsx` | All-products browsing | You want to change the overall product listing |
| `client/src/pages/SearchResultsPage.jsx` | Product search results, including English/Arabic category terms | You want to improve searching or filter results |
| `client/src/pages/CartPage.jsx` | Cart contents, quantities, totals and stock-aware shopping behavior | You want to change the cart interface |
| `client/src/pages/CheckoutPage.jsx` | Customer details, Qatar delivery area/address, coupon entry, COD checkout, API submission and pending checkout token | You want to change checkout forms or request behavior; coordinate with `orderRoutes.js` |
| `client/src/pages/OrderSuccessPage.jsx` | Order-success screen using a private confirmation token | You want to change what customers see after ordering |
| `client/src/pages/TrackOrderPage.jsx` | Customer-facing order tracking | You want to change order lookup/tracking experience |
| `client/src/pages/WishlistPage.jsx` | Saved products | You want to change wishlist display |

**Important:** `ProductDetails.jsx` is a large file. Make focused edits and preserve the existing multi-image gallery, variants, reviews, cart behavior, and SEO effects.

### Main admin pages

| File | Responsibility |
|---|---|
| `client/src/pages/AdminLoginPage.jsx` | Admin login screen |
| `client/src/pages/AdminDashboardPage.jsx` | Admin overview |
| `client/src/pages/AdminProductsPage.jsx` | Product list and management |
| `client/src/pages/AdminAddProductPage.jsx` | Create products, including images and variants |
| `client/src/pages/AdminEditProductPage.jsx` | Edit products, including images and variants |
| `client/src/pages/AdminOrdersPage.jsx` | List and manage customer orders |
| `client/src/pages/AdminOrderDetailsPage.jsx` | Individual order information and order-status administration |
| `client/src/pages/AdminReviewsPage.jsx` | Review administration/moderation |
| `client/src/pages/AdminCouponsPage.jsx` | Coupon administration |
| `client/src/components/ProtectedAdminRoute.jsx` | Protect admin pages in the React router; backend admin authorization remains essential |

### Shared frontend components and utilities

| File | Responsibility |
|---|---|
| `client/src/components/Header` | Site-wide navigation/header, as imported by `App.jsx`; check exact extension in repo |
| `client/src/components/Hero` | Homepage hero section |
| `client/src/components/Categories` | Homepage category section |
| `client/src/components/FollowUs.jsx` | Homepage Instagram, Facebook, TikTok, Snapchat and WhatsApp cards |
| `client/src/components/ProductImageManager.jsx` | Admin upload, ordering and management of multiple Cloudinary product images |
| `client/src/utils/productImageUtils.js` | Frontend product image helpers |
| `client/src/context/CartContext.jsx` | Shared cart state and operations (`addToCart`, `clearCart`, etc.) |
| `client/src/context/WishlistContext.jsx` | Shared wishlist state and operations |
| Translation setup/resources (locate in `client/src`) | English/Arabic labels through `react-i18next`; exact resource-file paths were not audited for this guide |

**Social media detail:** `FollowUs.jsx` currently appears **on the homepage below featured products**. Instagram, Facebook, TikTok and Snapchat are placeholders marked **Coming soon**; WhatsApp uses the existing click-to-chat contact link. We discussed adding social links in the global footer, but that **has not been implemented** in the work log. When the official profiles are ready, edit the `socialProfiles` array in `FollowUs.jsx`.

---

## 5. Backend file guide — what should I edit?

| File | Responsibility | Change carefully because… |
|---|---|---|
| `server/server.js` | Starts Express, connects middleware and API routes, runs backend | Changes may affect every endpoint |
| `server/config/db.js` | Selects live vs safe local MongoDB setup; local mode creates an **in-memory replica set** | **Never disable the production-access protection during tests** |
| `server/config/deliveryFees.js` | Delivery fees/areas used by backend checkout | Total prices must remain authoritative on the server |
| `server/models/Product.js` | Product schema: name/description, pricing, images, stock, variants, status and related fields | Used across shop, admin, stock and SEO |
| `server/models/Order.js` | Order schema: customer/delivery info, items, totals, coupon snapshot, 6-digit order number, status history, private confirmation hash | Order documents must preserve consistency and privacy |
| `server/models/Coupon.js` | Coupon schema | Discounts and usage must remain valid |
| `server/routes/productRoutes.js` | Product listing, active product by slug, admin product creation and editing | Products feed both storefront and SEO |
| `server/routes/productImageUploadRoutes.js` | Admin-only Cloudinary upload; file type/size/rate checks | Security and cloud storage |
| `server/routes/orderRoutes.js` | COD checkout; validation; stock/variant reservation; coupons; MongoDB transaction; order retry protection; confirmation; order administration | **Most sensitive file in the store** |
| `server/middleware/adminAuth.js` | Backend admin authorization | Never replace with frontend-only checks |
| `server/utils/orderNumber.js` | 6-digit public order number generation and collision detection | Must stay unique |
| `server/utils/couponPricing.js` | Coupon eligibility and discount calculation | Affects final totals |
| `server/utils/couponUsage.js` | Reserves coupon usage within transaction logic | Prevents oversubscribed discounts |
| `server/utils/sendCustomerOrderEmail.js` | Bilingual HTML/text customer order confirmation through Resend | Locally tested; **sending to arbitrary customers awaits verified domain** |
| Admin order notification sender utility | Sends a new-order message to the store operator; referenced as `sendNewOrderEmail` in order routing | Exact standalone filename not confirmed in the latest snapshot |

Other review, authentication and coupon endpoints exist as part of the app, but this handbook does not guess their exact filenames where they weren't directly reviewed. Search `server/routes` to find them before editing.

### Order creation in plain English

1. The customer selects products (and size/color variants), goes to checkout and chooses COD.
2. `CheckoutPage.jsx` sends product IDs, variant IDs, quantities, customer/delivery details and coupon code to the backend. **It does not set the authoritative product price.**
3. `orderRoutes.js` validates the request, loads products, checks price, stock, variants, delivery and coupon terms.
4. A MongoDB **transaction** updates inventory/coupon usage and creates the order as one unit of work. If it fails, changes should roll back together.
5. A private 64-hex-character checkout token identifies the attempt. Its **SHA-256 hash** is stored in the order; a unique database index prevents duplicate committed orders with the same token.
6. A retry can return **`200 Order already created`** with the same order instead of deducting stock again; a new order returns **201**.
7. After a successful commit, notification email tasks run. The success page uses the private confirmation token rather than making order information public.

**Duplicate-order protection test results:** Local normal orders passed; replay of an existing request returned the original order; a simultaneous two-request test returned **201 and 200 for the same order ID**, and stock changed **5 → 4**, not 5 → 3. The unique `confirmationTokenHash_1` index was checked directly in local MongoDB with **Unique: true**. There is also a checkout request limit of **20 attempts / 15 minutes / IP**.

### Why you must update frontend and backend together

Example: the frontend now sends `checkoutToken`, while the modified backend expects it. Publishing one side without checking the other can break checkout. Always test the **combined release**, especially changes to API request/response formats.

---

## 6. SEO, Google visibility and social-sharing files

| File | What it does | Verified? |
|---|---|---|
| `client/index.html` | Default HTML language, title, generic meta description, Open Graph/Twitter tags, favicon | Existing foundation |
| `client/src/pages/ProductDetails.jsx` | Dynamically changes browser title/description by product and language; injects `Product` JSON-LD price, QAR currency and stock | Yes, in Chrome Elements |
| `client/functions/products/[slug].js` | Cloudflare Pages Function: fetches active product data and rewrites **initial HTML** with product title, description, Open Graph image and canonical link | Yes, using local Wrangler and PowerShell |
| `client/functions/sitemap.xml.js` | Generates `/sitemap.xml` from seven public pages + currently active product URLs | Yes: local sitemap had 8 URLs, including test product |
| `client/public/robots.txt` | Allows crawlers to reach pages so their `noindex` HTTP headers can be seen | Build tested |
| `client/public/_headers` | Cloudflare `X-Robots-Tag: noindex` instructions for admin, checkout, cart, order-success, wishlist, tracking and internal search | Verified locally for checkout, admin login and cart; products appropriately had no header |
| `client/src/components/FollowUs.jsx` | Customer social links/cards on homepage | Verified locally |

**Critical distinction for a beginner:** Vite (`localhost:5173`) runs React but **does not execute Cloudflare Pages Functions**. To test social preview HTML or the dynamic sitemap, use **Wrangler** on port 8788. Cloudflare Functions inject Open Graph tags in the HTML response *before* Facebook/WhatsApp read it; React's `useEffect` alone isn't reliable for those crawlers.

**What is NOT yet proven:** Google indexing, Google rich-result eligibility, live WhatsApp preview rendering, or Search Console verification. Local testing does not guarantee search rankings. A sleeping/unavailable Render backend can cause the Function to fall back to generic HTML or the sitemap to return HTTP 503. Later, consider caching/reliability, a stable canonical domain, search submission and testing with actual public URLs.

**Domain caution:** The Function and sitemap currently derive their URL origin from the request. After you buy the approved official domain, define/check the preferred canonical host rather than allowing preview or temporary hosts to act as permanent canonical URLs. The sitemap includes public informational pages and active products; other categories are not currently included.

---

## 7. Services, environments and what they are for

| Service | Purpose | Current position |
|---|---|---|
| Cloudflare Pages | Hosts built React frontend and Pages Functions | Live frontend; new SEO Functions locally committed |
| Render | Runs Node/Express backend | Live backend exists; do not deploy local changes casually |
| MongoDB Atlas | Production persistent database | Live data; **never use for local test writes** |
| `mongodb-memory-server` | Temporary in-memory local replica set supporting MongoDB transactions | Safe local tests; data disappears when backend process restarts |
| Cloudinary | Uploaded product images | Product image features deployed and working |
| Resend | Admin/new-order notifications and planned customer confirmations | Customer emails to arbitrary recipients need verified sending domain |
| GitHub | Source repository; pushes may trigger live deployments | Local `master` is ahead of the remote |
| SADAD | Possible `.qa` registrar and later payment processor | **Not purchased or integrated** |

### Environment configuration — never paste secret values

| Variable | Typical use |
|---|---|
| `VITE_API_URL` | Frontend build uses `import.meta.env.VITE_API_URL`; Cloudflare Functions use runtime `env.VITE_API_URL` |
| `MONGO_URI` | Database connection configuration; in safe local mode, `db.js` can override it with temporary local replica-set address |
| `CLIENT_URL` | Backend-generated links back to the storefront, such as email tracking links |
| `RESEND_API_KEY` | Authentication to Resend API |
| `RESEND_FROM_EMAIL` | Verified sending identity/domain for email |
| Cloudinary-related environment variables | Secure image uploads |

**The names above are examples from our project conversations, not a full `.env` template.** The live deployment may contain additional settings. Treat **all `.env` files, admin passwords, API keys and confirmation tokens as secrets**. The repo should not track them.

---

## 8. Safe local development — the routine

### A. Start backend safely

From the repository root:

```powershell
npm --prefix server start
```

Or enter `server` and run `npm start`. **Do not proceed with database writes unless startup explicitly shows:**

```text
SAFE LOCAL MODE — Production MongoDB access disabled.
LOCAL TEST DATABASE ACTIVE — MongoDB replica set in memory, not Atlas.
MongoDB connected: 127.0.0.1
```

`npm --prefix server run dev` uses `node --watch server.js`, which can restart unexpectedly and wipe the **temporary in-memory data**. For tests where you need products to persist during the session, prefer the non-watch `start` script and keep the backend running.

### B. Start the React frontend

```powershell
npm --prefix client run dev
```

Open http://localhost:5173. Backend usually listens on port 5000. Product data is **not shared with the live store** in safe local mode; an empty `/api/products` response (`[]`) just means your temporary test DB has no products yet.

### C. Start Cloudflare Functions locally (for SEO tests)

First run:

```powershell
npm --prefix client run build
```

Then, from the **client** folder:

```powershell
npx wrangler pages dev .\dist --port 8788 --binding=VITE_API_URL=http://127.0.0.1:5000
```

Use http://127.0.0.1:8788 for initial-HTML product metadata and `/sitemap.xml` testing. The backend must be running and contain a test product. **Do not restart the backend** in the middle of a test or your temporary products can vanish. Wrangler's `.wrangler/` folders are development artifacts and should stay out of Git.

### D. Minimum checks before a commit

From the project root:

```powershell
git status --short
git diff --check
npm --prefix client run build
node --check server/routes/orderRoutes.js
```

Run `node --check` only on whichever backend or Cloudflare `.js` files you edited. For a new Cloudflare Function, also test with Wrangler: a Vite build **doesn't execute Functions**. If editing backend logic, run appropriate safe local API tests. For checkout changes, test stock and order counts, not just HTTP success.

### E. Commit vs push vs deploy — not the same

- **Save a file:** changes your computer.
- **`git add`:** stages selected files.
- **`git commit`:** saves a local Git snapshot; not online yet.
- **`git push`:** uploads commits to GitHub and **may trigger live deployment** on Cloudflare/Render.
- **Deployment:** publishes functionality customers actually use.

**Rule:** Make the change, build, test, review `git status`, commit locally; **push/deploy only after explicit approval and a complete release review.**

---

## 9. Development diary — what we've already built

This section is ordered by the main features discussed. Commit IDs are included where they were shared and verified in chat.

| Commit | Work | State as of this snapshot |
|---|---|---|
| `6e68e4f` | Admin product-image uploads to Cloudinary | **Deployed and working** |
| `b0f852d` | Multi-image products, gallery, upload limit up to 6 images, image management | **Deployed and tested** |
| Customer-email commit (ID not recorded here) | Bilingual customer order confirmation utility, hooked into committed order flow; test email received | **Local commit; not deployed** |
| `9a47df5` | Checkout tokens, order idempotency, MongoDB unique index, rate limiting | **Local commit; locally tested** |
| `784b5a5` | Product browser SEO titles/descriptions, JSON-LD, `robots.txt` | **Local commit; locally tested** |
| `5fdaefe` | Bilingual homepage Follow Us: Instagram/Facebook/TikTok | **Local commit; locally tested** |
| `31b7c2e` | Add Snapchat placeholder and existing WhatsApp contact | **Local commit; locally tested** |
| `f712b00` | Cloudflare Pages Function for product-specific social-sharing metadata | **Local commit; locally tested** |
| `c38b70e` | Dynamic active-product XML sitemap | **Local commit; locally tested** |
| `b46e49a` | HTTP `noindex` rules, updated `robots.txt`, root `.wrangler/` ignored | **Local commit; locally tested** |

**Working tree:** User reported `git status --short` clean before the last SEO safeguard; the final `b46e49a` commit succeeded. Run `git status --short` again before the next task to reconfirm current state.

**Test notes:** A replayed order returned `Order already created` without reducing stock. Simultaneous same-token submissions returned **200 and 201 with an identical order ID**, and stock reduced **once**. Cloudflare Function returned dynamic `og:title`, `og:description`, `og:image`, canonical link in the initial HTML. Sitemap returned `application/xml`, eight URLs with one test product, zero private URLs. Noindex headers returned on `/checkout`, `/admin/login`, `/cart`, and not `/products`.

---

## 10. Where do I go for common future changes?

| You want to change… | Start with… | Also review… |
|---|---|---|
| Homepage text and sections | `client/src/App.jsx`, `client/src/components/Hero` | Translation resources |
| Homepage social icons/accounts | `client/src/components/FollowUs.jsx` | Public profile URLs and mobile layout |
| Product gallery / number of images | `client/src/pages/ProductDetails.jsx` | `ProductImageManager.jsx`, `productImageUtils.js`, upload backend |
| Add or edit product fields | `server/models/Product.js` | `productRoutes.js`, admin add/edit pages, customer listing |
| Product prices or discounts | Backend product/coupon model + order validation | Checkout and cart display |
| Variant sizes/colors/stock | `Product.js`, `productRoutes.js`, `orderRoutes.js` | Product details + admin add/edit; preserve transactional inventory |
| Cart behavior | `client/src/context/CartContext.jsx`, `CartPage.jsx` | Product Details and Checkout |
| Checkout form | `client/src/pages/CheckoutPage.jsx` | `server/routes/orderRoutes.js` |
| Duplicate-order handling | `orderRoutes.js`, `Order.js` | Checkout token creation/reuse in CheckoutPage |
| Delivery fees/areas | `server/config/deliveryFees.js` | Checkout delivery area display |
| Order tracking/success | `TrackOrderPage.jsx`, `OrderSuccessPage.jsx` | Order routes, token privacy |
| Customer confirmation email | `server/utils/sendCustomerOrderEmail.js` | Order route post-commit trigger, Resend/domain verification |
| Admin login permissions | `server/middleware/adminAuth.js` | Admin route wiring; never rely on React route guard alone |
| Google product metadata | `ProductDetails.jsx` | `client/functions/products/[slug].js` |
| WhatsApp/Facebook shared link preview | `client/functions/products/[slug].js` | Cloudinary image accessibility; Render availability |
| XML sitemap | `client/functions/sitemap.xml.js` | API active-products endpoint and eventual canonical domain |
| Noindex rules | `client/public/_headers` | `client/public/robots.txt` |
| Future rebrand to Al Wali | Store title/metadata, logo/assets, FollowUs, translations, email templates, SEO Functions | Domain, canonical links, Cloudflare DNS, Render `CLIENT_URL`, Resend sending domain |
| Future SADAD online payment | **New integration to design** | Checkout + backend order flow, payment verification/webhooks, order status, refund/settlement handling |

**Change-impact rule:** Before editing, identify **(1) user interface, (2) API handler, (3) database model, (4) related tests**. Not every task requires all four, but checkout and inventory changes often do.

---

## 11. Beginner glossary

- **React component:** A function that returns part of the website's interface. E.g., `FollowUs` returns the Follow Us cards.
- **JSX:** HTML-looking syntax written inside React JavaScript components.
- **`useState`:** React data that can change and cause the screen to update (e.g., selected quantity).
- **`useEffect`:** Runs a side effect, such as fetching product data or updating the browser title. Hooks must be called at the **top level** of the component, not inside another `useEffect`.
- **`props`:** Information passed from one React component to another.
- **Context:** A way to share data between components without manually passing it through every intermediate component.
- **React Router:** Chooses which React page component appears for a URL such as `/products/rose-bouquet`.
- **API:** A defined way the frontend asks the backend to do something, usually using HTTP and JSON.
- **GET / POST:** `GET` retrieves; `POST` submits data or triggers an action.
- **Express route:** Server-side code that handles an API path.
- **Mongoose model:** JavaScript description of how a document should be stored in MongoDB.
- **MongoDB transaction:** Several database changes succeed together or fail together, vital for stock + orders + coupons.
- **Variant:** A product option, such as a size/color combination, with its own stock.
- **Idempotency:** Repeating the *same* checkout request returns the same outcome instead of making a second order.
- **Hash:** A one-way representation of secret data. The order stores the checkout token's hash, not the raw token.
- **Rate limit:** Restricts the number of requests within a time window to reduce abuse.
- **Cloudinary:** External service holding product image files and providing image URLs.
- **Resend:** Email delivery service; *sending* does not automatically provide an inbox for receiving mail.
- **Cloudflare Pages Function:** Code executed at Cloudflare when an HTTP URL is requested, independent of the React browser runtime.
- **SEO:** Search-engine optimization: making pages understandable, discoverable and useful to search engines.
- **Open Graph (`og:`):** HTML metadata that helps social platforms build link previews.
- **JSON-LD:** Structured machine-readable data (e.g., Product, price and availability) embedded in a page.
- **Sitemap:** XML list of URLs that can help search engines discover pages.
- **`robots.txt`:** Guidance on which URLs robots may crawl; **not** a privacy/security control.
- **`noindex`:** Instructs compliant search engines not to include a page in search results; crawlers must be able to see it.
- **Canonical URL:** The preferred official URL for a page, helpful when the same content is reachable through multiple hosts or URLs.
- **Git commit:** A saved code checkpoint on your machine. It is not the same as deploying the website.

---

## 12. Known limitations and responsible next steps

**Deployment / release:** Local `master` is ahead of `origin/master`. Do **not** publish all commits accidentally. The customer email feature requires a verified sender domain to reach arbitrary customers. Consider a carefully tested release branch or a verified feature flag if selected features need deployment earlier; avoid casually cherry-picking interdependent checkout/client/backend changes.

**Brand and domain:** Government approval for the new company name is still pending. Keep using **QatarStore** in code for now; after confirmation, coordinate the name, legal business information, email domain, logo, customer emails, social accounts, redirects, canonical URLs and Google Search Console.

**Google and social SEO:** The frontend uses client-side React. Cloudflare's product Function improves initial metadata for social crawlers, but some product content still depends on JavaScript. Verify real public product pages after a controlled deploy, test link previews with official tools and establish one preferred canonical host. Rich search results are not guaranteed.

**Product images:** For social sharing, real products need publicly reachable, high-quality Cloudinary images. Test product screenshots without an image do not prove preview image support.

**Backend availability:** Cloudflare Functions use the backend API to generate dynamic metadata and sitemaps. A sleeping or failing backend can affect crawlers. Consider uptime/reliability and caching when launch traffic grows.

**Payment:** COD is the only implemented payment method. SADAD gateway details, fees, settlements, business onboarding and integration are **future work**, not existing code.

**Safe development:** Keep the memory MongoDB replica set for test writes. It resets on backend restart. Don't share real checkout tokens, temporary admin credentials or `.env` content in screenshots/messages.

**Technical next priorities after branding/release planning:** review future canonical-domain behavior and page-indexing rules on live Cloudflare; monitor errors; improve production reliability and mobile user experience. Avoid adding complexity merely for its own sake.

---

## 13. A short project handover to paste into a future ChatGPT chat

> I am working on **QatarStore**, a bilingual English/Arabic MERN ecommerce website for Qatar. Local project: `C:\Users\Dell\Projects\qatar-ecommerce`, GitHub `https://github.com/ArslanMuhamamd/qatar-ecommerce.git`, branch `master`. Live frontend Cloudflare Pages `https://qatar-ecommerce.pages.dev`; live backend Render `https://qatarstore-api.onrender.com`; live DB Atlas; images Cloudinary; emails Resend. The frontend is React/Vite (`client/`); backend Node/Express/Mongoose (`server/`). Product/admin pages, multi-image uploads, variants/stock, coupons, COD checkout, reviews and order tracking exist. Recent **local-only** commits added bilingual customer emails (not deployed; verified Resend domain pending), checkout idempotency and rate limiting (`9a47df5`), SEO + Product JSON-LD (`784b5a5`), social homepage `FollowUs.jsx` (`5fdaefe`, `31b7c2e`), Cloudflare Pages Function for product Open Graph (`f712b00`), dynamic sitemap (`c38b70e`), and noindex headers (`b46e49a`). These were locally tested, not pushed. The currently live multi-image feature was deployed (`b0f852d`); Cloudinary upload also deployed (`6e68e4f`). COD only; SADAD not integrated. The potential future brand **Al Wali Store** is not approved yet: don't rename or buy a domain. Local backend supports **SAFE LOCAL MODE** with an ephemeral MongoDB replica set (never test-write to Atlas); frontend 5173, backend 5000, Wrangler 8788. `server/config/db.js` controls local MongoDB. Important files: `client/src/App.jsx`, `client/src/pages/ProductDetails.jsx`, `client/src/pages/CheckoutPage.jsx`, `client/src/components/FollowUs.jsx`, `client/functions/products/[slug].js`, `client/functions/sitemap.xml.js`, `client/public/robots.txt`, `client/public/_headers`, `server/models/{Product,Order}.js`, `server/routes/{productRoutes,orderRoutes,productImageUploadRoutes}.js`, `server/utils/sendCustomerOrderEmail.js`. Work like an expert mentor: **one manageable step at a time**, preserve existing features, use small ready-to-paste targeted changes, validate with `git diff --check`, `npm --prefix client run build`, `node --check` as relevant. **Never push or deploy without my explicit approval.** Ask for the latest current file contents when code has changed since this handbook.

---

## 14. Updating this diary after each work session

Copy this mini-template and append it to the development diary:

```text
Date:
Feature / problem:
Files changed:
What changed in plain English:
Tests performed and results:
Local commit hash:
Deployed? (No / Yes, where):
Any warnings or unfinished items:
Next recommended small step:
```

**Keep a copy in the repository**, for example at `docs/PROJECT_HANDBOOK.md`, so you and future collaborators can find it. This handbook does **not** need to be published on the website. Before adding to Git, review it to ensure no sensitive credentials have been included.

---

*End of snapshot — 15 October 2026. Treat the working code and `git status` as the source of truth if a later change differs from this note.*
