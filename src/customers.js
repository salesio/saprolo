const { db } = require("./db");

const clean = (value, max) => String(value ?? "").trim().slice(0, max) || null;

// Keep one customer record per email (falling back to phone), updating it with
// the latest contact details from a quote request.
function upsertCustomer(data) {
  const email = clean(data.email, 160)?.toLowerCase() || null;
  const phone = clean(data.phone, 40);
  const name = clean(data.name, 160) || "Customer";
  const company = clean(data.company, 160);
  const address = clean(data.address, 300);
  const city = clean(data.city, 120);

  let customer = null;
  if (email) customer = db.get("SELECT * FROM customers WHERE lower(email) = ?", [email]);
  if (!customer && phone) customer = db.get("SELECT * FROM customers WHERE phone = ?", [phone]);

  if (customer) {
    db.run(
      `UPDATE customers SET name = ?, company = COALESCE(?, company), email = COALESCE(?, email),
       phone = COALESCE(?, phone), address = COALESCE(?, address), city = COALESCE(?, city),
       updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [name, company, email, phone, address, city, customer.id]
    );
    return customer.id;
  }
  const info = db.run(
    "INSERT INTO customers (name, company, email, phone, address, city) VALUES (?, ?, ?, ?, ?, ?)",
    [name, company, email, phone, address, city]
  );
  return Number(info.lastInsertRowid);
}

module.exports = { upsertCustomer };
