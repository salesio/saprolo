const path = require("path");
const crypto = require("crypto");
const express = require("express");
const { db, getSetting, setSetting } = require("./src/db");
const { estimateQuote, round2 } = require("./src/pricing");
const { roadKm, WAREHOUSE } = require("./src/locations");
const {
  SESSION_COOKIE,
  hashPassword,
  verifyPassword,
  createSession,
  getUserFromRequest,
  destroySession,
  requireAuth,
  cookieOptions
} = require("./src/auth");
const { sendMail } = require("./src/mailer");

const app = express();
const ROOT = __dirname;
const PORT = Number(process.env.PORT || 3000);

app.disable("x-powered-by");
app.use(express.json({ limit: "200kb" }));
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("X-Frame-Options", "DENY");
  next();
});

// Minimal cookie parser so we do not need another dependency.
app.use((req, res, next) => {
  req.cookies = {};
  const header = req.headers.cookie;
  if (header) {
    for (const part of header.split(";")) {
      const idx = part.indexOf("=");
      if (idx > -1) req.cookies[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  next();
});

// Very small in-memory rate limiter (per IP + bucket).
const buckets = new Map();
function rateLimit(bucket, max, windowMs) {
  return (req, res, next) => {
    const key = `${bucket}:${req.ip}`;
    const now = Date.now();
    const entry = buckets.get(key) || { count: 0, reset: now + windowMs };
    if (now > entry.reset) {
      entry.count = 0;
      entry.reset = now + windowMs;
    }
    entry.count += 1;
    buckets.set(key, entry);
    if (entry.count > max) return res.status(429).json({ error: "Too many requests. Please try again later." });
    next();
  };
}

// ---------------- Static website ----------------
app.use("/assets", express.static(path.join(ROOT, "assets")));
app.use("/admin", express.static(path.join(ROOT, "admin")));
const pages = ["index.html", "about.html", "services.html", "contact.html", "quote.html", "tracking.html"];
for (const page of pages) {
  app.get(`/${page}`, (req, res) => res.sendFile(path.join(ROOT, page)));
}
app.get("/", (req, res) => {
  // Optional: send the root to the booking app (useful for client demos).
  if (process.env.LANDING_REDIRECT) return res.redirect(302, process.env.LANDING_REDIRECT);
  res.sendFile(path.join(ROOT, "index.html"));
});

// ---------------- Helpers ----------------
const text = (v, max = 500) => String(v ?? "").trim().slice(0, max);
const bool = v => (v === true || v === "true" || v === 1 || v === "1" ? 1 : 0);
const emailOk = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || ""));
const money = n => `R ${Number(n || 0).toLocaleString("en-ZA", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function newReference() {
  const d = new Date();
  const date = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  let ref;
  do {
    ref = `SAP-${date}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
  } while (db.get("SELECT 1 FROM quotes WHERE reference = ?", [ref]));
  return ref;
}

function publicConfig() {
  const company = getSetting("company");
  const destinations = getSetting("destinations").filter(d => d.active !== false);
  const zones = getSetting("collectionZones").filter(z => z.active !== false);
  const pricing = getSetting("pricing");
  return {
    company,
    destinations,
    collectionZones: zones.map(z => ({ city: z.city, label: z.label || z.city.replace(", SA", ""), ...(z.lat != null ? { lat: z.lat, lng: z.lng } : {}) })),
    warehouse: { city: WAREHOUSE, label: company.warehouseCity, name: company.warehouse, address: company.warehouseAddress },
    statuses: getSetting("statuses"),
    rules: { volumetricDivisor: pricing.volumetricDivisor }
  };
}

// ---------------- Public API ----------------
app.get("/api/config", (req, res) => res.json(publicConfig()));

app.post("/api/quotes", rateLimit("quote", 20, 10 * 60 * 1000), async (req, res) => {
  const b = req.body || {};
  const errors = {};

  const shipmentType = b.shipmentType === "bulk" ? "bulk" : "parcel";
  const serviceOption = b.serviceOption === "collect" ? "collect" : "dropoff";
  const destination = text(b.destination, 120) || "Maputo, MZ";
  const contactName = text(b.contactName, 120);
  const contactPhone = text(b.contactPhone, 40);
  const contactEmail = text(b.contactEmail, 160).toLowerCase();
  const goodsDescription = text(b.goodsDescription, 1000);

  if (!contactName) errors.contactName = "Your name is required.";
  if (!contactPhone) errors.contactPhone = "Phone is required.";
  if (!emailOk(contactEmail)) errors.contactEmail = "A valid email is required.";
  if (!goodsDescription) errors.goodsDescription = "Goods description is required.";

  const collectionAddress = text(b.collectionAddress, 300);
  const collectionCity = text(b.collectionCity, 120);
  const collectionDate = text(b.collectionDate, 20);
  if (serviceOption === "collect") {
    if (!collectionAddress) errors.collectionAddress = "Collection address is required when collection is selected.";
    if (!collectionCity) errors.collectionCity = "Collection city is required.";
  }

  const destinationDelivery = text(b.destinationDelivery, 120) || "To be confirmed by SAPROLO";
  const deliveryAddress = text(b.deliveryAddress, 300);
  const deliveryCity = text(b.deliveryCity, 120);
  const deliveryContact = text(b.deliveryContact, 120);
  const deliveryPhone = text(b.deliveryPhone, 40);
  const deliveryNotes = text(b.deliveryNotes, 500);
  const requiresDeliveryAddress = /door/i.test(destinationDelivery);
  if (requiresDeliveryAddress) {
    if (!deliveryAddress) errors.deliveryAddress = "Delivery address is required for door delivery.";
    if (!deliveryCity) errors.deliveryCity = "Delivery city / area is required for door delivery.";
  }

  if (shipmentType === "parcel") {
    if (!(Number(b.qty) > 0)) errors.qty = "Quantity must be greater than zero.";
    if (!(Number(b.lengthCm) > 0)) errors.lengthCm = "Length is required.";
    if (!(Number(b.widthCm) > 0)) errors.widthCm = "Width is required.";
    if (!(Number(b.heightCm) > 0)) errors.heightCm = "Height is required.";
    if (!(Number(b.weightKg) > 0)) errors.weightKg = "Weight is required.";
  } else if (!(Number(b.tons) > 0)) {
    errors.tons = "Tonnage must be greater than zero.";
  }

  if (Object.keys(errors).length) return res.status(400).json({ error: "Please check the highlighted fields.", errors });

  const pricing = getSetting("pricing");
  const normalized = {
    shipmentType,
    serviceOption,
    destination,
    collectionCity: serviceOption === "collect" ? collectionCity : WAREHOUSE,
    qty: Number(b.qty) || 1,
    lengthCm: Number(b.lengthCm) || 0,
    widthCm: Number(b.widthCm) || 0,
    heightCm: Number(b.heightCm) || 0,
    weightKg: Number(b.weightKg) || 0,
    declaredValue: Math.max(0, Number(b.declaredValue) || 0),
    tons: Number(b.tons) || 0,
    loadType: text(b.loadType, 80),
    cargoType: text(b.cargoType, 40),
    clientSuppliesDiesel: b.clientSuppliesDiesel !== false,
    backhaul: Boolean(b.backhaul),
    express: Boolean(b.express),
    fragile: Boolean(b.fragile),
    insurance: Boolean(b.insurance)
  };
  const estimate = estimateQuote(normalized, pricing);
  const reference = newReference();

  const info = db.run(
    `INSERT INTO quotes (
      reference, status, service_option, shipment_type, company, contact_name, contact_phone, contact_email,
      collection_address, collection_city, collection_date, access_instructions, warehouse, destination, destination_delivery,
      delivery_address, delivery_city, delivery_contact, delivery_phone, delivery_notes,
      goods_description, qty, length_cm, width_cm, height_cm, weight_kg, declared_value, tons, load_type,
      loading_required, offloading_required, special_handling, express, fragile, insurance,
      route_km, collection_km, chargeable_weight, estimate_total, estimate_currency, estimate_breakdown
    ) VALUES (
      ?, 'received', ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?
    )`,
    [
      reference, serviceOption, shipmentType, text(b.company, 160), contactName, contactPhone, contactEmail,
      collectionAddress || null, collectionCity || null, collectionDate || null, text(b.accessInstructions, 500),
      WAREHOUSE, destination, destinationDelivery,
      deliveryAddress || null, deliveryCity || null, deliveryContact || null, deliveryPhone || null, deliveryNotes || null,
      goodsDescription, normalized.qty, normalized.lengthCm, normalized.widthCm, normalized.heightCm,
      normalized.weightKg, normalized.declaredValue, normalized.tons || null, normalized.loadType || null,
      bool(b.loadingRequired), bool(b.offloadingRequired), text(b.specialHandling, 500),
      bool(b.express), bool(b.fragile), bool(b.insurance),
      estimate.routeKm, estimate.collectionKm, estimate.chargeableWeight, estimate.subtotal, estimate.currency,
      JSON.stringify(estimate)
    ]
  );
  const quoteId = Number(info.lastInsertRowid);
  db.run("INSERT INTO quote_events (quote_id, status, note, created_by) VALUES (?, 'received', ?, 'customer')", [
    quoteId, "Quote request submitted from the website."
  ]);

  const company = getSetting("company");
  const summary = [
    `Reference: ${reference}`,
    `Service: ${serviceOption === "collect" ? "Collection from customer" : "Deliver to SAPROLO warehouse"}`,
    `Shipment: ${shipmentType === "bulk" ? `Bulk, ${normalized.tons} t` : `Parcel, ${normalized.qty} pcs, ${estimate.chargeableWeight} kg chargeable`}`,
    `Route: ${serviceOption === "collect" ? `${collectionCity} → ` : ""}${WAREHOUSE} → ${destination}`,
    serviceOption === "collect" ? `Collection: ${estimate.collectionKm} km to warehouse` : null,
    requiresDeliveryAddress ? `Door delivery: ${deliveryAddress}, ${deliveryCity}` : `Delivery: ${destinationDelivery}`,
    `Indicative estimate: ${money(estimate.subtotal)} (subject to confirmation)`
  ].filter(Boolean).join("\n");

  Promise.allSettled([
    sendMail({
      to: contactEmail,
      subject: `SAPROLO request received: ${reference}`,
      text: `Hi ${contactName},\n\nThank you for your request. We received it and will review it shortly.\n\n${summary}\n\nSAPROLO Procurement & Logistics\n${company.phone}`
    }),
    sendMail({
      to: company.email,
      subject: `New quote request ${reference}`,
      text: `${summary}\n\nCustomer: ${contactName} <${contactEmail}> ${contactPhone}\n\nOpen the admin dashboard to review it.`
    })
  ]).catch(() => {});

  res.status(201).json({
    reference,
    estimate,
    message: "Request received. SAPROLO will review it and send a formal quotation."
  });
});

// Live estimate preview for the booking form. Same engine as submission,
// but nothing is stored and no customer details are required.
app.post("/api/estimate", rateLimit("estimate", 120, 10 * 60 * 1000), (req, res) => {
  const b = req.body || {};
  const shipmentType = b.shipmentType === "bulk" ? "bulk" : "parcel";
  const serviceOption = b.serviceOption === "collect" ? "collect" : "dropoff";
  const normalized = {
    shipmentType,
    serviceOption,
    destination: text(b.destination, 120) || "Maputo, MZ",
    collectionCity: serviceOption === "collect" ? text(b.collectionCity, 120) || WAREHOUSE : WAREHOUSE,
    qty: Math.max(1, Number(b.qty) || 1),
    lengthCm: Math.max(1, Number(b.lengthCm) || 50),
    widthCm: Math.max(1, Number(b.widthCm) || 40),
    heightCm: Math.max(1, Number(b.heightCm) || 40),
    weightKg: Math.max(0.1, Number(b.weightKg) || 1),
    declaredValue: Math.max(0, Number(b.declaredValue) || 0),
    tons: Math.max(0.1, Number(b.tons) || 1),
    cargoType: text(b.cargoType, 40),
    clientSuppliesDiesel: b.clientSuppliesDiesel !== false,
    backhaul: Boolean(b.backhaul),
    express: Boolean(b.express),
    fragile: Boolean(b.fragile),
    insurance: Boolean(b.insurance)
  };
  res.json({ estimate: estimateQuote(normalized, getSetting("pricing")) });
});

app.get("/api/track", rateLimit("track", 30, 10 * 60 * 1000), (req, res) => {
  const reference = text(req.query.reference, 40).toUpperCase();
  const email = text(req.query.email, 160).toLowerCase();
  if (!reference || !email) return res.status(400).json({ error: "Reference and email are required." });
  const quote = db.get("SELECT * FROM quotes WHERE reference = ?", [reference]);
  if (!quote || quote.contact_email.toLowerCase() !== email) {
    return res.status(404).json({ error: "No shipment found for that reference and email." });
  }
  const events = db.all("SELECT status, note, created_at FROM quote_events WHERE quote_id = ? ORDER BY id ASC", [quote.id]);
  const statuses = getSetting("statuses");
  const label = key => statuses.find(s => s.key === key)?.label || key;
  res.json({
    reference: quote.reference,
    status: quote.status,
    statusLabel: label(quote.status),
    statusMessage: statuses.find(s => s.key === quote.status)?.customer || "",
    serviceOption: quote.service_option,
    shipmentType: quote.shipment_type,
    origin: quote.warehouse,
    collectionCity: quote.collection_city,
    destination: quote.destination,
    goods: quote.goods_description,
    estimateTotal: quote.quoted_amount ?? quote.estimate_total,
    estimateIsFormal: quote.quoted_amount != null,
    createdAt: quote.created_at,
    updatedAt: quote.updated_at,
    timeline: events.map(e => ({ status: e.status, label: label(e.status), note: e.note, at: e.created_at }))
  });
});

app.post("/api/contact", rateLimit("contact", 10, 10 * 60 * 1000), async (req, res) => {
  const { name, email, phone, service, message } = req.body || {};
  if (!text(name) || !emailOk(email) || !text(message)) {
    return res.status(400).json({ error: "Name, a valid email and a message are required." });
  }
  const company = getSetting("company");
  await sendMail({
    to: company.email,
    replyTo: text(email, 160),
    subject: `Website contact: ${text(service, 60) || "General"}`,
    text: `Name: ${text(name, 120)}\nEmail: ${text(email, 160)}\nPhone: ${text(phone, 40)}\nService: ${text(service, 60)}\n\n${text(message, 4000)}`
  });
  res.json({ ok: true });
});

// ---------------- Admin API ----------------
app.post("/api/admin/login", rateLimit("login", 10, 15 * 60 * 1000), (req, res) => {
  const email = text(req.body?.email, 160).toLowerCase();
  const password = String(req.body?.password || "");
  const user = db.get("SELECT * FROM users WHERE email = ? AND active = 1", [email]);
  if (!user || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ error: "Invalid email or password." });
  }
  const { token, expiresAt } = createSession(user.id);
  res.cookie(SESSION_COOKIE, token, cookieOptions());
  res.json({ user: { id: user.id, email: user.email, name: user.name, role: user.role }, expiresAt });
});

app.post("/api/admin/logout", (req, res) => {
  destroySession(req);
  res.clearCookie(SESSION_COOKIE, { path: "/" });
  res.json({ ok: true });
});

app.get("/api/admin/me", (req, res) => {
  const user = getUserFromRequest(req);
  res.json({ user });
});

app.get("/api/admin/stats", requireAuth, (req, res) => {
  const byStatus = db.all("SELECT status, COUNT(*) AS count FROM quotes GROUP BY status");
  const totals = db.get(
    `SELECT COUNT(*) AS requests,
            COALESCE(SUM(CASE WHEN quoted_amount IS NOT NULL THEN quoted_amount ELSE 0 END), 0) AS quoted_value,
            COALESCE(SUM(estimate_total), 0) AS estimated_value
       FROM quotes`
  );
  res.json({ byStatus, ...totals });
});

app.get("/api/admin/quotes", requireAuth, (req, res) => {
  const status = text(req.query.status, 40);
  const q = text(req.query.q, 120);
  let sql = `SELECT id, reference, status, service_option, shipment_type, company, contact_name, contact_phone,
                    contact_email, collection_city, destination, estimate_total, quoted_amount, created_at, updated_at
               FROM quotes`;
  const where = [];
  const params = [];
  if (status) { where.push("status = ?"); params.push(status); }
  if (q) {
    where.push("(reference LIKE ? OR contact_name LIKE ? OR contact_email LIKE ? OR company LIKE ?)");
    const like = `%${q}%`;
    params.push(like, like, like, like);
  }
  if (where.length) sql += " WHERE " + where.join(" AND ");
  sql += " ORDER BY id DESC LIMIT 500";
  res.json({ quotes: db.all(sql, params) });
});

app.get("/api/admin/quotes/:id", requireAuth, (req, res) => {
  const quote = db.get("SELECT * FROM quotes WHERE id = ?", [Number(req.params.id)]);
  if (!quote) return res.status(404).json({ error: "Not found." });
  quote.estimate_breakdown = quote.estimate_breakdown ? JSON.parse(quote.estimate_breakdown) : null;
  const events = db.all("SELECT * FROM quote_events WHERE quote_id = ? ORDER BY id ASC", [quote.id]);
  res.json({ quote, events, statuses: getSetting("statuses") });
});

app.patch("/api/admin/quotes/:id", requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const quote = db.get("SELECT * FROM quotes WHERE id = ?", [id]);
  if (!quote) return res.status(404).json({ error: "Not found." });
  const statuses = getSetting("statuses").map(s => s.key);
  const b = req.body || {};
  const status = b.status != null ? text(b.status, 40) : quote.status;
  if (!statuses.includes(status)) return res.status(400).json({ error: "Unknown status." });
  const quotedAmount = b.quotedAmount == null || b.quotedAmount === "" ? quote.quoted_amount : Number(b.quotedAmount);
  if (quotedAmount != null && !(quotedAmount >= 0)) return res.status(400).json({ error: "Quoted amount must be a positive number." });
  const notes = b.adminNotes != null ? text(b.adminNotes, 4000) : quote.admin_notes;

  db.run(
    "UPDATE quotes SET status = ?, quoted_amount = ?, admin_notes = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
    [status, quotedAmount, notes, id]
  );
  if (status !== quote.status || b.note) {
    db.run("INSERT INTO quote_events (quote_id, status, note, created_by) VALUES (?, ?, ?, ?)", [
      id, status, text(b.note, 1000) || null, req.user.email
    ]);
  }

  if (b.notify) {
    const label = getSetting("statuses").find(s => s.key === status)?.label || status;
    const customerMessage = getSetting("statuses").find(s => s.key === status)?.customer || "";
    sendMail({
      to: quote.contact_email,
      subject: `SAPROLO update for ${quote.reference}: ${label}`,
      text: `Hi ${quote.contact_name},\n\n${customerMessage}\n${quotedAmount != null ? `Quoted amount: ${money(quotedAmount)}\n` : ""}${b.note ? `\n${b.note}\n` : ""}\nReference: ${quote.reference}\n\nSAPROLO Procurement & Logistics`
    }).catch(err => console.error("mail error", err));
  }

  res.json({ ok: true, quote: db.get("SELECT * FROM quotes WHERE id = ?", [id]) });
});

app.get("/api/admin/settings", requireAuth, (req, res) => {
  const rows = db.all("SELECT key, value, updated_at FROM settings ORDER BY key");
  const settings = {};
  for (const row of rows) settings[row.key] = JSON.parse(row.value);
  res.json({ settings });
});

app.put("/api/admin/settings", requireAuth, (req, res) => {
  const updates = req.body?.settings;
  if (!updates || typeof updates !== "object") return res.status(400).json({ error: "settings object required." });
  const allowed = ["company", "pricing", "collectionZones", "destinations", "statuses"];
  for (const [key, value] of Object.entries(updates)) {
    if (!allowed.includes(key)) return res.status(400).json({ error: `Unknown setting: ${key}` });
    setSetting(key, value);
  }
  res.json({ ok: true });
});

app.patch("/api/admin/password", requireAuth, (req, res) => {
  const current = String(req.body?.currentPassword || "");
  const next = String(req.body?.newPassword || "");
  if (next.length < 10) return res.status(400).json({ error: "The new password must be at least 10 characters." });
  const user = db.get("SELECT * FROM users WHERE id = ?", [req.user.id]);
  if (!verifyPassword(current, user.password_hash)) return res.status(400).json({ error: "Current password is incorrect." });
  db.run("UPDATE users SET password_hash = ? WHERE id = ?", [hashPassword(next), user.id]);
  db.run("DELETE FROM sessions WHERE user_id = ?", [user.id]);
  res.clearCookie(SESSION_COOKIE, { path: "/" });
  res.json({ ok: true, message: "Password changed. Please sign in again." });
});

app.use("/api", (req, res) => res.status(404).json({ error: "Not found." }));

app.use((err, req, res, next) => {
  console.error(err);
  if (res.headersSent) return next(err);
  res.status(500).json({ error: "Server error." });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`SAPROLO app running at http://localhost:${PORT}`);
    console.log(`Admin dashboard: http://localhost:${PORT}/admin/`);
  });
}

module.exports = app;
