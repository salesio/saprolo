const fs = require("fs");
const path = require("path");
const { Database } = require("node-sqlite3-wasm");
const { DEFAULTS } = require("./defaults");

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, "..", "data");
const DB_PATH = process.env.DB_PATH || path.join(DATA_DIR, "saprolo.sqlite");

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new Database(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'admin',
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL,
    expires_at INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS quotes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    reference TEXT UNIQUE NOT NULL,
    status TEXT NOT NULL DEFAULT 'received',
    service_option TEXT NOT NULL,
    shipment_type TEXT NOT NULL,
    company TEXT,
    contact_name TEXT NOT NULL,
    contact_phone TEXT NOT NULL,
    contact_email TEXT NOT NULL,
    collection_address TEXT,
    collection_city TEXT,
    collection_date TEXT,
    access_instructions TEXT,
    warehouse TEXT NOT NULL,
    destination TEXT NOT NULL,
    destination_delivery TEXT,
    goods_description TEXT NOT NULL,
    qty INTEGER,
    length_cm REAL,
    width_cm REAL,
    height_cm REAL,
    weight_kg REAL,
    declared_value REAL,
    tons REAL,
    load_type TEXT,
    loading_required INTEGER NOT NULL DEFAULT 0,
    offloading_required INTEGER NOT NULL DEFAULT 0,
    special_handling TEXT,
    express INTEGER NOT NULL DEFAULT 0,
    fragile INTEGER NOT NULL DEFAULT 0,
    insurance INTEGER NOT NULL DEFAULT 0,
    route_km REAL,
    collection_km REAL,
    chargeable_weight REAL,
    estimate_total REAL,
    estimate_currency TEXT NOT NULL DEFAULT 'ZAR',
    estimate_breakdown TEXT,
    quoted_amount REAL,
    admin_notes TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE INDEX IF NOT EXISTS idx_quotes_status ON quotes(status);
  CREATE INDEX IF NOT EXISTS idx_quotes_created ON quotes(created_at);

  CREATE TABLE IF NOT EXISTS quote_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    quote_id INTEGER NOT NULL,
    status TEXT,
    note TEXT,
    created_by TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (quote_id) REFERENCES quotes(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS documents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    quote_id INTEGER NOT NULL,
    kind TEXT NOT NULL,
    filename TEXT NOT NULL,
    stored_name TEXT NOT NULL,
    uploaded_by TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (quote_id) REFERENCES quotes(id) ON DELETE CASCADE
  );
`);

// Lightweight migrations for databases created by an earlier version.
function ensureColumn(table, column, definition) {
  const columns = db.all(`PRAGMA table_info(${table})`);
  if (!columns.some(c => c.name === column)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
}
ensureColumn("quotes", "delivery_address", "TEXT");
ensureColumn("quotes", "delivery_city", "TEXT");
ensureColumn("quotes", "delivery_contact", "TEXT");
ensureColumn("quotes", "delivery_phone", "TEXT");
ensureColumn("quotes", "delivery_notes", "TEXT");

function getSetting(key) {
  const row = db.get("SELECT value FROM settings WHERE key = ?", [key]);
  if (!row) return DEFAULTS[key];
  try {
    return JSON.parse(row.value);
  } catch {
    return DEFAULTS[key];
  }
}

function setSetting(key, value) {
  db.run(
    `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP`,
    [key, JSON.stringify(value)]
  );
}

function seedSettings() {
  for (const [key, value] of Object.entries(DEFAULTS)) {
    if (!db.get("SELECT 1 FROM settings WHERE key = ?", [key])) setSetting(key, value);
  }
}

seedSettings();

module.exports = { db, getSetting, setSetting, DB_PATH };
