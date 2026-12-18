const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

// Use an isolated database so tests never touch local app data.
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "saprolo-test-"));

const { hashPassword, verifyPassword, ROLES } = require("../src/auth");
const { upsertCustomer } = require("../src/customers");
const { db } = require("../src/db");

test.after(() => db.close());

test("passwords hash with a salt and verify correctly", () => {
  const first = hashPassword("CorrectHorse123!");
  const second = hashPassword("CorrectHorse123!");
  assert.match(first, /^scrypt\$[a-f0-9]+\$[a-f0-9]+$/);
  assert.notEqual(first, second, "each hash uses a fresh salt");
  assert.equal(verifyPassword("CorrectHorse123!", first), true);
  assert.equal(verifyPassword("wrong-password", first), false);
  assert.equal(verifyPassword("CorrectHorse123!", "not-a-hash"), false);
});

test("known roles include admin and operations", () => {
  assert.ok(ROLES.includes("admin"));
  assert.ok(ROLES.includes("operations"));
  assert.ok(ROLES.includes("warehouse"));
});

test("customer upsert keeps one record per email", () => {
  const id = upsertCustomer({ name: "Ana", company: "Acme", email: "ANA@example.com", phone: "123" });
  const again = upsertCustomer({ name: "Ana Silva", company: "Acme Lda", email: "ana@example.com", phone: "123" });
  assert.equal(id, again);
  const customer = db.get("SELECT * FROM customers WHERE id = ?", [id]);
  assert.equal(customer.name, "Ana Silva");
  assert.equal(customer.company, "Acme Lda");
  assert.equal(db.get("SELECT COUNT(*) AS n FROM customers").n, 1);
});
