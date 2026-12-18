import express from 'express';
import crypto from 'node:crypto';
import { db, withTransaction, logAudit } from '../db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = express.Router();

function resolveDriverForRequest(req) {
  const own = db.prepare('SELECT * FROM drivers WHERE user_id = ?').get(req.user.id);
  if (own) return own;
  if (req.user.role === 'admin') {
    return db.prepare("SELECT * FROM drivers WHERE kyc_status = 'approved' ORDER BY id ASC LIMIT 1").get();
  }
  return null;
}

// POST /api/driver/apply - Any authenticated user can submit Driver KYC application
router.post('/apply', requireAuth, (req, res) => {
  try {
    const {
      vehicleMake = 'Maruti Suzuki',
      vehicleModel,
      vehicleNumber,
      vehicleColor = 'Silver Metallic',
      category = 'SkyPool XL / Prime',
      seatsAvailable = 4,
      licenseNumber,
      airportCode = 'BOM',
      terminal = 'T2'
    } = req.body || {};

    if (!vehicleModel || !vehicleNumber || !licenseNumber) {
      return res.status(400).json({ error: 'Vehicle model, registration number, and commercial DL number are required.' });
    }

    const existing = db.prepare('SELECT * FROM drivers WHERE user_id = ?').get(req.user.id);
    if (existing) {
      if (existing.kyc_status === 'approved') {
        return res.status(409).json({ error: 'You are already an approved SkyPool driver.' });
      }
      // Update existing rejected or pending application
      db.prepare(`
        UPDATE drivers
        SET vehicle_make = ?, vehicle_model = ?, vehicle_number = ?, vehicle_color = ?,
            category = ?, seats_available = ?, license_number = ?, airport_code = ?, terminal = ?,
            kyc_status = 'pending', permit_status = 'Commercial Permit Verification Pending',
            rejection_reason = '', updated_at = datetime('now')
        WHERE id = ?
      `).run(
        vehicleMake.trim(),
        vehicleModel.trim(),
        vehicleNumber.trim().toUpperCase(),
        vehicleColor.trim(),
        category,
        Number(seatsAvailable) || 4,
        licenseNumber.trim().toUpperCase(),
        airportCode,
        terminal,
        existing.id
      );

      logAudit(req.user.id, req.user.role, 'DRIVER_KYC_RESUBMITTED', 'driver', existing.id, vehicleNumber.trim().toUpperCase());
      const updated = db.prepare('SELECT * FROM drivers WHERE id = ?').get(existing.id);
      return res.json({ driverProfile: updated, message: 'Driver KYC application re-submitted for Airport Ops approval.' });
    }

    const plateExists = db.prepare('SELECT id FROM drivers WHERE vehicle_number = ?').get(vehicleNumber.trim().toUpperCase());
    if (plateExists) {
      return res.status(409).json({ error: 'This vehicle registration number is already registered.' });
    }

    const driverId = `DRV-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
    db.prepare(`
      INSERT INTO drivers (id, user_id, vehicle_make, vehicle_model, vehicle_number, vehicle_color, category, seats_available, license_number, permit_status, kyc_status, airport_code, terminal)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Commercial Permit Verification Pending', 'pending', ?, ?)
    `).run(
      driverId,
      req.user.id,
      vehicleMake.trim(),
      vehicleModel.trim(),
      vehicleNumber.trim().toUpperCase(),
      vehicleColor.trim(),
      category,
      Number(seatsAvailable) || 4,
      licenseNumber.trim().toUpperCase(),
      airportCode,
      terminal
    );

    logAudit(req.user.id, req.user.role, 'DRIVER_KYC_SUBMITTED', 'driver', driverId, `${vehicleModel} (${vehicleNumber})`);
    const created = db.prepare('SELECT * FROM drivers WHERE id = ?').get(driverId);

    return res.status(201).json({
      driverProfile: created,
      message: 'Driver KYC application submitted! Airport Operations will review your permit shortly.'
    });
  } catch (err) {
    console.error('Driver apply error:', err);
    return res.status(500).json({ error: 'Failed to submit driver application.' });
  }
});

// GET /api/driver/dashboard
router.get('/dashboard', requireAuth, requireRole('driver', 'admin'), (req, res) => {
  const driver = resolveDriverForRequest(req);
  if (!driver) {
    return res.status(404).json({ error: 'Driver profile not found.' });
  }

  const user = db.prepare('SELECT name, phone, avatar FROM users WHERE id = ?').get(driver.user_id);

  // Active pool assigned to this driver (prioritize active over completed)
  let pool = db
    .prepare(`
      SELECT * FROM pools
      WHERE driver_id = ? AND status IN ('driver_assigned', 'in_transit', 'drop_1_completed', 'forming')
      ORDER BY created_at DESC LIMIT 1
    `)
    .get(driver.id);

  if (!pool) {
    pool = db
      .prepare('SELECT * FROM pools WHERE driver_id = ? ORDER BY created_at DESC LIMIT 1')
      .get(driver.id);
  }

  const passengers = pool
    ? db
        .prepare(`
          SELECT b.id, b.user_id, b.destination_name, b.dest_lat, b.dest_lng, b.pool_fare, b.pnr, b.status, b.payment_status,
                 u.name, u.avatar
          FROM bookings b
          JOIN users u ON b.user_id = u.id
          WHERE b.pool_id = ? AND b.status != 'cancelled'
          ORDER BY b.created_at ASC
        `)
        .all(pool.id)
        .map((p, idx) => ({
          id: p.id,
          name: p.name,
          destination: p.destination_name,
          lat: p.dest_lat,
          lng: p.dest_lng,
          fare: p.pool_fare,
          seat: `S${idx + 1}`,
          pnr: p.pnr,
          paymentStatus: p.payment_status,
          avatar: p.avatar
        }))
    : [];

  return res.json({
    driver: {
      ...driver,
      name: user?.name || 'Verified Driver',
      phone: user?.phone || '',
      avatar: user?.avatar || '',
      isOnline: Boolean(driver.is_online)
    },
    activePool: pool
      ? {
          id: pool.id,
          flightNumber: pool.flight_number,
          airportCode: pool.airport_code,
          terminal: pool.terminal,
          pickupBay: pool.pickup_bay,
          vehicleNumber: pool.vehicle_number,
          vehicleModel: pool.vehicle_model,
          otp: pool.otp,
          status: pool.status,
          totalDistanceKm: pool.total_distance_km,
          etaMinutes: pool.eta_minutes,
          passengers
        }
      : null
  });
});

// POST /api/driver/status
router.post('/status', requireAuth, requireRole('driver', 'admin'), (req, res) => {
  const driver = resolveDriverForRequest(req);
  if (!driver) {
    return res.status(404).json({ error: 'Driver profile not found.' });
  }
  const nextOnline = req.body?.isOnline !== undefined ? (req.body.isOnline ? 1 : 0) : (driver.is_online ? 0 : 1);
  db.prepare(`UPDATE drivers SET is_online = ?, updated_at = datetime('now') WHERE id = ?`).run(nextOnline, driver.id);
  logAudit(req.user.id, req.user.role, 'DRIVER_STATUS_TOGGLED', 'driver', driver.id, `isOnline=${Boolean(nextOnline)}`);
  return res.json({ isOnline: Boolean(nextOnline) });
});

// POST /api/driver/pools/:poolId/verify-otp
router.post('/pools/:poolId/verify-otp', requireAuth, requireRole('driver', 'admin'), (req, res) => {
  const driver = resolveDriverForRequest(req);
  const pool = db.prepare('SELECT * FROM pools WHERE id = ?').get(req.params.poolId);
  if (!pool) return res.status(404).json({ error: 'Pool not found.' });
  if (req.user.role !== 'admin' && pool.driver_id !== driver?.id) {
    return res.status(403).json({ error: 'You are not assigned to this pool.' });
  }

  const enteredOtp = String(req.body?.otp || '').trim();
  if (!enteredOtp || enteredOtp !== pool.otp) {
    return res.status(400).json({ error: `Invalid boarding OTP. Ask passengers for their 4-digit boarding code (${pool.otp}).` });
  }

  withTransaction(() => {
    db.prepare(`UPDATE pools SET status = 'in_transit', updated_at = datetime('now') WHERE id = ?`).run(pool.id);
    db.prepare(`UPDATE bookings SET status = 'in_transit', updated_at = datetime('now') WHERE pool_id = ? AND status != 'cancelled'`).run(pool.id);
    logAudit(req.user.id, req.user.role, 'BOARDING_OTP_VERIFIED', 'pool', pool.id, 'Trip started');
  });

  return res.json({ status: 'in_transit', message: 'Boarding OTP verified! Navigation started.' });
});

// POST /api/driver/pools/:poolId/advance
router.post('/pools/:poolId/advance', requireAuth, requireRole('driver', 'admin'), (req, res) => {
  const driver = resolveDriverForRequest(req);
  const pool = db.prepare('SELECT * FROM pools WHERE id = ?').get(req.params.poolId);
  if (!pool) return res.status(404).json({ error: 'Pool not found.' });
  if (req.user.role !== 'admin' && pool.driver_id !== driver?.id) {
    return res.status(403).json({ error: 'You are not assigned to this pool.' });
  }

  const bookingsCount = db
    .prepare(`SELECT COUNT(*) AS cnt FROM bookings WHERE pool_id = ? AND status != 'cancelled'`)
    .get(pool.id).cnt;

  if (pool.status === 'in_transit' && bookingsCount > 1) {
    const firstStop = db
      .prepare(`SELECT dest_lat, dest_lng, destination_name FROM bookings WHERE pool_id = ? AND status != 'cancelled' ORDER BY created_at ASC LIMIT 1`)
      .get(pool.id);
    withTransaction(() => {
      db.prepare(`UPDATE pools SET status = 'drop_1_completed', updated_at = datetime('now') WHERE id = ?`).run(pool.id);
      if (driver && firstStop) {
        db.prepare(`UPDATE drivers SET lat = ?, lng = ?, updated_at = datetime('now') WHERE id = ?`).run(
          firstStop.dest_lat,
          firstStop.dest_lng,
          driver.id
        );
      }
      logAudit(req.user.id, req.user.role, 'POOL_STOP_1_COMPLETED', 'pool', pool.id, `First drop-off completed (${firstStop?.destination_name || 'Stop 1'})`);
    });
    return res.json({ status: 'drop_1_completed', message: 'First stop completed. Proceeding to final drop.' });
  }

  if (pool.status === 'drop_1_completed' || pool.status === 'in_transit' || pool.status === 'driver_assigned') {
    const bookings = db.prepare(`SELECT pool_fare, dest_lat, dest_lng FROM bookings WHERE pool_id = ? AND status != 'cancelled' ORDER BY created_at DESC`).all(pool.id);
    const fareTotal = bookings.reduce((s, b) => s + b.pool_fare, 0);
    const bonus = Math.round(fareTotal * 0.22);
    const payout = fareTotal + bonus;
    const lastStop = bookings[0];

    withTransaction(() => {
      db.prepare(`UPDATE pools SET status = 'completed', updated_at = datetime('now') WHERE id = ?`).run(pool.id);
      db.prepare(`UPDATE bookings SET status = 'completed', updated_at = datetime('now') WHERE pool_id = ? AND status != 'cancelled'`).run(pool.id);
      if (driver) {
        db.prepare(`
          UPDATE drivers
          SET earnings_today = earnings_today + ?,
              trips_today = trips_today + 1,
              total_trips = total_trips + 1,
              lat = COALESCE(?, lat),
              lng = COALESCE(?, lng),
              updated_at = datetime('now')
          WHERE id = ?
        `).run(payout, lastStop?.dest_lat ?? null, lastStop?.dest_lng ?? null, driver.id);
      }
      logAudit(req.user.id, req.user.role, 'POOL_COMPLETED', 'pool', pool.id, `Driver payout ₹${payout}`);
    });

    const updatedDriver = driver ? db.prepare('SELECT earnings_today, trips_today FROM drivers WHERE id = ?').get(driver.id) : null;
    return res.json({
      status: 'completed',
      payout,
      earningsToday: updatedDriver?.earnings_today || payout,
      tripsToday: updatedDriver?.trips_today || 1,
      message: `Pool trip completed! ₹${payout} credited to your driver ledger.`
    });
  }

  return res.status(400).json({ error: `Cannot advance pool from status "${pool.status}".` });
});

// POST /api/driver/location
router.post('/location', requireAuth, requireRole('driver', 'admin'), (req, res) => {
  const driver = resolveDriverForRequest(req);
  if (!driver) {
    return res.status(404).json({ error: 'Driver profile not found.' });
  }
  const lat = Number(req.body?.lat);
  const lng = Number(req.body?.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return res.status(400).json({ error: 'Valid latitude and longitude are required.' });
  }
  db.prepare(`UPDATE drivers SET lat = ?, lng = ?, updated_at = datetime('now') WHERE id = ?`).run(lat, lng, driver.id);
  return res.json({ ok: true, lat, lng });
});

export default router;
