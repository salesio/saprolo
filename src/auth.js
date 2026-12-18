const crypto = require("crypto");
const { db } = require("./db");

const SESSION_COOKIE = "sap_session";
const CSRF_COOKIE = "sap_csrf";
const SESSION_HOURS = 8;
const SCRYPT_KEYLEN = 64;
const ROLES = ["admin", "sales", "operations", "warehouse", "readonly"];

function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const derived = crypto.scryptSync(String(password), salt, SCRYPT_KEYLEN).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

function verifyPassword(password, stored) {
  const [scheme, salt, expected] = String(stored || "").split("$");
  if (scheme !== "scrypt" || !salt || !expected) return false;
  const actual = crypto.scryptSync(String(password), salt, SCRYPT_KEYLEN).toString("hex");
  const a = Buffer.from(actual, "hex");
  const b = Buffer.from(expected, "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function createSession(userId) {
  const token = crypto.randomBytes(32).toString("hex");
  const id = crypto.createHash("sha256").update(token).digest("hex");
  const csrfToken = crypto.randomBytes(24).toString("hex");
  const expiresAt = Date.now() + SESSION_HOURS * 60 * 60 * 1000;
  db.run("INSERT INTO sessions (id, user_id, expires_at, csrf_token) VALUES (?, ?, ?, ?)", [id, userId, expiresAt, csrfToken]);
  db.run("DELETE FROM sessions WHERE expires_at < ?", [Date.now()]);
  return { token, csrfToken, expiresAt };
}

function getUserFromRequest(req) {
  const raw = req.cookies?.[SESSION_COOKIE];
  if (!raw) return null;
  const id = crypto.createHash("sha256").update(raw).digest("hex");
  const row = db.get(
    `SELECT u.id, u.email, u.name, u.role, s.expires_at
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.id = ? AND s.expires_at > ? AND u.active = 1`,
    [id, Date.now()]
  );
  return row || null;
}

function destroySession(req) {
  const raw = req.cookies?.[SESSION_COOKIE];
  if (!raw) return;
  const id = crypto.createHash("sha256").update(raw).digest("hex");
  db.run("DELETE FROM sessions WHERE id = ?", [id]);
}

function requireAuth(req, res, next) {
  const user = getUserFromRequest(req);
  if (!user) return res.status(401).json({ error: "Authentication required." });
  req.user = user;
  next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    const user = getUserFromRequest(req);
    if (!user) return res.status(401).json({ error: "Authentication required." });
    if (user.role !== "admin" && !roles.includes(user.role)) {
      return res.status(403).json({ error: "You do not have permission to do that." });
    }
    req.user = user;
    next();
  };
}

function cookieOptions(overrides = {}) {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_HOURS * 60 * 60 * 1000,
    path: "/",
    ...overrides
  };
}

// Double-submit CSRF check for cookie-authenticated admin writes.
function csrfProtection(req, res, next) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  if (req.path === "/login") return next();
  const cookie = req.cookies?.[CSRF_COOKIE] || "";
  const header = req.get("X-CSRF-Token") || "";
  const a = Buffer.from(cookie);
  const b = Buffer.from(header);
  if (!a.length || a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(403).json({ error: "Invalid or missing CSRF token. Refresh the page and try again." });
  }
  next();
}

module.exports = {
  SESSION_COOKIE,
  CSRF_COOKIE,
  ROLES,
  hashPassword,
  verifyPassword,
  createSession,
  getUserFromRequest,
  destroySession,
  requireAuth,
  requireRole,
  csrfProtection,
  cookieOptions
};
