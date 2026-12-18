import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import { db } from '../db.js';

export const COOKIE_NAME = 'skypool_session';
const JWT_SECRET = process.env.JWT_SECRET || 'skypool_prod_jwt_secret_change_in_production_2026_94d1ca24';
const TOKEN_TTL_DAYS = 7;

export function sanitizeUser(userRow) {
  if (!userRow) return null;
  return {
    id: userRow.id,
    name: userRow.name,
    email: userRow.email,
    phone: userRow.phone,
    role: userRow.role,
    gender: userRow.gender,
    avatar: userRow.avatar,
    flightNumber: userRow.flight_number,
    pnr: userRow.pnr,
    emergencyContactName: userRow.emergency_contact_name || '',
    emergencyContactPhone: userRow.emergency_contact_phone || '',
    isVerified: Boolean(userRow.is_verified),
    createdAt: userRow.created_at
  };
}

export function createSessionForUser(userRow, req) {
  const jti = crypto.randomUUID();
  const sessionId = `SES-${crypto.randomUUID().slice(0, 12).toUpperCase()}`;
  const expiresAt = new Date(Date.now() + TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000).toISOString();

  db.prepare(`
    INSERT INTO sessions (id, user_id, token_jti, user_agent, ip_address, last_active_at, expires_at)
    VALUES (?, ?, ?, ?, ?, datetime('now'), ?)
  `).run(
    sessionId,
    userRow.id,
    jti,
    (req.headers['user-agent'] || '').slice(0, 200),
    req.ip || '',
    expiresAt
  );

  const token = jwt.sign(
    { sub: userRow.id, role: userRow.role, jti },
    JWT_SECRET,
    { expiresIn: `${TOKEN_TTL_DAYS}d` }
  );

  return { token, jti, sessionId, expiresAt };
}

function isHttpsRequest(req) {
  if (!req) return false;
  return Boolean(req.secure || req.headers['x-forwarded-proto'] === 'https');
}

export function setAuthCookie(res, token, req = null) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttpsRequest(req),
    maxAge: TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000,
    path: '/'
  });
}

export function clearAuthCookie(res, req = null) {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttpsRequest(req),
    path: '/'
  });
}

function extractToken(req) {
  if (req.cookies && req.cookies[COOKIE_NAME]) {
    return req.cookies[COOKIE_NAME];
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

export function resolveUserFromRequest(req) {
  const token = extractToken(req);
  if (!token) return null;

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const session = db.prepare(`
      SELECT * FROM sessions WHERE token_jti = ? AND revoked_at IS NULL
    `).get(payload.jti);

    if (!session) return null;
    if (new Date(session.expires_at).getTime() < Date.now()) return null;

    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(payload.sub);
    if (!user) return null;

    db.prepare(`UPDATE sessions SET last_active_at = datetime('now') WHERE id = ?`).run(session.id);

    return { user, jti: payload.jti, sessionId: session.id };
  } catch {
    return null;
  }
}

export function requireAuth(req, res, next) {
  const resolved = resolveUserFromRequest(req);
  if (!resolved) {
    return res.status(401).json({
      error: 'Authentication required. Please sign in to continue.'
    });
  }
  req.user = sanitizeUser(resolved.user);
  req.sessionJti = resolved.jti;
  req.sessionId = resolved.sessionId;
  next();
}

export function optionalAuth(req, _res, next) {
  const resolved = resolveUserFromRequest(req);
  if (resolved) {
    req.user = sanitizeUser(resolved.user);
    req.sessionJti = resolved.jti;
    req.sessionId = resolved.sessionId;
  } else {
    req.user = null;
  }
  next();
}

export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        error: 'Authentication required.'
      });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Access denied. Required authority: ${allowedRoles.join(' or ')}.`,
        requiredRoles: allowedRoles,
        currentRole: req.user.role
      });
    }
    next();
  };
}
