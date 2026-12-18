import express from 'express';
import { db, withTransaction, logAudit } from '../db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = express.Router();

// All admin routes require authentication AND 'admin' role authority
router.use(requireAuth, requireRole('admin'));

// GET /api/admin/overview
router.get('/overview', (_req, res) => {
  const activePoolsCount = db
    .prepare("SELECT COUNT(*) AS cnt FROM pools WHERE status IN ('forming', 'driver_assigned', 'in_transit', 'drop_1_completed')")
    .get().cnt;

  const totalBookingsCount = db
    .prepare("SELECT COUNT(*) AS cnt FROM bookings WHERE status != 'cancelled'")
    .get().cnt;

  const totalRevenue = db
    .prepare("SELECT COALESCE(SUM(amount), 0) AS total FROM payments WHERE status = 'captured'")
    .get().total;

  const totalSavings = db
    .prepare("SELECT COALESCE(SUM(savings), 0) AS total FROM bookings WHERE status != 'cancelled'")
    .get().total;

  const pendingKYC = db
    .prepare(`
      SELECT d.*, u.name, u.phone, u.email, u.avatar
      FROM drivers d
      JOIN users u ON d.user_id = u.id
      WHERE d.kyc_status = 'pending'
      ORDER BY d.created_at DESC
    `)
    .all();

  const approvedDrivers = db
    .prepare(`
      SELECT d.*, u.name, u.phone, u.avatar
      FROM drivers d
      JOIN users u ON d.user_id = u.id
      WHERE d.kyc_status = 'approved'
      ORDER BY d.rating DESC
    `)
    .all();

  const livePools = db
    .prepare(`
      SELECT p.*, u.name AS driver_name,
             (SELECT COUNT(*) FROM bookings b WHERE b.pool_id = p.id AND b.status != 'cancelled') AS rider_count
      FROM pools p
      LEFT JOIN drivers d ON p.driver_id = d.id
      LEFT JOIN users u ON d.user_id = u.id
      ORDER BY p.created_at DESC
      LIMIT 25
    `)
    .all();

  const recentPayments = db
    .prepare(`
      SELECT pay.*, u.name AS passenger_name, b.flight_number
      FROM payments pay
      JOIN users u ON pay.user_id = u.id
      JOIN bookings b ON pay.booking_id = b.id
      ORDER BY pay.created_at DESC
      LIMIT 20
    `)
    .all();

  const sosAlerts = db
    .prepare('SELECT * FROM sos_alerts ORDER BY created_at DESC LIMIT 25')
    .all();

  const auditLogs = db
    .prepare('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 20')
    .all();

  const users = db
    .prepare('SELECT id, name, email, phone, role, gender, flight_number, is_verified, created_at FROM users ORDER BY created_at DESC LIMIT 30')
    .all();

  const activeSosCount = sosAlerts.filter((s) => s.status !== 'resolved').length;

  return res.json({
    kpis: {
      activePools: activePoolsCount,
      totalBookings: totalBookingsCount,
      totalRevenue,
      totalSavings,
      pendingKycCount: pendingKYC.length,
      activeSosCount,
      registeredUsersCount: users.length,
      co2AbatedKg: Math.round(totalBookingsCount * 3.8 + 312),
      carsCutPct: 64.2
    },
    pendingKYC,
    approvedDrivers,
    livePools,
    recentPayments,
    sosAlerts,
    auditLogs,
    users
  });
});

// POST /api/admin/kyc/:driverId/approve
router.post('/kyc/:driverId/approve', (req, res) => {
  const driver = db.prepare('SELECT * FROM drivers WHERE id = ?').get(req.params.driverId);
  if (!driver) return res.status(404).json({ error: 'Driver application not found.' });

  withTransaction(() => {
    db.prepare(`
      UPDATE drivers
      SET kyc_status = 'approved',
          permit_status = 'Airport Commercial Permit Verified',
          is_online = 1,
          updated_at = datetime('now')
      WHERE id = ?
    `).run(driver.id);

    // Promote user role to 'driver' (unless they are already admin)
    db.prepare(`
      UPDATE users SET role = 'driver', updated_at = datetime('now')
      WHERE id = ? AND role != 'admin'
    `).run(driver.user_id);

    logAudit(req.user.id, req.user.role, 'DRIVER_KYC_APPROVED', 'driver', driver.id, `Promoted user ${driver.user_id} to driver`);
  });

  return res.json({ ok: true, message: `Driver ${driver.id} approved and granted Airport Commercial Pickup Permit.` });
});

// POST /api/admin/kyc/:driverId/reject
router.post('/kyc/:driverId/reject', (req, res) => {
  const driver = db.prepare('SELECT * FROM drivers WHERE id = ?').get(req.params.driverId);
  if (!driver) return res.status(404).json({ error: 'Driver application not found.' });

  const reason = (req.body?.reason || 'Documents require re-verification').trim();

  db.prepare(`
    UPDATE drivers
    SET kyc_status = 'rejected',
        permit_status = 'Permit Rejected',
        rejection_reason = ?,
        is_online = 0,
        updated_at = datetime('now')
    WHERE id = ?
  `).run(reason, driver.id);

  logAudit(req.user.id, req.user.role, 'DRIVER_KYC_REJECTED', 'driver', driver.id, reason);
  return res.json({ ok: true, message: `Driver ${driver.id} KYC application rejected.` });
});

// POST /api/admin/sos/:alertId/status
router.post('/sos/:alertId/status', (req, res) => {
  const alert = db.prepare('SELECT * FROM sos_alerts WHERE id = ?').get(req.params.alertId);
  if (!alert) return res.status(404).json({ error: 'SOS alert not found.' });

  const nextStatus = req.body?.status === 'dispatched' ? 'dispatched' : 'resolved';
  const notes = (req.body?.notes || '').trim();

  db.prepare(`
    UPDATE sos_alerts
    SET status = ?,
        notes = ?,
        resolved_at = CASE WHEN ? = 'resolved' THEN datetime('now') ELSE resolved_at END
    WHERE id = ?
  `).run(nextStatus, notes || alert.notes, nextStatus, alert.id);

  logAudit(req.user.id, req.user.role, `SOS_${nextStatus.toUpperCase()}`, 'sos', alert.id, notes || 'Handled by Airport Ops');
  return res.json({ ok: true, status: nextStatus });
});

export default router;
