# ecommerce-website

Celadon store.

React + Vite storefront, Express + Sequelize API, MySQL.

## Features

- Shop: search with suggestions; category, price, stock, sale and rating filters; sorting; pages
- Product: photo gallery and zoom, quick view, verified-purchase reviews, related and recently viewed
- Cart, wishlist, cash-on-delivery checkout, order tracking
- Customer accounts: order history, cancel a pending order, order again, saved details
- Admin: orders, products, categories, reviews, customers, contact messages, store colour
- About us, FAQs and refund policy: write them under Admin > Pages; they appear in the footer once published

## Run (development)

    docker compose up --build -V

`-V` is needed the first time: it replaces the old node_modules volume so new packages are installed.

- Shop: http://localhost:5173
- Admin: http://localhost:5173/manage-admin-login (`ADMIN_USERNAME`, default `admin`, and `ADMIN_PASSWORD` in `.env`)

Demo products are added when the database has no categories.

## Run (production)

    docker compose -f docker-compose.prod.yml up -d --build

It uses its own database volume and starts empty. Add `SEED_DEMO=true` to `.env` for demo products.

## Change things

- Store name and currency: `frontend/src/config.js` (also the title and description in `frontend/index.html`)
- Colours and fonts: top of `frontend/src/index.css`
- Delivery fee: `SHIPPING_FEE` and `FREE_SHIPPING_FROM` environment variables (add them to the compose file)

## Not included yet

- Online payment (cash on delivery only)
- Email or SMS order notifications, email verification
- Self-service password reset (Admin > Customers issues a temporary password)
- Coupons and product variants (size, colour)
- Full database migrations: new columns are added by `backend/src/migrate.js`
- HTTPS (needed before real customers sign in)
