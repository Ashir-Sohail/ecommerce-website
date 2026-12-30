# CLAUDE.md

E-commerce store ("Celadon", a placeholder name): React 19 + Vite frontend, Express 5 + Sequelize 6 API, MySQL 8.4. Plain JavaScript, no TypeScript.

## Commands

    docker compose up --build            # development: shop :5173, API :5000, admin :5173/manage-admin-login (ADMIN_PATH)
    docker compose up --build -V         # after changing dependencies (replaces the node_modules volume)
    docker compose -f docker-compose.prod.yml up -d --build   # production: nginx on :80

    cd frontend && npm run lint && npm run build

There is no automated test suite (no `npm test`). Verify API changes by running the app.

## Layout

    backend/
      server.js            startup: connect, sync, optional seed, listen
      src/app.js           middleware and error handler
      src/config.js        all environment variables
      src/models.js        Category, Product, Order, OrderItem
      src/auth.js          admin token
      src/validate.js      input checks, HttpError, slugify
      src/routes/          catalog.js (public), orders.js (checkout, tracking), admin.js
      src/seed.js          demo data, only when there are no categories
    frontend/src/
      config.js            store name and currency
      api.js               fetch wrapper and useApi hook
      cart.jsx             cart context (localStorage)
      pages/  components/
      index.css            all styles; theme variables at the top

The backend code is in `backend/src/`. The folders `backend/{config,controllers,middleware,models,routes}` are empty; do not add code there unless we decide to restructure.

## Styling

- Shop and admin login: plain CSS in `index.css` (inside `@layer base`).
- Admin dashboard: Tailwind v4 and shadcn components (`src/components/shadcn/`, JSX), configured in `pages/admin.css`. No global preflight.
- Do not give shop CSS classes names that Tailwind also uses (`grid`, `flex`, `hidden`), because they collide.

## Rules

- Prices are whole rupees, stored as integers. No decimals or floats.
- The server computes order prices, shipping and totals. Never trust them from the client.
- Order creation and status changes run in a transaction with row locks, so stock cannot be oversold or restocked twice.
- Order status: pending -> confirmed -> shipped -> delivered. Cancel only from pending or confirmed; it returns stock.
- OrderItem copies name and price so old orders do not change.
- Validate input with `src/validate.js`; report errors with `fail(message, status)`.
- Admin routes go below `router.use(requireAdmin)` in `admin.js`.
- Tracking needs order number and email. Public order responses must not include email, phone or address.
- The frontend calls `/api` and `/uploads` on its own origin (Vite proxy in development, nginx in production).
- Colours come from the CSS variables in `index.css`, for both light and dark themes.

## Environment

Set in `.env` (never commit it): `MYSQL_ROOT_PASSWORD`, `MYSQL_DATABASE`, `MYSQL_USER`, `MYSQL_PASSWORD`, `ADMIN_USERNAME` (default `admin`), `ADMIN_PASSWORD` (8+ characters, otherwise admin is disabled).

Optional: `SHIPPING_FEE`, `FREE_SHIPPING_FROM` (must also be added to the compose file), `SEED_DEMO` (production compose only; development always seeds).

## Gotchas

- `sequelize.sync()` creates missing tables but never alters existing ones. A model change needs a migration (none set up) or a database reset.
- Changing MySQL passwords in `.env` does not update an existing volume.
- Admin tokens are signed with a random key per process, so a backend restart signs admins out.

## Not built yet

Online payment, email/SMS notifications, customer accounts, migrations, HTTPS.
