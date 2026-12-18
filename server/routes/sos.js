import express from 'express';
import crypto from 'node:crypto';
import { db, logAudit } from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

// POST /api/sos
router.post('/', requireAuth, (req, res) => {
  try {
    const {
      bookingId = null,
      flightNumber = '6E 204',
      vehicleNumber = 'MH 02 FJ 4819',
      driverName = 'Rajesh Sharma',
      location = 'Western Express Highway (Near Santacruz Flyover)',
      lat = 19.0825,
      lng = 72.8510
    } = req.body || {};

    const id = `SOS-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

    db.prepare(`
      INSERT INTO sos_alerts (id, booking_id, user_id, user_name, flight_number, vehicle_number, driver_name, location, lat, lng, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')
    `).run(id, bookingId, req.user.id, req.user.name, flightNumber, vehicleNumber, driverName, location, Number(lat), Number(lng));

    logAudit(req.user.id, req.user.role, 'SOS_TRIGGERED', 'sos', id, `${vehicleNumber} at ${location}`);

    const alert = db.prepare('SELECT * FROM sos_alerts WHERE id = ?').get(id);
    return res.status(201).json({
      alert,
      message: 'Emergency SOS transmitted to Airport Command & Patrol.'
    });
  } catch (err) {
    console.error('SOS error:', err);
    return res.status(500).json({ error: 'Failed to transmit SOS alert.' });
  }
});

// GET /api/sos/my
router.get('/my', requireAuth, (req, res) => {
  const alerts = db.prepare('SELECT * FROM sos_alerts WHERE user_id = ? ORDER BY created_at DESC LIMIT 10').all(req.user.id);
  return res.json({ alerts });
});

export default router;
