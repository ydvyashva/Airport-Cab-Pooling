import express from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { db, withTransaction, logAudit } from '../db.js';
import {
  sanitizeUser,
  createSessionForUser,
  setAuthCookie,
  clearAuthCookie,
  requireAuth,
  resolveUserFromRequest
} from '../middleware/auth.js';

const router = express.Router();

function getDriverProfileForUser(userId) {
  return db.prepare('SELECT * FROM drivers WHERE user_id = ?').get(userId) || null;
}

function hashCode(code) {
  return crypto.createHash('sha256').update(String(code || '').trim()).digest('hex');
}

function safeEqualHex(a, b) {
  const bufA = Buffer.from(String(a || ''), 'utf8');
  const bufB = Buffer.from(String(b || ''), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

// POST /api/auth/register
router.post('/register', (req, res) => {
  try {
    const {
      name,
      email,
      phone,
      password,
      gender = 'Prefer not to say',
      flightNumber = '6E 204',
      pnr = '',
      accountType = 'passenger',
      driverDetails = null
    } = req.body || {};

    if (!name || name.trim().length < 2) {
      return res.status(400).json({ error: 'Full name must be at least 2 characters.' });
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (!phone || phone.replace(/\D/g, '').length < 10) {
      return res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
    }
    if (!password || password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();

    const existing = db.prepare('SELECT id FROM users WHERE lower(email) = ? OR phone = ?').get(cleanEmail, cleanPhone);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email or mobile number already exists.' });
    }

    if (accountType === 'driver' && driverDetails) {
      if (!driverDetails.vehicleModel || !driverDetails.vehicleNumber || !driverDetails.licenseNumber) {
        return res.status(400).json({ error: 'Driver registration requires vehicle model, plate number, and DL number.' });
      }
      const plateExists = db
        .prepare('SELECT id FROM drivers WHERE vehicle_number = ?')
        .get(driverDetails.vehicleNumber.trim().toUpperCase());
      if (plateExists) {
        return res.status(409).json({ error: 'This vehicle registration number is already registered.' });
      }
    }

    const userId = `USR-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    const passwordHash = bcrypt.hashSync(password, 10);
    const avatar =
      gender === 'Female'
        ? 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80'
        : 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80';

    withTransaction(() => {
      db.prepare(`
        INSERT INTO users (id, name, email, phone, password_hash, role, gender, avatar, flight_number, pnr, is_verified)
        VALUES (?, ?, ?, ?, ?, 'passenger', ?, ?, ?, ?, 1)
      `).run(userId, name.trim(), cleanEmail, cleanPhone, passwordHash, gender, avatar, flightNumber.trim() || '6E 204', pnr.trim().toUpperCase());

      if (accountType === 'driver' && driverDetails?.vehicleModel && driverDetails?.vehicleNumber && driverDetails?.licenseNumber) {
        const driverId = `DRV-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
        db.prepare(`
          INSERT INTO drivers (id, user_id, vehicle_make, vehicle_model, vehicle_number, vehicle_color, category, seats_available, license_number, permit_status, kyc_status, airport_code, terminal)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Commercial Permit Verification Pending', 'pending', ?, ?)
        `).run(
          driverId,
          userId,
          (driverDetails.vehicleMake || 'Maruti Suzuki').trim(),
          driverDetails.vehicleModel.trim(),
          driverDetails.vehicleNumber.trim().toUpperCase(),
          (driverDetails.vehicleColor || 'Silver Metallic').trim(),
          driverDetails.category || 'SkyPool XL / Prime',
          Number(driverDetails.seatsAvailable) || 4,
          driverDetails.licenseNumber.trim().toUpperCase(),
          driverDetails.airportCode || 'BOM',
          driverDetails.terminal || 'T2'
        );
        logAudit(userId, 'passenger', 'DRIVER_KYC_SUBMITTED', 'driver', driverId, `${driverDetails.vehicleModel} (${driverDetails.vehicleNumber})`);
      }

      logAudit(userId, 'passenger', 'USER_REGISTERED', 'user', userId, `Registered via ${cleanEmail}`);
    });

    const createdUser = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
    const { token } = createSessionForUser(createdUser, req);
    setAuthCookie(res, token, req);

    return res.status(201).json({
      user: sanitizeUser(createdUser),
      driverProfile: getDriverProfileForUser(userId)
    });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
});

// POST /api/auth/login
router.post('/login', (req, res) => {
  try {
    const { identifier, password } = req.body || {};
    if (!identifier || !password) {
      return res.status(400).json({ error: 'Email/phone and password are required.' });
    }

    const cleanId = identifier.trim();
    const userRow = db
      .prepare('SELECT * FROM users WHERE lower(email) = ? OR phone = ?')
      .get(cleanId.toLowerCase(), cleanId);

    if (!userRow || !bcrypt.compareSync(password, userRow.password_hash)) {
      return res.status(401).json({ error: 'Invalid credentials. Please check your email/phone and password.' });
    }

    const { token } = createSessionForUser(userRow, req);
    setAuthCookie(res, token, req);
    logAudit(userRow.id, userRow.role, 'USER_LOGIN', 'user', userRow.id, 'Authenticated session issued');

    return res.json({
      user: sanitizeUser(userRow),
      driverProfile: getDriverProfileForUser(userRow.id)
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Login failed. Please try again.' });
  }
});

// POST /api/auth/logout
router.post('/logout', (req, res) => {
  const resolved = resolveUserFromRequest(req);
  if (resolved) {
    db.prepare(`UPDATE sessions SET revoked_at = datetime('now') WHERE token_jti = ?`).run(resolved.jti);
    logAudit(resolved.user.id, resolved.user.role, 'USER_LOGOUT', 'session', resolved.jti, 'Session revoked');
  }
  clearAuthCookie(res, req);
  return res.json({ ok: true });
});

// GET /api/auth/me
router.get('/me', (req, res) => {
  const resolved = resolveUserFromRequest(req);
  if (!resolved) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  return res.json({
    user: sanitizeUser(resolved.user),
    driverProfile: getDriverProfileForUser(resolved.user.id)
  });
});

// PATCH /api/auth/profile
router.patch('/profile', requireAuth, (req, res) => {
  try {
    const {
      name,
      gender,
      flightNumber,
      pnr,
      emergencyContactName,
      emergencyContactPhone
    } = req.body || {};

    const current = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
    if (!current) {
      return res.status(404).json({ error: 'User not found.' });
    }

    db.prepare(`
      UPDATE users
      SET name = ?,
          gender = ?,
          flight_number = ?,
          pnr = ?,
          emergency_contact_name = ?,
          emergency_contact_phone = ?,
          updated_at = datetime('now')
      WHERE id = ?
    `).run(
      name !== undefined && name.trim().length >= 2 ? name.trim() : current.name,
      gender !== undefined ? gender : current.gender,
      flightNumber !== undefined ? flightNumber.trim() : current.flight_number,
      pnr !== undefined ? pnr.trim().toUpperCase() : current.pnr,
      emergencyContactName !== undefined ? emergencyContactName.trim() : current.emergency_contact_name,
      emergencyContactPhone !== undefined ? emergencyContactPhone.trim() : current.emergency_contact_phone,
      req.user.id
    );

    const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
    logAudit(req.user.id, req.user.role, 'PROFILE_UPDATED', 'user', req.user.id, 'Profile settings updated');

    return res.json({
      user: sanitizeUser(updated),
      driverProfile: getDriverProfileForUser(req.user.id)
    });
  } catch (err) {
    console.error('Profile update error:', err);
    return res.status(500).json({ error: 'Failed to update profile.' });
  }
});

// POST /api/auth/change-password
router.post('/change-password', requireAuth, (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (!currentPassword || !newPassword || newPassword.length < 6) {
      return res.status(400).json({ error: 'Current password and new password (min 6 chars) are required.' });
    }

    const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
    if (!bcrypt.compareSync(currentPassword, userRow.password_hash)) {
      return res.status(400).json({ error: 'Current password is incorrect.' });
    }

    const newHash = bcrypt.hashSync(newPassword, 10);
    db.prepare(`UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?`).run(newHash, req.user.id);
    logAudit(req.user.id, req.user.role, 'PASSWORD_CHANGED', 'user', req.user.id, 'Password updated');

    return res.json({ ok: true, message: 'Password updated successfully.' });
  } catch (err) {
    console.error('Change password error:', err);
    return res.status(500).json({ error: 'Could not change password.' });
  }
});

// POST /api/auth/forgot-password
router.post('/forgot-password', (req, res) => {
  try {
    const { identifier } = req.body || {};
    if (!identifier || !identifier.trim()) {
      return res.status(400).json({ error: 'Please enter your registered email or mobile number.' });
    }

    const cleanId = identifier.trim();
    const userRow = db
      .prepare('SELECT * FROM users WHERE lower(email) = ? OR phone = ?')
      .get(cleanId.toLowerCase(), cleanId);

    if (!userRow) {
      return res.status(404).json({ error: 'No account found matching that email or mobile number.' });
    }

    const otp = String(crypto.randomInt(100000, 999999));
    const codeId = `OTP-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

    withTransaction(() => {
      db.prepare(`
        UPDATE verification_codes SET consumed_at = datetime('now')
        WHERE user_id = ? AND purpose = 'password_reset' AND consumed_at IS NULL
      `).run(userRow.id);

      db.prepare(`
        INSERT INTO verification_codes (id, user_id, identifier, code_hash, purpose, expires_at)
        VALUES (?, ?, ?, ?, 'password_reset', ?)
      `).run(codeId, userRow.id, userRow.email, hashCode(otp), expiresAt);

      logAudit(userRow.id, userRow.role, 'PASSWORD_RESET_REQUESTED', 'user', userRow.id, `Reset code issued to ${userRow.email}`);
    });

    const maskedEmail = userRow.email.replace(/(^.{2}).*(@.*$)/, '$1***$2');
    return res.json({
      ok: true,
      maskedTarget: maskedEmail,
      expiresInMinutes: 10,
      ...(process.env.SMTP_HOST ? {} : { verificationPreview: otp })
    });
  } catch (err) {
    console.error('Forgot password error:', err);
    return res.status(500).json({ error: 'Failed to generate password reset code.' });
  }
});

// POST /api/auth/reset-password
router.post('/reset-password', (req, res) => {
  try {
    const { identifier, code, newPassword } = req.body || {};
    if (!identifier || !code || !newPassword || newPassword.length < 6) {
      return res.status(400).json({ error: 'Account identifier, 6-digit code, and new password (min 6 chars) are required.' });
    }

    const cleanId = identifier.trim();
    const userRow = db
      .prepare('SELECT * FROM users WHERE lower(email) = ? OR phone = ?')
      .get(cleanId.toLowerCase(), cleanId);

    if (!userRow) {
      return res.status(404).json({ error: 'Account not found.' });
    }

    const record = db
      .prepare(`
        SELECT * FROM verification_codes
        WHERE user_id = ? AND purpose = 'password_reset' AND consumed_at IS NULL
        ORDER BY created_at DESC LIMIT 1
      `)
      .get(userRow.id);

    if (!record) {
      return res.status(400).json({ error: 'No active reset request found. Please request a new code.' });
    }
    if (new Date(record.expires_at).getTime() < Date.now()) {
      return res.status(400).json({ error: 'Verification code has expired. Please request a new one.' });
    }
    if (record.attempts >= 5) {
      return res.status(429).json({ error: 'Too many invalid attempts. Please request a new reset code.' });
    }

    if (!safeEqualHex(hashCode(code), record.code_hash)) {
      db.prepare('UPDATE verification_codes SET attempts = attempts + 1 WHERE id = ?').run(record.id);
      return res.status(401).json({ error: 'Invalid 6-digit verification code.' });
    }

    const newHash = bcrypt.hashSync(newPassword, 10);
    withTransaction(() => {
      db.prepare(`UPDATE verification_codes SET consumed_at = datetime('now') WHERE id = ?`).run(record.id);
      db.prepare(`UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?`).run(newHash, userRow.id);
      db.prepare(`UPDATE sessions SET revoked_at = datetime('now') WHERE user_id = ? AND revoked_at IS NULL`).run(userRow.id);
      logAudit(userRow.id, userRow.role, 'PASSWORD_RESET_COMPLETED', 'user', userRow.id, 'Password reset via OTP; active sessions revoked');
    });

    return res.json({ ok: true, message: 'Password has been reset. You can now sign in with your new password.' });
  } catch (err) {
    console.error('Reset password error:', err);
    return res.status(500).json({ error: 'Could not reset password.' });
  }
});

// GET /api/auth/sessions
router.get('/sessions', requireAuth, (req, res) => {
  const rows = db
    .prepare(`
      SELECT id, user_agent, ip_address, last_active_at, expires_at, created_at
      FROM sessions
      WHERE user_id = ? AND revoked_at IS NULL AND datetime(expires_at) > datetime('now')
      ORDER BY last_active_at DESC
    `)
    .all(req.user.id);

  return res.json({
    sessions: rows.map((s) => ({
      id: s.id,
      userAgent: s.user_agent || 'Web Browser',
      ipAddress: s.ip_address || 'Local',
      lastActiveAt: s.last_active_at || s.created_at,
      expiresAt: s.expires_at,
      createdAt: s.created_at,
      isCurrent: s.id === req.sessionId
    }))
  });
});

// DELETE /api/auth/sessions/:sessionId
router.delete('/sessions/:sessionId', requireAuth, (req, res) => {
  const target = db.prepare('SELECT * FROM sessions WHERE id = ? AND user_id = ?').get(req.params.sessionId, req.user.id);
  if (!target) {
    return res.status(404).json({ error: 'Session not found.' });
  }
  db.prepare(`UPDATE sessions SET revoked_at = datetime('now') WHERE id = ?`).run(target.id);
  logAudit(req.user.id, req.user.role, 'SESSION_REVOKED', 'session', target.id, 'Device session revoked by user');

  if (target.id === req.sessionId) {
    clearAuthCookie(res, req);
  }
  return res.json({ ok: true, revokedCurrent: target.id === req.sessionId });
});

// POST /api/auth/logout-all
router.post('/logout-all', requireAuth, (req, res) => {
  const keepCurrent = req.body?.keepCurrent !== false;
  if (keepCurrent) {
    db.prepare(`
      UPDATE sessions SET revoked_at = datetime('now')
      WHERE user_id = ? AND id != ? AND revoked_at IS NULL
    `).run(req.user.id, req.sessionId);
    logAudit(req.user.id, req.user.role, 'SESSIONS_REVOKED_OTHERS', 'user', req.user.id, 'Signed out all other devices');
    return res.json({ ok: true, message: 'All other active sessions signed out.' });
  }

  db.prepare(`UPDATE sessions SET revoked_at = datetime('now') WHERE user_id = ? AND revoked_at IS NULL`).run(req.user.id);
  clearAuthCookie(res, req);
  logAudit(req.user.id, req.user.role, 'SESSIONS_REVOKED_ALL', 'user', req.user.id, 'Signed out all devices');
  return res.json({ ok: true, message: 'Signed out from all devices.' });
});

// GET /api/auth/activity
router.get('/activity', requireAuth, (req, res) => {
  const logs = db
    .prepare(`
      SELECT id, action, target_type, target_id, details, created_at
      FROM audit_logs
      WHERE actor_id = ?
      ORDER BY created_at DESC
      LIMIT 20
    `)
    .all(req.user.id);

  return res.json({ activity: logs });
});

export default router;
