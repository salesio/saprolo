# SAPROLO Freight Booking & Cost Estimation System

Web app for SAPROLO Procurement & Logistics: a customer booking wizard with a
server-side pricing engine, quote requests, an operations Command Center and
public shipment tracking.

Phase 1 corridor: **Johannesburg, South Africa → Maputo, Mozambique**, with the
Johannesburg warehouse as the consolidation and dispatch point.

## Stack

- **Node.js 20 + Express 5** – web server and API
- **SQLite** via `node-sqlite3-wasm` – no native build tools required
- **Tailwind CSS 3.4** – styling for the app screens (the original marketing pages keep `assets/style.css`)
- **Nodemailer** – optional SMTP email; without SMTP, messages are printed to the server log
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

quote.html                Customer booking wizard
tracking.html             Public tracking page
admin/index.html          Operations Command Center shell (login, sidebar, topbar)
assets/admin.css          Command Center design system layered over Tailwind
assets/booking.js         Wizard logic + live estimate
assets/tracking.js        Tracking page logic
admin/admin.js            Command Center SPA
assets/main.js            Shared marketing header/footer/i18n/calculator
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
npm test
```

Covers chargeable weight, separate collection leg, border allowance, bulk
benchmark scaling, backhaul discount and insurance minimum.

## Deployment notes

- Run behind HTTPS; set `NODE_ENV=production` so session cookies are `Secure`.
- Set `PUBLIC_URL` (e.g. `https://app.saprolo.co.za`) so quotation acceptance links in emails use the public address.
- Back up the database regularly: `npm run backup` writes a consistent copy via `VACUUM INTO` (honours `DATA_DIR` / `BACKUP_DIR`). Schedule it with cron.
- Admin writes use double-submit CSRF protection, the app sets a Content-Security-Policy and other security headers, uploads are MIME- and signature-checked, and admin sessions expire after 8 hours.
- Set `PORT`, SMTP variables and a strong admin password in the environment.
- Back up `data/saprolo.sqlite` (WAL mode). Do not serve the `data/` directory
  publicly – the Express app only serves the marketing pages, `assets/` and
  `admin/`.
- The original GitHub Pages static site can still serve the marketing pages, but
  the booking, tracking and admin features need the Node server.

## Roadmap (from the client proposal)

- Phase 2 – customer quote tool ✅; admin quote desk with versions, PDF and online acceptance ✅
- Phase 3 – admin dashboard, quote desk, customers, documents, RBAC, audit log, rate settings ✅ (foundation)
- Phase 4 – collection scheduling, warehouse receiving, dispatch, proof of delivery ✅ (first version)
- Phase 5 – more South African pickup cities and Mozambican destinations
- Reporting, notification log, tracking polish and security hardening ✅

Still to confirm with SAPROLO: final warehouse hours, collection coverage,
Maputo delivery model, approved tariffs and volumetric divisor, insurance terms,
taxes included in the estimate, payment methods, and public vs verified tracking.
