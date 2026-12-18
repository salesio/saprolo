#!/usr/bin/env node
// Creates the first admin account (and optional demo quote requests).
// Usage: npm run seed            -> admin user only
//        npm run seed -- --demo -> also add demo quote requests
const { db } = require("../src/db");
const { hashPassword } = require("../src/auth");
const { upsertCustomer } = require("../src/customers");

const email = (process.env.ADMIN_EMAIL || "admin@saprolo.co.za").toLowerCase();
const password = process.env.ADMIN_PASSWORD || "ChangeMe123!";
const name = process.env.ADMIN_NAME || "SAPROLO Admin";

const existing = db.get("SELECT id FROM users WHERE email = ?", [email]);
if (existing) {
  console.log(`Admin user already exists: ${email}`);
} else {
  db.run("INSERT INTO users (email, name, password_hash, role) VALUES (?, ?, ?, 'admin')", [
    email, name, hashPassword(password)
  ]);
  console.log(`Created admin user: ${email}`);
  console.log(`Temporary password: ${password}`);
  console.log("Change this password before going live.");
}

if (process.argv.includes("--demo")) {
  const demoRows = [
    {
      reference: "SAP-DEMO-0001", status: "received", service_option: "dropoff", shipment_type: "parcel",
      company: "Acme Construction", contact_name: "Lerato Mokoena", contact_phone: "+27 82 555 0101", contact_email: "lerato@example.co.za",
      warehouse: "Johannesburg, SA", destination: "Maputo, MZ", destination_delivery: "To be confirmed by SAPROLO",
      goods_description: "10 pallets of construction cement", qty: 10, length_cm: 120, width_cm: 100, height_cm: 80, weight_kg: 25,
      declared_value: 45000, insurance: 1, route_km: 565, chargeable_weight: 250, estimate_total: 2410.5, quoted_amount: null
    },
    {
      reference: "SAP-DEMO-0002", status: "under_review", service_option: "collect", shipment_type: "bulk",
      company: "Maputo Mining Supplies", contact_name: "Joao Silva", contact_phone: "+258 84 555 0202", contact_email: "joao@example.co.mz",
      collection_address: "Rua da Indústria 45, Matola", collection_city: "Matola, MZ", collection_date: "2026-12-15",
      access_instructions: "Gate 3, ask for security", warehouse: "Johannesburg, SA", destination: "Maputo, MZ",
      destination_delivery: "To be confirmed by SAPROLO", goods_description: "Chrome ore concentrate",
      tons: 34, load_type: "Side tipper", loading_required: 1, offloading_required: 1, declared_value: 900000,
      route_km: 565, collection_km: 60, estimate_total: 32200, quoted_amount: null
    },
    {
      reference: "SAP-DEMO-0003", status: "quote_sent", service_option: "dropoff", shipment_type: "parcel",
      contact_name: "Thabo Nkosi", contact_phone: "+27 71 555 0303", contact_email: "thabo@example.co.za",
      warehouse: "Johannesburg, SA", destination: "Maputo, MZ", destination_delivery: "Door delivery",
      goods_description: "Solar panels and inverter", qty: 4, length_cm: 180, width_cm: 120, height_cm: 20, weight_kg: 30,
      declared_value: 120000, express: 1, fragile: 1, insurance: 1, route_km: 565, chargeable_weight: 172.8,
      estimate_total: 3140.2, quoted_amount: 2980
    }
  ];

  db.run("DELETE FROM quotes WHERE reference LIKE 'SAP-DEMO-%'");
  for (const row of demoRows) {
    row.estimate_breakdown = JSON.stringify({ demo: true, lines: [] });
    const columns = Object.keys(row);
    const info = db.run(
      `INSERT INTO quotes (${columns.join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`,
      Object.values(row)
    );
    db.run("INSERT INTO quote_events (quote_id, status, note, created_by) VALUES (?, ?, 'Demo request.', 'seed')", [
      Number(info.lastInsertRowid), row.status
    ]);
  }
  console.log(`Added ${demoRows.length} demo quote requests.`);

  if (!db.get("SELECT COUNT(*) AS n FROM vehicles").n) {
    db.run("INSERT INTO vehicles (name, plate, type, capacity_tons) VALUES ('34t Side tipper', 'JHB 001 GP', 'Side tipper', 34)");
    db.run("INSERT INTO vehicles (name, plate, type, capacity_tons) VALUES ('8t Box truck', 'JHB 002 GP', 'Box truck', 8)");
    db.run("INSERT INTO vehicles (name, plate, type, capacity_tons) VALUES ('1t Bakkie', 'JHB 003 GP', 'Bakkie', 1)");
  }
  if (!db.get("SELECT COUNT(*) AS n FROM drivers").n) {
    db.run("INSERT INTO drivers (name, phone, license) VALUES ('Joao Driver', '+27 82 111 0001', 'CODE 14')");
    db.run("INSERT INTO drivers (name, phone, license) VALUES ('Thabo Driver', '+27 82 111 0002', 'CODE 10')");
  }
}

// Link existing quote requests to customer records.
const unlinked = db.all("SELECT * FROM quotes WHERE customer_id IS NULL");
for (const quote of unlinked) {
  const customerId = upsertCustomer({
    name: quote.contact_name,
    company: quote.company,
    email: quote.contact_email,
    phone: quote.contact_phone,
    address: quote.collection_address,
    city: quote.collection_city
  });
  db.run("UPDATE quotes SET customer_id = ? WHERE id = ?", [customerId, quote.id]);
}
if (unlinked.length) console.log(`Linked ${unlinked.length} quote request(s) to customer records.`);

db.close();
