// All Express middleware in one place:
// passwords & tokens, login check, role check, validation, sanitizing, logging, errors.
import crypto from 'node:crypto';
import { findById } from './db.js';

const SECRET = process.env.TOKEN_SECRET || 'dev-only-secret-change-me';
const TOKEN_HOURS = Number(process.env.TOKEN_TTL_HOURS) || 12;
const revoked = new Set(); // tokens of users who logged out

// ---------- Error helper ----------
// throw fail(404, 'Doctor not found') inside any route
export function fail(status, message, errors) {
  return Object.assign(new Error(message), { status, errors });
}

// ---------- Passwords (scrypt + random salt) ----------
export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  return `${salt}:${crypto.scryptSync(password, salt, 32).toString('hex')}`;
}

export function checkPassword(password, stored = '') {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const attempt = crypto.scryptSync(password, salt, 32);
  return crypto.timingSafeEqual(attempt, Buffer.from(hash, 'hex'));
}

// ---------- Tokens: base64(payload).signature ----------
const sign = (text) => crypto.createHmac('sha256', SECRET).update(text).digest('base64url');

export function createToken(user) {
  const payload = Buffer.from(JSON.stringify({ id: user.id, role: user.role, exp: Date.now() + TOKEN_HOURS * 3600000 })).toString('base64url');
  return `${payload}.${sign(payload)}`;
}

function readToken(token) {
  if (!token || revoked.has(token)) return null;
  const [payload, signature] = token.split('.');
  if (!payload || signature !== sign(payload)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString());
    return data.exp > Date.now() ? data : null;
  } catch {
    return null;
  }
}

export const revokeToken = (token) => revoked.add(token);

// ---------- Login check ----------
export function auth(req, res, next) {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  const data = readToken(token);
  const user = data && findById('users', data.id);
  if (!user || user.status !== 'active') return next(fail(401, 'Your session has expired. Please log in again.'));
  req.user = user;
  req.token = token;
  next();
}

// ---------- Role check: allow('admin') or allow('doctor', 'admin') ----------
export const allow = (...roles) => (req, res, next) =>
  (roles.includes(req.user.role) ? next() : next(fail(403, `Only ${roles.join(' / ')} can do this`)));

// ---------- Validation ----------
// Rules are short strings, e.g. validate({ email: 'required|email', reason: 'required|min:5|max:300' })
const CHECKS = {
  required: (v) => (v === undefined || v === null || String(v).trim() === '' ? 'is required' : ''),
  email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'must be a valid email'),
  phone: (v) => (/^[0-9+\-\s]{10,15}$/.test(v) ? '' : 'must be a valid phone number (10–15 digits)'),
  password: (v) => (/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/.test(v) ? '' : 'needs 8+ characters with upper case, lower case, a number and a symbol'),
  date: (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? '' : 'must be a date (YYYY-MM-DD)'),
  time: (v) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? '' : 'must be a time (HH:MM)'),
  number: (v) => (Number.isNaN(Number(v)) ? 'must be a number' : ''),
  min: (v, n) => (String(v).length >= Number(n) ? '' : `must be at least ${n} characters`),
  max: (v, n) => (String(v).length <= Number(n) ? '' : `must be at most ${n} characters`),
  range: (v, arg) => { const [a, b] = arg.split(',').map(Number); return Number(v) >= a && Number(v) <= b ? '' : `must be between ${a} and ${b}`; },
  in: (v, arg) => (arg.split(',').includes(String(v)) ? '' : `must be one of: ${arg}`),
  same: (v, field, body) => (v === body[field] ? '' : 'does not match'),
  accepted: (v) => (v === true ? '' : 'must be accepted'),
};

// "confirmPassword" → "Confirm password"
const label = (field) => field.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase()).replace(/ ([A-Z])/g, (m) => m.toLowerCase());

export const validate = (rules) => (req, res, next) => {
  const errors = {};
  for (const [field, ruleText] of Object.entries(rules)) {
    const value = req.body[field];
    const empty = value === undefined || value === null || value === '';
    for (const rule of ruleText.split('|')) {
      const [name, arg] = rule.split(':');
      if (empty && name !== 'required' && name !== 'accepted') continue; // optional field left empty
      const problem = CHECKS[name](value, arg, req.body);
      if (problem) { errors[field] = `${label(field)} ${problem}`; break; }
    }
  }
  return Object.keys(errors).length ? next(fail(400, 'Please fix the highlighted fields', errors)) : next();
};

// ---------- Sanitize: trim text and strip HTML tags from every string in the body ----------
function clean(value) {
  if (typeof value === 'string') return value.replace(/<[^>]*>/g, '').replace(/[<>]/g, '').trim();
  if (Array.isArray(value)) return value.map(clean);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).filter(([k]) => k !== '__proto__' && k !== 'constructor').map(([k, v]) => [k, clean(v)]));
  }
  return value;
}
export function sanitize(req, res, next) {
  if (req.body) req.body = clean(req.body);
  next();
}

// ---------- Logger: method, path, status, time (never bodies or medical data) ----------
export function logger(req, res, next) {
  const start = Date.now();
  res.on('finish', () => {
    if (process.env.NODE_ENV !== 'test') console.log(`[api] ${req.method} ${req.path} → ${res.statusCode} (${Date.now() - start} ms)`);
  });
  next();
}

// ---------- 404 + error handler (must be added last) ----------
export const notFound = (req, res) => res.status(404).json({ success: false, message: `Route ${req.method} ${req.path} not found` });

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ success: false, message: 'Body is not valid JSON' });
  const status = err.status || 500;
  if (status === 500) console.error('[error]', err.message);
  res.status(status).json({
    success: false,
    message: status === 500 ? 'Something went wrong on the server' : err.message,
    ...(err.errors && { errors: err.errors }),
  });
}
