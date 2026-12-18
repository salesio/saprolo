const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const express = require("express");
const multer = require("multer");
const { db, getSetting, setSetting, DATA_DIR } = require("./src/db");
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
  requireRole,
  ROLES,
  cookieOptions
} = require("./src/auth");
const { sendMail } = require("./src/mailer");
const { upsertCustomer } = require("./src/customers");
const { normalizeLines } = require("./src/quote-lines");
const { quotePdf } = require("./src/quote-pdf");

const app = express();
const ROOT = __dirname;
const PORT = Number(process.env.PORT || 3000);

const UPLOAD_DIR = path.join(DATA_DIR, "uploads");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });
const ALLOWED_UPLOADS = new Set([
  "application/pdf", "image/png", "image/jpeg", "image/webp",
  "text/plain", "text/csv",
  "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
]);
const upload = multer({
  dest: UPLOAD_DIR,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_UPLOADS.has(file.mimetype)) return cb(new Error("Unsupported file type."));
    cb(null, true);
  }
});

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
const pages = ["index.html", "about.html", "services.html", "contact.html", "quote.html", "tracking.html", "accept.html"];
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

const baseUrl = req => process.env.PUBLIC_URL || `${req.headers["x-forwarded-proto"] || req.protocol}://${req.get("host")}`;
const parseLines = value => { try { return value ? JSON.parse(value) : null; } catch { return null; } };

function audit(req, action, entity, entityId, details) {
  const actor = req.user?.email || details?.actor || "system";
  db.run(
    `INSERT INTO audit_log (actor_id, actor, action, entity, entity_id, details, ip)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      req.user?.id || null, actor, action, entity || null,
      entityId == null ? null : String(entityId),
      details ? JSON.stringify(details) : null,
      req.ip || null
    ]
  );
}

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
  const customerId = upsertCustomer({
    name: contactName,
    company: text(b.company, 160),
    email: contactEmail,
    phone: contactPhone,
    address: collectionAddress,
    city: collectionCity
  });
  db.run("UPDATE quotes SET customer_id = ? WHERE id = ?", [customerId, quoteId]);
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
    db.run("INSERT INTO audit_log (actor, action, entity, details, ip) VALUES (?, 'login_failed', 'user', ?, ?)", [
      email || "unknown", JSON.stringify({ email }), req.ip || null
    ]);
    return res.status(401).json({ error: "Invalid email or password." });
  }
  db.run("UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?", [user.id]);
  req.user = { id: user.id, email: user.email };
  audit(req, "login", "user", user.id);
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
  let sql = `SELECT q.id, q.reference, q.status, q.service_option, q.shipment_type, q.company, q.contact_name, q.contact_phone,
                    q.contact_email, q.collection_city, q.destination, q.estimate_total, q.quoted_amount, q.created_at, q.updated_at,
                    q.assigned_to, q.priority, q.payment_status, u.name AS assigned_name
               FROM quotes q LEFT JOIN users u ON u.id = q.assigned_to`;
  const where = [];
  const params = [];
  if (status) { where.push("q.status = ?"); params.push(status); }
  if (q) {
    where.push("(q.reference LIKE ? OR q.contact_name LIKE ? OR q.contact_email LIKE ? OR q.company LIKE ?)");
    const like = `%${q}%`;
    params.push(like, like, like, like);
  }
  if (where.length) sql += " WHERE " + where.join(" AND ");
  sql += " ORDER BY q.id DESC LIMIT 500";
  res.json({ quotes: db.all(sql, params) });
});

app.get("/api/admin/quotes/:id", requireAuth, (req, res) => {
  const quote = db.get("SELECT * FROM quotes WHERE id = ?", [Number(req.params.id)]);
  if (!quote) return res.status(404).json({ error: "Not found." });
  quote.estimate_breakdown = quote.estimate_breakdown ? JSON.parse(quote.estimate_breakdown) : null;
  const events = db.all("SELECT * FROM quote_events WHERE quote_id = ? ORDER BY id ASC", [quote.id]);
  const documents = db.all("SELECT id, kind, filename, mime_type, size_bytes, uploaded_by, created_at FROM documents WHERE quote_id = ? ORDER BY id DESC", [quote.id]);
  const users = db.all("SELECT id, name, email, role FROM users WHERE active = 1 ORDER BY name");
  const customer = quote.customer_id ? db.get("SELECT id, name, company, email, phone FROM customers WHERE id = ?", [quote.customer_id]) : null;
  const versions = db.all("SELECT id, version, subtotal, total, note, created_by, created_at FROM quote_versions WHERE quote_id = ? ORDER BY version DESC", [quote.id]);
  quote.quote_lines = parseLines(quote.quote_lines);
  res.json({
    quote, events, statuses: getSetting("statuses"), documents, users, customer, versions,
    acceptUrl: quote.accept_token ? `${baseUrl(req)}/accept.html?token=${quote.accept_token}` : null
  });
});

app.patch("/api/admin/quotes/:id", requireRole("sales", "operations"), (req, res) => {
  const id = Number(req.params.id);
  const quote = db.get("SELECT * FROM quotes WHERE id = ?", [id]);
  if (!quote) return res.status(404).json({ error: "Not found." });
  const statuses = getSetting("statuses").map(s => s.key);
  const paymentStatuses = ["unpaid", "deposit_paid", "paid", "refunded"];
  const priorities = ["low", "normal", "high", "urgent"];
  const b = req.body || {};

  const status = b.status != null ? text(b.status, 40) : quote.status;
  if (!statuses.includes(status)) return res.status(400).json({ error: "Unknown status." });
  const quotedAmount = b.quotedAmount == null || b.quotedAmount === "" ? quote.quoted_amount : Number(b.quotedAmount);
  if (quotedAmount != null && !(quotedAmount >= 0)) return res.status(400).json({ error: "Quoted amount must be a positive number." });
  const notes = b.adminNotes != null ? text(b.adminNotes, 4000) : quote.admin_notes;
  const priority = b.priority != null ? text(b.priority, 20) : (quote.priority || "normal");
  if (!priorities.includes(priority)) return res.status(400).json({ error: "Unknown priority." });
  const paymentStatus = b.paymentStatus != null ? text(b.paymentStatus, 30) : (quote.payment_status || "unpaid");
  if (!paymentStatuses.includes(paymentStatus)) return res.status(400).json({ error: "Unknown payment status." });
  const assignedTo = b.assignedTo === undefined ? quote.assigned_to : (b.assignedTo === "" || b.assignedTo === null ? null : Number(b.assignedTo));
  if (assignedTo != null && !db.get("SELECT 1 FROM users WHERE id = ? AND active = 1", [assignedTo])) {
    return res.status(400).json({ error: "Assigned user not found." });
  }
  const dueAt = b.dueAt === undefined ? quote.due_at : (text(b.dueAt, 20) || null);
  const validUntil = b.validUntil === undefined ? quote.valid_until : (text(b.validUntil, 20) || null);
  const depositAmount = b.depositAmount === undefined ? quote.deposit_amount : (b.depositAmount === "" ? null : Number(b.depositAmount));
  if (depositAmount != null && !(depositAmount >= 0)) return res.status(400).json({ error: "Deposit must be a positive number." });

  const next = { status, quotedAmount, notes, priority, paymentStatus, assignedTo, dueAt, validUntil, depositAmount };
  const prev = { status: quote.status, quotedAmount: quote.quoted_amount, notes: quote.admin_notes, priority: quote.priority, paymentStatus: quote.payment_status, assignedTo: quote.assigned_to, dueAt: quote.due_at, validUntil: quote.valid_until, depositAmount: quote.deposit_amount };
  const changes = {};
  for (const key of Object.keys(next)) {
    if (String(next[key] ?? "") !== String(prev[key] ?? "")) changes[key] = [prev[key], next[key]];
  }

  db.run(
    `UPDATE quotes SET status = ?, quoted_amount = ?, admin_notes = ?, assigned_to = ?, priority = ?, due_at = ?,
     payment_status = ?, deposit_amount = ?, valid_until = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
    [status, quotedAmount, notes, assignedTo, priority, dueAt, paymentStatus, depositAmount, validUntil, id]
  );
  if (Object.keys(changes).length || b.note) {
    const summary = Object.entries(changes).map(([k, [a, z]]) => `${k}: ${a ?? "–"} → ${z ?? "–"}`).join("; ");
    db.run("INSERT INTO quote_events (quote_id, status, note, created_by) VALUES (?, ?, ?, ?)", [
      id, status, text(b.note, 1000) || summary || null, req.user.email
    ]);
  }
  audit(req, "quote.update", "quote", id, { changes, note: text(b.note, 500) || undefined });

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

// ---------------- Quote desk: versions, PDF, send, acceptance ----------------
app.patch("/api/admin/quotes/:id/quote", requireRole("sales", "operations"), (req, res) => {
  const id = Number(req.params.id);
  const quote = db.get("SELECT * FROM quotes WHERE id = ?", [id]);
  if (!quote) return res.status(404).json({ error: "Not found." });
  let normalized;
  try {
    normalized = normalizeLines(req.body?.lines);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
  const version = Number(quote.quote_version || 0) + 1;
  const note = text(req.body?.note, 1000) || null;
  const validUntil = req.body?.validUntil !== undefined ? (text(req.body.validUntil, 20) || null) : quote.valid_until;
  db.run(
    `UPDATE quotes SET quote_lines = ?, quoted_amount = ?, quote_version = ?, valid_until = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
    [JSON.stringify(normalized.lines), normalized.subtotal, version, validUntil, id]
  );
  db.run(
    `INSERT INTO quote_versions (quote_id, version, lines, subtotal, total, note, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, version, JSON.stringify(normalized.lines), normalized.subtotal, normalized.subtotal, note, req.user.email]
  );
  db.run("INSERT INTO quote_events (quote_id, status, note, created_by) VALUES (?, ?, ?, ?)", [
    id, quote.status, `Quote version v${version} saved: ${money(normalized.subtotal)}`, req.user.email
  ]);
  audit(req, "quote.version", "quote", id, { version, subtotal: normalized.subtotal, margin: normalized.margin });
  res.json({ ok: true, version, subtotal: normalized.subtotal, margin: normalized.margin });
});

app.get("/api/admin/quotes/:id/quote.pdf", requireAuth, async (req, res, next) => {
  try {
    const quote = db.get("SELECT * FROM quotes WHERE id = ?", [Number(req.params.id)]);
    if (!quote) return res.status(404).json({ error: "Not found." });
    const lines = parseLines(quote.quote_lines);
    if (!lines?.length) return res.status(400).json({ error: "Save a quote version first." });
    const customer = quote.customer_id ? db.get("SELECT * FROM customers WHERE id = ?", [quote.customer_id]) : null;
    const subtotal = quote.quoted_amount ?? lines.reduce((sum, line) => sum + (Number(line.amount) || 0), 0);
    const pdf = await quotePdf({ quote, customer, company: getSetting("company"), lines, subtotal, acceptUrl: quote.accept_token ? `${baseUrl(req)}/accept.html?token=${quote.accept_token}` : null });
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${quote.reference}.pdf"`);
    res.send(pdf);
  } catch (err) { next(err); }
});

app.post("/api/admin/quotes/:id/send-quote", requireRole("sales", "operations"), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const quote = db.get("SELECT * FROM quotes WHERE id = ?", [id]);
    if (!quote) return res.status(404).json({ error: "Not found." });
    const lines = parseLines(quote.quote_lines);
    if (!lines?.length) return res.status(400).json({ error: "Save a quote version before sending." });
    const token = quote.accept_token || crypto.randomBytes(24).toString("hex");
    const validUntil = req.body?.validUntil !== undefined ? (text(req.body.validUntil, 20) || quote.valid_until) : quote.valid_until;
    db.run("UPDATE quotes SET accept_token = ?, valid_until = ? WHERE id = ?", [token, validUntil, id]);
    const acceptUrl = `${baseUrl(req)}/accept.html?token=${token}`;
    const customer = quote.customer_id ? db.get("SELECT * FROM customers WHERE id = ?", [quote.customer_id]) : null;
    const subtotal = quote.quoted_amount ?? lines.reduce((sum, line) => sum + (Number(line.amount) || 0), 0);
    const pdf = await quotePdf({ quote: { ...quote, accept_token: token, valid_until: validUntil }, customer, company: getSetting("company"), lines, subtotal, acceptUrl });
    const mail = await sendMail({
      to: quote.contact_email,
      subject: `SAPROLO quotation ${quote.reference}`,
      text: `Hi ${quote.contact_name},\n\nPlease find your SAPROLO quotation ${quote.reference} attached.\n\nTotal: ${money(subtotal)} (excl. VAT and duties)\nValid until: ${validUntil || "to be confirmed"}\n\nAccept or decline online:\n${acceptUrl}\n\nSAPROLO Procurement & Logistics`,
      attachments: [{ filename: `${quote.reference}.pdf`, content: pdf }]
    });
    db.run("UPDATE quotes SET status = 'quote_sent', sent_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = ?", [id]);
    db.run("INSERT INTO quote_events (quote_id, status, note, created_by) VALUES (?, 'quote_sent', ?, ?)", [
      id, `Quotation sent to ${quote.contact_email}.`, req.user.email
    ]);
    audit(req, "quote.send", "quote", id, { subtotal, validUntil, mailQueued: mail.queued });
    res.json({ ok: true, acceptUrl, mailQueued: mail.queued, mailNote: mail.reason || null });
  } catch (err) { next(err); }
});

// ---------------- Public quote acceptance ----------------
app.get("/api/public/quotes/:token", rateLimit("accept", 40, 10 * 60 * 1000), (req, res) => {
  const quote = db.get("SELECT * FROM quotes WHERE accept_token = ?", [text(req.params.token, 100)]);
  if (!quote) return res.status(404).json({ error: "Quotation not found." });
  const customer = quote.customer_id ? db.get("SELECT name, company FROM customers WHERE id = ?", [quote.customer_id]) : null;
  const lines = parseLines(quote.quote_lines) || [];
  res.json({
    quote: {
      reference: quote.reference, status: quote.status, quote_version: quote.quote_version,
      contact_name: quote.contact_name, company: quote.company, destination: quote.destination,
      valid_until: quote.valid_until, quoted_amount: quote.quoted_amount,
      accepted_at: quote.accepted_at, declined_at: quote.declined_at, sent_at: quote.sent_at
    },
    customer,
    lines,
    subtotal: quote.quoted_amount ?? lines.reduce((sum, line) => sum + (Number(line.amount) || 0), 0)
  });
});

app.post("/api/public/quotes/:token/respond", rateLimit("accept", 40, 10 * 60 * 1000), (req, res) => {
  const quote = db.get("SELECT * FROM quotes WHERE accept_token = ?", [text(req.params.token, 100)]);
  if (!quote) return res.status(404).json({ error: "Quotation not found." });
  if (quote.accepted_at || quote.declined_at) return res.status(409).json({ error: "This quotation has already been answered." });
  const decision = req.body?.decision === "decline" ? "decline" : "accept";
  const name = text(req.body?.name, 160) || quote.contact_name;
  const message = text(req.body?.message, 2000);
  if (decision === "accept") {
    db.run("UPDATE quotes SET accepted_at = CURRENT_TIMESTAMP, accepted_by = ?, status = 'awaiting_confirmation', updated_at = CURRENT_TIMESTAMP WHERE id = ?", [name, quote.id]);
    db.run("INSERT INTO quote_events (quote_id, status, note, created_by) VALUES (?, 'awaiting_confirmation', ?, 'customer')", [
      quote.id, `Quotation accepted by ${name}.${message ? " " + message : ""}`
    ]);
  } else {
    db.run("UPDATE quotes SET declined_at = CURRENT_TIMESTAMP, decline_reason = ?, status = 'on_hold', updated_at = CURRENT_TIMESTAMP WHERE id = ?", [message || null, quote.id]);
    db.run("INSERT INTO quote_events (quote_id, status, note, created_by) VALUES (?, 'on_hold', ?, 'customer')", [
      quote.id, `Quotation declined by ${name}.${message ? " " + message : ""}`
    ]);
  }
  audit(req, decision === "accept" ? "quote.customer_accept" : "quote.customer_decline", "quote", quote.id, {
    actor: quote.contact_email, name, message: message || undefined
  });
  res.json({ ok: true, decision });
});

app.get("/api/admin/settings", requireAuth, (req, res) => {
  const rows = db.all("SELECT key, value, updated_at FROM settings ORDER BY key");
  const settings = {};
  for (const row of rows) settings[row.key] = JSON.parse(row.value);
  res.json({ settings });
});

app.put("/api/admin/settings", requireRole(), (req, res) => {
  const updates = req.body?.settings;
  if (!updates || typeof updates !== "object") return res.status(400).json({ error: "settings object required." });
  const allowed = ["company", "pricing", "collectionZones", "destinations", "statuses"];
  for (const [key, value] of Object.entries(updates)) {
    if (!allowed.includes(key)) return res.status(400).json({ error: `Unknown setting: ${key}` });
    setSetting(key, value);
  }
  audit(req, "settings.update", "settings", null, { keys: Object.keys(updates) });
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

// ---------------- Staff & roles ----------------
app.get("/api/admin/users", requireRole(), (req, res) => {
  const users = db.all("SELECT id, email, name, role, active, last_login, created_at FROM users ORDER BY name");
  res.json({ users, roles: ROLES });
});

app.post("/api/admin/users", requireRole(), (req, res) => {
  const email = text(req.body?.email, 160).toLowerCase();
  const name = text(req.body?.name, 120);
  const role = text(req.body?.role, 20) || "sales";
  const password = String(req.body?.password || "");
  if (!emailOk(email)) return res.status(400).json({ error: "A valid email is required." });
  if (!name) return res.status(400).json({ error: "Name is required." });
  if (!ROLES.includes(role)) return res.status(400).json({ error: "Unknown role." });
  if (password.length < 10) return res.status(400).json({ error: "Password must be at least 10 characters." });
  if (db.get("SELECT 1 FROM users WHERE email = ?", [email])) return res.status(409).json({ error: "A user with that email already exists." });
  const info = db.run("INSERT INTO users (email, name, password_hash, role) VALUES (?, ?, ?, ?)", [email, name, hashPassword(password), role]);
  audit(req, "user.create", "user", info.lastInsertRowid, { email, role });
  res.status(201).json({ ok: true, id: Number(info.lastInsertRowid) });
});

app.patch("/api/admin/users/:id", requireRole(), (req, res) => {
  const id = Number(req.params.id);
  const user = db.get("SELECT * FROM users WHERE id = ?", [id]);
  if (!user) return res.status(404).json({ error: "User not found." });
  const name = req.body?.name != null ? text(req.body.name, 120) : user.name;
  const role = req.body?.role != null ? text(req.body.role, 20) : user.role;
  const active = req.body?.active != null ? bool(req.body.active) : user.active;
  const password = req.body?.password ? String(req.body.password) : null;
  if (!ROLES.includes(role)) return res.status(400).json({ error: "Unknown role." });
  if (password && password.length < 10) return res.status(400).json({ error: "Password must be at least 10 characters." });
  if (id === req.user.id && !active) return res.status(400).json({ error: "You cannot deactivate your own account." });
  if (user.role === "admin" && (role !== "admin" || !active)) {
    const others = db.get("SELECT COUNT(*) AS n FROM users WHERE role = 'admin' AND active = 1 AND id != ?", [id]);
    if (!others.n) return res.status(400).json({ error: "At least one active admin is required." });
  }
  db.run("UPDATE users SET name = ?, role = ?, active = ? WHERE id = ?", [name, role, active, id]);
  if (password) db.run("UPDATE users SET password_hash = ? WHERE id = ?", [hashPassword(password), id]);
  audit(req, "user.update", "user", id, { name, role, active, password: password ? "changed" : undefined });
  res.json({ ok: true });
});

// ---------------- Customers ----------------
app.get("/api/admin/customers", requireAuth, (req, res) => {
  const q = text(req.query.q, 120);
  const like = `%${q}%`;
  const customers = db.all(
    `SELECT c.*, COUNT(q.id) AS quote_count, COALESCE(SUM(q.quoted_amount), 0) AS quoted_value
       FROM customers c LEFT JOIN quotes q ON q.customer_id = c.id
      ${q ? "WHERE c.name LIKE ? OR c.company LIKE ? OR c.email LIKE ? OR c.phone LIKE ?" : ""}
      GROUP BY c.id ORDER BY c.updated_at DESC LIMIT 300`,
    q ? [like, like, like, like] : []
  );
  res.json({ customers });
});

app.get("/api/admin/customers/:id", requireAuth, (req, res) => {
  const customer = db.get("SELECT * FROM customers WHERE id = ?", [Number(req.params.id)]);
  if (!customer) return res.status(404).json({ error: "Customer not found." });
  const quotes = db.all("SELECT id, reference, status, shipment_type, service_option, estimate_total, quoted_amount, created_at FROM quotes WHERE customer_id = ? ORDER BY id DESC", [customer.id]);
  res.json({ customer, quotes });
});

app.patch("/api/admin/customers/:id", requireRole("sales", "operations"), (req, res) => {
  const id = Number(req.params.id);
  const customer = db.get("SELECT * FROM customers WHERE id = ?", [id]);
  if (!customer) return res.status(404).json({ error: "Customer not found." });
  const b = req.body || {};
  const next = {
    name: b.name != null ? text(b.name, 160) : customer.name,
    company: b.company != null ? text(b.company, 160) : customer.company,
    email: b.email != null ? text(b.email, 160).toLowerCase() : customer.email,
    phone: b.phone != null ? text(b.phone, 40) : customer.phone,
    address: b.address != null ? text(b.address, 300) : customer.address,
    city: b.city != null ? text(b.city, 120) : customer.city,
    notes: b.notes != null ? text(b.notes, 4000) : customer.notes
  };
  if (next.email && !emailOk(next.email)) return res.status(400).json({ error: "Invalid email." });
  db.run(
    `UPDATE customers SET name = ?, company = ?, email = ?, phone = ?, address = ?, city = ?, notes = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
    [next.name, next.company, next.email, next.phone, next.address, next.city, next.notes, id]
  );
  audit(req, "customer.update", "customer", id, { fields: Object.keys(b) });
  res.json({ ok: true, customer: db.get("SELECT * FROM customers WHERE id = ?", [id]) });
});

// ---------------- Audit log ----------------
app.get("/api/admin/audit", requireRole(), (req, res) => {
  const limit = Math.min(500, Math.max(1, Number(req.query.limit) || 100));
  const entries = db.all("SELECT * FROM audit_log ORDER BY id DESC LIMIT ?", [limit]);
  res.json({ entries });
});

// ---------------- Documents ----------------
app.get("/api/admin/quotes/:id/documents", requireAuth, (req, res) => {
  const documents = db.all("SELECT id, kind, filename, mime_type, size_bytes, uploaded_by, created_at FROM documents WHERE quote_id = ? ORDER BY id DESC", [Number(req.params.id)]);
  res.json({ documents });
});

app.post("/api/admin/quotes/:id/documents", requireAuth, (req, res) => {
  upload.single("file")(req, res, err => {
    if (err) return res.status(400).json({ error: err.message });
    const quoteId = Number(req.params.id);
    const quote = db.get("SELECT id, reference FROM quotes WHERE id = ?", [quoteId]);
    if (!quote) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(404).json({ error: "Quote not found." });
    }
    if (!req.file) return res.status(400).json({ error: "A file is required." });
    const kind = text(req.body?.kind, 40) || "other";
    if (!["quote", "invoice", "customs", "pod", "other"].includes(kind)) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: "Unknown document kind." });
    }
    const info = db.run(
      `INSERT INTO documents (quote_id, kind, filename, stored_name, mime_type, size_bytes, uploaded_by, visibility)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [quoteId, kind, req.file.originalname, req.file.filename, req.file.mimetype, req.file.size, req.user.email, text(req.body?.visibility, 20) || "internal"]
    );
    audit(req, "document.upload", "quote", quoteId, { documentId: Number(info.lastInsertRowid), kind, filename: req.file.originalname });
    res.status(201).json({ ok: true, id: Number(info.lastInsertRowid) });
  });
});

app.get("/api/admin/documents/:id/download", requireAuth, (req, res) => {
  const doc = db.get("SELECT * FROM documents WHERE id = ?", [Number(req.params.id)]);
  if (!doc) return res.status(404).json({ error: "Document not found." });
  const filePath = path.join(UPLOAD_DIR, doc.stored_name);
  if (!fs.existsSync(filePath)) return res.status(410).json({ error: "The stored file is missing." });
  res.download(filePath, doc.filename);
});

app.delete("/api/admin/documents/:id", requireRole("sales", "operations"), (req, res) => {
  const doc = db.get("SELECT * FROM documents WHERE id = ?", [Number(req.params.id)]);
  if (!doc) return res.status(404).json({ error: "Document not found." });
  const filePath = path.join(UPLOAD_DIR, doc.stored_name);
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  db.run("DELETE FROM documents WHERE id = ?", [doc.id]);
  audit(req, "document.delete", "quote", doc.quote_id, { documentId: doc.id, filename: doc.filename });
  res.json({ ok: true });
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
