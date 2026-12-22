const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

// Isolated database for the API tests.
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "saprolo-api-"));
process.env.DATA_DIR = dataDir;
process.env.NODE_ENV = "test";

const request = require("supertest");
const app = require("../server");
const { db } = require("../src/db");
const { hashPassword } = require("../src/auth");

db.run("INSERT INTO users (email, name, password_hash, role) VALUES (?, ?, ?, 'admin')", [
  "admin@test.local", "Test Admin", hashPassword("TestPassword123!")
]);

let agent;
let csrf;

test.after(() => {
  db.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

test("health endpoint responds", async () => {
  const res = await request(app).get("/api/health");
  assert.equal(res.status, 200);
  assert.equal(res.body.ok, true);
});

test("admin API requires authentication", async () => {
  const res = await request(app).get("/api/admin/quotes");
  assert.equal(res.status, 401);
});

test("login sets the session and CSRF cookies", async () => {
  agent = request.agent(app);
  const res = await agent
    .post("/api/admin/login")
    .send({ email: "admin@test.local", password: "TestPassword123!" });
  assert.equal(res.status, 200);
  const cookies = res.headers["set-cookie"].join(";");
  assert.match(cookies, /sap_session=/);
  assert.match(cookies, /sap_csrf=/);
  csrf = /sap_csrf=([^;]+)/.exec(cookies)[1];
});

test("authenticated admin can list quotes", async () => {
  const res = await agent.get("/api/admin/quotes");
  assert.equal(res.status, 200);
  assert.ok(Array.isArray(res.body.quotes));
});

test("admin writes are rejected without a CSRF token", async () => {
  const res = await agent.post("/api/admin/users").send({ email: "x@test.local", name: "X", role: "sales", password: "LongPassword123!" });
  assert.equal(res.status, 403);
});

test("admin writes succeed with a CSRF token", async () => {
  const res = await agent
    .post("/api/admin/users")
    .set("X-CSRF-Token", csrf)
    .send({ email: "sales@test.local", name: "Sales User", role: "sales", password: "LongPassword123!" });
  assert.equal(res.status, 201);
  assert.ok(db.get("SELECT id FROM users WHERE email = 'sales@test.local'"));
});

test("public quote submission and tracking work", async () => {
  const submit = await request(app).post("/api/quotes").send({
    shipmentType: "parcel",
    serviceOption: "dropoff",
    destination: "Maputo, MZ",
    destinationDelivery: "Door delivery",
    deliveryAddress: "Av. Test 10",
    deliveryCity: "Maputo",
    contactName: "API Tester",
    contactPhone: "+27 82 000 0000",
    contactEmail: "api@test.local",
    goodsDescription: "Test parcel",
    qty: 2, lengthCm: 50, widthCm: 40, heightCm: 40, weightKg: 10,
    insurance: true
  });
  assert.equal(submit.status, 201);
  assert.match(submit.body.reference, /^SAP-\d{8}-[A-F0-9]{6}$/);
  assert.ok(submit.body.estimate.subtotal > 0);

  const track = await request(app)
    .get("/api/track")
    .query({ reference: submit.body.reference, email: "api@test.local" });
  assert.equal(track.status, 200);
  assert.equal(track.body.reference, submit.body.reference);

  const wrongEmail = await request(app)
    .get("/api/track")
    .query({ reference: submit.body.reference, email: "other@test.local" });
  assert.equal(wrongEmail.status, 404);
});

test("service quote form submissions reach the contact endpoint", async () => {
  const ok = await request(app).post("/api/contact").send({
    name: "Test User",
    email: "svc@test.local",
    phone: "+27 82 000 0000",
    service: "Cargo Consolidation",
    message: "Service: Cargo Consolidation\nsuppliersCount: 3\npackages: 6 boxes"
  });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.ok, true);

  const bad = await request(app).post("/api/contact").send({ name: "", email: "not-an-email", message: "" });
  assert.equal(bad.status, 400);
});

test("retired about and tracking pages redirect to the home page", async () => {
  const about = await request(app).get("/about.html");
  assert.equal(about.status, 301);
  assert.equal(about.headers.location, "/index.html#about");

  const track = await request(app).get("/tracking.html");
  assert.equal(track.status, 301);
  assert.equal(track.headers.location, "/index.html");
});

test("reports aggregate the submitted request", async () => {
  const res = await agent.get("/api/admin/reports");
  assert.equal(res.status, 200);
  assert.ok(res.body.totals.requests >= 1);
  assert.ok(Array.isArray(res.body.byStatus));
  assert.ok(Array.isArray(res.body.byMonth));
});

test("settings writes are admin-only and audited", async () => {
  const res = await agent
    .put("/api/admin/settings")
    .set("X-CSRF-Token", csrf)
    .send({ settings: { company: { ...require("../src/defaults").DEFAULTS.company, name: "SAPROLO Test" } } });
  assert.equal(res.status, 200);
  const entry = db.get("SELECT * FROM audit_log WHERE action = 'settings.update' ORDER BY id DESC LIMIT 1");
  assert.ok(entry);
});
