#!/usr/bin/env node
// Creates a consistent SQLite backup using VACUUM INTO.
// Usage: npm run backup   (honours DATA_DIR / DB_PATH / BACKUP_DIR)
const fs = require("fs");
const path = require("path");
const { db, DB_PATH } = require("../src/db");

const backupDir = process.env.BACKUP_DIR || path.join(path.dirname(DB_PATH), "backups");
fs.mkdirSync(backupDir, { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const target = path.join(backupDir, `saprolo-${stamp}.sqlite`);
db.exec(`VACUUM INTO '${target.replaceAll("'", "''")}'`);
console.log(`Backup written to ${target}`);
// VACUUM INTO has flushed the file; exit immediately so an open WAL handle
// cannot keep the one-shot script alive.
process.exit(0);
