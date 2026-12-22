# SAPROLO Freight Booking & Cost Estimation System

Web app for SAPROLO Procurement & Logistics: a customer booking wizard with a
server-side pricing engine, quote requests, an operations Command Center and
public shipment tracking.

Phase 1 corridor: **Johannesburg, South Africa → Maputo, Mozambique**, with the
Johannesburg warehouse as the consolidation and dispatch point.

## Stack

- **Node.js 20 + Express 5** (reference/demo server, `server.js`)
- **SQLite** via `node-sqlite3-wasm` (Node demo) or **MySQL/MariaDB** via PDO (PHP production)
- **PHP 8.1+ port** under `php/` – production backend for shared hosting with no Node.js support; same `/api/...` contract, pricing engine, PDF generator and SMTP mailer
- **Tailwind CSS 3.4** – styling for the app screens (the original marketing pages keep `assets/style.css`)
- **Nodemailer** (Node) / pure-PHP SMTP client (PHP) – optional SMTP email; without SMTP, messages are printed to the server log
- Vanilla JS on the front end (no framework)

## Quick start

```bash
npm install
npm run seed          # creates the admin user (prints the temporary password)
npm run build:css     # builds assets/tailwind.css
npm start             # http://localhost:3000
```

Admin dashboard: <http://localhost:3000/admin/>

Default seed credentials (change immediately):

- Email: `admin@saprolo.co.za`
- Password: `ChangeMe123!`

To load demo quote requests as well: `npm run seed -- --demo`

To load environment variables from `.env` (Node 20.6+):

```bash
cp .env.example .env
npm run start:env
```

## Project layout

```
server.js                 Express app + public/admin API
src/db.js                 SQLite connection, schema, settings helpers
src/defaults.js           Default rates, zones, destinations, statuses
src/pricing.js            Pure pricing engine (unit tested)
src/locations.js          City coordinates and road-distance helper
src/auth.js               scrypt passwords + session cookies
src/mailer.js             SMTP email or console fallback
src/tailwind.css          Tailwind input (components)
scripts/seed.js           Admin user + demo data
test/pricing.test.js      Pricing tests (npm test)

index.html                Home page: hero, service quote hub + modal, About section
quote.html                Get a Quote page: all-services tabs (freight = booking wizard)
admin/index.html          Operations Command Center shell (login, sidebar, topbar)
assets/admin.css          Command Center design system layered over Tailwind
assets/booking.js         Freight wizard logic + live estimate
assets/service-quote.js   Service tabs/modal + per-service multi-step quote forms (/api/contact)
admin/admin.js            Command Center SPA
assets/main.js            Shared marketing header/footer/i18n/calculator

Retired pages: about.html → index.html#about and tracking.html → index.html (301s in
server.js). Public tracking was removed; tracking info is sent to clients by email and
the /api/track endpoint remains for that.

php/index.php             PHP API front controller (router, security headers, CSRF)
php/routes/public.php     Public API endpoints (/api/health, config, estimate, quotes, track, contact)
php/routes/admin.php      Admin API endpoints (auth, quotes, quote desk, ops, fleet, reports, users, audit)
php/lib/                  Pricing, locations, quote lines, shipments, DB, auth, customers, mailer, PDF, defaults
php/schema.sql            MySQL schema (15 tables)
php/install.php           CLI/web installer: schema, default settings, first admin user
php/config.php            Config loader (config.local.php or SAPROLO_CONFIG + env overrides)
php/tests/parity.php      PHP parity tests for pricing, quote lines, shipment rules and formatting
```

## Service model

**Option A – customer delivers to SAPROLO**

```
Customer → SAPROLO Johannesburg warehouse → destination
```

**Option B – SAPROLO collects**

```
Customer address → SAPROLO Johannesburg warehouse → destination
```

The collection leg is always a **separate estimate line**. The customer address
is never treated as the cross-border origin. Selecting Option B reveals and
requires the collection fields; selecting Option A hides and disables them.

## Pricing engine

All rates live in the `settings` table and are editable in
**Admin → Rates & settings**:

- `pricing` – volumetric divisor, parcel rates, bulk rates, border allowance,
  collection tariffs, express/fragile percentages, insurance minimum/percentage,
  warehouse handling
- `collectionZones` – supported collection cities
- `destinations` – destination cities and delivery options
- `company` – warehouse address, contact details, hours
- `statuses` – shipment status labels and customer-facing messages

Estimate structure: cross-border freight, chargeable weight, collection leg
(Option B only), border & customs allowance, extras, insurance, warehouse
handling, and destination delivery marked **subject to confirmation**.

The public site calls `POST /api/estimate` for the live preview and
`POST /api/quotes` to submit. Both use the same server-side engine, so tariffs are
never trusted from the browser.

## API summary

Public:

- `GET /api/config` – company, zones, destinations, statuses
- `POST /api/estimate` – live indicative estimate (not stored)
- `POST /api/quotes` – create quote request, returns reference
- `GET /api/track?reference=&email=` – tracking timeline
- `POST /api/contact` – contact form email

Admin (session cookie):

- `POST /api/admin/login`, `POST /api/admin/logout`, `GET /api/admin/me`
- `GET /api/admin/quotes`, `GET /api/admin/quotes/:id`, `PATCH /api/admin/quotes/:id`
- `GET /api/admin/stats`
- `GET /api/admin/customers`, `GET /api/admin/customers/:id`, `PATCH /api/admin/customers/:id`
- `GET /api/admin/users`, `POST /api/admin/users`, `PATCH /api/admin/users/:id` (admin only)
- `GET /api/admin/audit` (admin only)
- `GET /api/admin/quotes/:id/documents`, `POST /api/admin/quotes/:id/documents`
- `GET /api/admin/documents/:id/download`, `DELETE /api/admin/documents/:id`
- `PATCH /api/admin/quotes/:id/quote`, `GET /api/admin/quotes/:id/quote.pdf`, `POST /api/admin/quotes/:id/send-quote`
- `GET /api/public/quotes/:token`, `POST /api/public/quotes/:token/respond`
- `PATCH /api/admin/quotes/:id/shipment`, `POST /api/admin/quotes/:id/collection`, `POST /api/admin/quotes/:id/milestone`, `POST /api/admin/quotes/:id/deliver`
- `PATCH /api/admin/jobs/:id`
- `GET /api/admin/fleet`, `POST/PATCH /api/admin/fleet/vehicles`, `POST/PATCH /api/admin/fleet/drivers`
- `GET /api/admin/reports`, `GET /api/admin/reports/export.csv`
- `POST /api/admin/notifications/:id/resend`
- `GET /api/health`
- `GET /api/admin/settings`, `PUT /api/admin/settings`
- `PATCH /api/admin/password`

## Admin console

The admin area is a responsive **Operations Command Center**: dark navy sidebar with grouped navigation, sticky breadcrumb top bar, a mobile off-canvas drawer, split-screen login, a live operations dashboard (KPI cards, six-month volume chart, pipeline mix and recent requests) and dedicated workspaces for every stage of the quote-to-delivery lifecycle.

- **Roles:** `admin`, `sales`, `operations`, `warehouse`, `readonly`. Admin-only areas are Users & roles, Audit log and rate settings.
- **Quote desk:** editable line items with cost/margin, version history, branded PDF quotation, email send, secure customer accept/decline page, status, assignment, priority, payment status, deposit, due date, quote validity, internal notes and timeline.
- **Customers:** created automatically from quote requests and deduplicated by email (falling back to phone); editable contact details and internal notes.
- **Documents:** upload PDF/images/Office/text files (max 10 MB) against a request, mark internal or customer-visible, download or delete. Files are stored in `data/uploads`, outside the public web root.
- **Audit log:** logins, quote updates, settings changes, user changes and document activity.
- **Users:** create staff accounts, change roles, deactivate accounts, reset passwords. At least one active admin is always enforced.
- **Fulfilment:** collection job scheduling with driver/vehicle, collection completion, warehouse receiving (weight, dimensions, storage location, discrepancies), dispatch details (vehicle, driver, seal), milestone updates, exception handling and proof of delivery (receiver, signature, notes, uploaded POD documents).
- **Fleet:** vehicles and drivers with active/inactive management, used by collection and dispatch jobs.
- **Notifications:** every customer email is logged with template, recipient, status and error; staff can resend from the request page.
- **Reports:** date-range KPIs (requests, quoted/accepted value, conversion, average quote response, delivered, exceptions), status/month/destination/service breakdowns and CSV export.
- **Tracking:** verified reference + email lookup, operational progress stepper, customer-safe timeline, POD receiver, and WhatsApp help link.

## Data model

`quotes` stores the submitted request, server estimate, formal quoted amount and
notes. `quote_events` is an append-only timeline used for tracking and audit.
`users` and `sessions` handle staff login. `documents` is ready for shipment
documents in the next phase.

## Tests

```bash
npm test               # Node pricing/quote-line/auth/shipment + API tests
npm run test:php       # PHP parity tests (no database required)
```

The PHP parity suite covers chargeable weight, separate collection line, border
allowance, bulk benchmark scaling, backhaul discount, insurance minimum,
destination delivery left pending, quote-line totals/margins, shipment
transitions and number formatting. The PHP API has also been verified end to end
against MariaDB/MySQL (public quote submission, tracking, admin login/CSRF,
roles, quote desk, PDF, accept/decline, documents, fulfilment, fleet, reports,
CSV export, settings, users, audit log and password change).

## PHP + MySQL deployment (shared hosting)

This is the production setup for Afrihost GoldHome / cPanel hosting without
Node.js. The static site stays in `public_html`, the PHP backend and uploaded
documents live outside the web root, and the admin SPA is served from
`public_html/admin/`.

```
/home/<account>/saprolo-backend/     contents of php/ (outside public_html)
/home/<account>/saprolo-data/        runtime data + uploads/ (outside public_html)
/home/<account>/public_html/         static site, admin/, assets/
/home/<account>/public_html/admin/   admin/index.html + admin/admin.js
/home/<account>/public_html/api/     index.php gateway -> backend/index.php
```

### 1. Configuration

Copy `php/` to `saprolo-backend/` and create `saprolo-backend/config.local.php`
(not committed; ignored by git):

```php
<?php
declare(strict_types=1);

return [
    'db' => [
        'host' => 'localhost',
        'port' => 3306,
        'name' => '<cpanel_db_name>',
        'user' => '<cpanel_db_user>',
        'pass' => '<db_password>',
        'charset' => 'utf8mb4',
    ],
    'data_dir' => '/home/<account>/saprolo-data',
    'public_url' => 'https://saprolo.co.za',
    'smtp' => [
        'host' => 'mail.saprolo.co.za',
        'port' => 587,
        'secure' => 'tls',
        'user' => 'noreply@saprolo.co.za',
        'pass' => '<mailbox_password>',
        'from' => 'SAPROLO <noreply@saprolo.co.za>',
        'timeout' => 15,
        'fallback_to_mail' => false,
    ],
];
```

Environment variables (`SAPROLO_DB_HOST`, `SAPROLO_DB_NAME`, `SAPROLO_DB_USER`,
`SAPROLO_DB_PASS`, `SAPROLO_DATA_DIR`, `SAPROLO_PUBLIC_URL`, `SAPROLO_SMTP_*`,
`SAPROLO_CONFIG`) can override parts of the file.

### 2. Gateway and rewrite

`public_html/api/index.php`:

```php
<?php
declare(strict_types=1);

define('SAPROLO_APP', true);
require '/home/<account>/saprolo-backend/index.php';
```

Add to `public_html/.htaccess` (keep the cPanel-generated blocks intact):

```apache
# BEGIN SAPROLO API
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteRule ^api(/.*)?$ api/index.php [QSA,L]
</IfModule>
# END SAPROLO API
```

Upload the admin SPA files (`admin/index.html`, `admin/admin.js`) to
`public_html/admin/`. The public pages are already deployed in `public_html`.

### 3. Install / seed

From a shell on the server (or any server with PHP CLI and access to the DB):

```bash
SAPROLO_ADMIN_EMAIL=admin@saprolo.co.za \
SAPROLO_ADMIN_PASSWORD='<strong-password>' \
SAPROLO_ADMIN_NAME='SAPROLO Admin' \
php php/install.php
```

`install.php` creates all tables, seeds the five default settings and creates
the first admin user. It is safe to re-run for schema/settings. If you only have
web access, add a temporary `'install_token' => '<random-token>'` to
`config.local.php`, expose `install.php` through a one-time gateway (or a
protected file under `api/`), POST JSON
`{"adminEmail","adminPassword","adminName"}` with the token, then delete the
gateway and `install.php` and remove the token from config.

### 4. Hosting notes

- Use PHP 8.1+ (the GoldHome account runs PHP 8.5 via `ea-php85`); extensions
  needed: `pdo_mysql`, `mbstring`, `openssl` (plus `fileinfo` recommended).
- Upload limit in the app is 10 MB. Ensure PHP `upload_max_filesize` is at least
  12M and `post_max_size` at least 16M (`public_html/.user.ini` on GoldHome).
- Keep `saprolo-backend/` and `saprolo-data/` outside `public_html`. Files in
  `saprolo-data/uploads` are served only through authenticated download routes.
- `config.local.php` holds DB and SMTP credentials and is git-ignored; never
  commit it.
- Back up the MySQL database from cPanel (phpMyAdmin export / cPanel Backup)
  and keep a copy of `saprolo-data/uploads`.

## Node deployment notes

- Run behind HTTPS; set `NODE_ENV=production` so session cookies are `Secure`.
- Set `PUBLIC_URL` (e.g. `https://app.saprolo.co.za`) so quotation acceptance links in emails use the public address.
- Back up the database regularly: `npm run backup` writes a consistent copy via `VACUUM INTO` (honours `DATA_DIR` / `BACKUP_DIR`). Schedule it with cron.
- Admin writes use double-submit CSRF protection, the app sets a Content-Security-Policy and other security headers, uploads are MIME- and signature-checked, and admin sessions expire after 8 hours.
- Set `PORT`, SMTP variables and a strong admin password in the environment.
- Back up `data/saprolo.sqlite` (WAL mode). Do not serve the `data/` directory
  publicly – the Express app only serves the marketing pages, `assets/` and
  `admin/`.
- The original GitHub Pages static site can still serve the marketing pages, but
  the booking, tracking and admin features need the backend.

## Roadmap (from the client proposal)

- Phase 2 – customer quote tool ✅; admin quote desk with versions, PDF and online acceptance ✅
- Phase 3 – admin dashboard, quote desk, customers, documents, RBAC, audit log, rate settings ✅ (foundation)
- Phase 4 – collection scheduling, warehouse receiving, dispatch, proof of delivery ✅ (first version)
- Phase 5 – more South African pickup cities and Mozambican destinations
- Reporting, notification log, tracking polish and security hardening ✅

Still to confirm with SAPROLO: final warehouse hours, collection coverage,
Maputo delivery model, approved tariffs and volumetric divisor, insurance terms,
taxes included in the estimate, payment methods, and public vs verified tracking.
