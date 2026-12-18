import express from 'express';
import crypto from 'node:crypto';
import { db, withTransaction, logAudit } from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

const FARE_CONFIG = {
  AIRPORT_TOLL_SURCHARGE: 120,
  BASE_FLAG_DROP: 150,
  PER_KM_RATE: 22,
  TIME_RATE_PER_MIN: 2.5
};

function computeServerFare(distanceKm, womenOnly = false, largeBags = 1) {
  const dist = Math.max(3, Number(distanceKm) || 12);
  const estDurationMins = Math.round((dist / 28) * 60);
  const soloBase =
    FARE_CONFIG.BASE_FLAG_DROP +
    Math.max(0, dist - 2) * FARE_CONFIG.PER_KM_RATE +
    estDurationMins * FARE_CONFIG.TIME_RATE_PER_MIN +
    FARE_CONFIG.AIRPORT_TOLL_SURCHARGE;
  const soloFare = Math.max(320, Math.round(soloBase));
  const multiplier = womenOnly ? 0.62 : 0.58;
  const luggageCharge = largeBags > 1 ? 40 : 0;
  const poolFare = Math.round(soloFare * multiplier) + luggageCharge;
  const savings = Math.max(0, soloFare - poolFare);
  const gstAmount = Math.round(poolFare * 0.05);
  const totalAmount = poolFare + gstAmount;
  return { soloFare, poolFare, savings, gstAmount, totalAmount };
}

function hydrateBooking(bookingRow) {
  if (!bookingRow) return null;
  const pool = db.prepare('SELECT * FROM pools WHERE id = ?').get(bookingRow.pool_id);
  const driver = pool?.driver_id
    ? db
        .prepare(`
          SELECT d.*, u.name, u.phone, u.avatar
          FROM drivers d
          JOIN users u ON d.user_id = u.id
          WHERE d.id = ?
        `)
        .get(pool.driver_id)
    : null;

  const coPassengers = db
    .prepare(`
      SELECT b.id, b.user_id, b.destination_name, b.dest_lat, b.dest_lng, b.pool_fare, b.pnr, b.status,
             u.name, u.avatar, u.gender
      FROM bookings b
      JOIN users u ON b.user_id = u.id
      WHERE b.pool_id = ? AND b.status != 'cancelled'
      ORDER BY b.created_at ASC
    `)
    .all(bookingRow.pool_id)
    .map((p, idx) => ({
      id: p.id,
      userId: p.user_id,
      name: p.user_id === bookingRow.user_id ? p.name : `${p.name.split(' ')[0]} ${(p.name.split(' ')[1] || '').slice(0, 1)}.`,
      destination: p.destination_name,
      lat: p.dest_lat,
      lng: p.dest_lng,
      fare: p.pool_fare,
      seat: `S${idx + 1}`,
      gender: p.gender,
      avatar: p.avatar,
      isCurrentRider: p.user_id === bookingRow.user_id
    }));

  const payment = db
    .prepare('SELECT * FROM payments WHERE booking_id = ? ORDER BY created_at DESC LIMIT 1')
    .get(bookingRow.id);

  const rating = db.prepare('SELECT * FROM ratings WHERE booking_id = ?').get(bookingRow.id);

  return {
    id: bookingRow.id,
    userId: bookingRow.user_id,
    poolId: bookingRow.pool_id,
    airportCode: bookingRow.airport_code,
    flightNumber: bookingRow.flight_number,
    pnr: bookingRow.pnr,
    destinationId: bookingRow.destination_id,
    destinationName: bookingRow.destination_name,
    destLat: bookingRow.dest_lat,
    destLng: bookingRow.dest_lng,
    travelDate: bookingRow.travel_date,
    departureTime: bookingRow.departure_time,
    seats: bookingRow.seats,
    luggage: { large: bookingRow.luggage_large, cabin: bookingRow.luggage_cabin },
    womenOnly: Boolean(bookingRow.women_only),
    silentRide: Boolean(bookingRow.silent_ride),
    acOn: Boolean(bookingRow.ac_on),
    preferredMake: bookingRow.preferred_make,
    soloFare: bookingRow.solo_fare,
    poolFare: bookingRow.pool_fare,
    savings: bookingRow.savings,
    gstAmount: bookingRow.gst_amount,
    totalAmount: bookingRow.total_amount,
    status: bookingRow.status,
    paymentStatus: bookingRow.payment_status,
    boardingOtp: bookingRow.boarding_otp,
    createdAt: bookingRow.created_at,
    pool: pool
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
          womenOnly: Boolean(pool.women_only),
          totalDistanceKm: pool.total_distance_km,
          etaMinutes: pool.eta_minutes,
          driver: driver
            ? {
                id: driver.id,
                name: driver.name,
                phone: driver.phone,
                avatar: driver.avatar,
                rating: driver.rating,
                vehicleModel: driver.vehicle_model,
                vehicleNumber: driver.vehicle_number,
                currentLocation: { lat: driver.lat, lng: driver.lng }
              }
            : null,
          passengers: coPassengers
        }
      : null,
    payment: payment
      ? {
          id: payment.id,
          orderId: payment.order_id,
          paymentId: payment.payment_id,
          method: payment.method,
          methodDetails: payment.method_details,
          amount: payment.amount,
          gst: payment.gst,
          subtotal: payment.subtotal,
          status: payment.status,
          invoiceNumber: payment.invoice_number,
          paidAt: payment.paid_at
        }
      : null,
    rating: rating || null
  };
}

// GET /api/flights
router.get('/flights', (req, res) => {
  const { airportCode } = req.query;
  const rows = airportCode
    ? db.prepare('SELECT * FROM flights WHERE airport_code = ? ORDER BY scheduled_landing ASC').all(airportCode)
    : db.prepare('SELECT * FROM flights ORDER BY scheduled_landing ASC').all();

  return res.json({
    flights: rows.map((f) => ({
      id: f.id,
      flightNumber: f.flight_number,
      airline: f.airline,
      origin: f.origin,
      destination: f.destination,
      airportCode: f.airport_code,
      terminal: f.terminal,
      gate: f.gate,
      baggageBelt: f.baggage_belt,
      pickupZone: f.pickup_zone,
      status: f.status,
      scheduledLanding: f.scheduled_landing,
      estimatedLanding: f.estimated_landing,
      aircraft: f.aircraft
    }))
  });
});

// GET /api/pools/preview?flightNumber=6E%20204
router.get('/pools/preview', (req, res) => {
  const flightNumber = (req.query.flightNumber || '6E 204').trim();
  const rows = db
    .prepare(`
      SELECT b.id, b.destination_name, b.pool_fare, b.pnr, b.flight_number,
             u.name, u.avatar, u.gender
      FROM bookings b
      JOIN users u ON b.user_id = u.id
      WHERE b.flight_number = ? AND b.status IN ('confirmed', 'driver_assigned', 'in_transit')
      ORDER BY b.created_at DESC
      LIMIT 6
    `)
    .all(flightNumber);

  const riders = rows.map((r) => ({
    id: r.id,
    name: `${r.name.split(' ')[0]} ${(r.name.split(' ')[1] || '').slice(0, 1)}.`,
    pnr: r.pnr ? `${r.pnr.slice(0, 2)}***${r.pnr.slice(-1)}` : 'VERIFIED',
    destination: r.destination_name,
    fare: r.pool_fare,
    gender: r.gender,
    avatar: r.avatar
  }));

  return res.json({ flightNumber, waitingFlyers: riders });
});

// GET /api/bookings
router.get('/bookings', requireAuth, (req, res) => {
  const rows = db
    .prepare('SELECT * FROM bookings WHERE user_id = ? ORDER BY created_at DESC')
    .all(req.user.id);
  return res.json({ bookings: rows.map(hydrateBooking) });
});

// POST /api/bookings
router.post('/bookings', requireAuth, (req, res) => {
  try {
    const {
      airportCode = 'BOM',
      flightNumber = '6E 204',
      pnr,
      destination,
      travelDate = new Date().toISOString().split('T')[0],
      departureTime = 'now',
      seats = 1,
      luggage = { large: 1, cabin: 1 },
      womenOnly = false,
      silentRide = true,
      acOn = true,
      preferredMake = ''
    } = req.body || {};

    if (!destination || !destination.name) {
      return res.status(400).json({ error: 'Please select a valid drop-off destination.' });
    }

    if (womenOnly && req.user.gender !== 'Female') {
      return res.status(400).json({
        error: 'Women-Only SkyPool is restricted to verified female travelers.'
      });
    }

    const cleanPnr = (pnr || req.user.pnr || '6E88V9').trim().toUpperCase();
    if (cleanPnr.length < 4) {
      return res.status(400).json({ error: 'Please provide a valid flight PNR (at least 4 characters).' });
    }

    const fares = computeServerFare(destination.baseDistKm, Boolean(womenOnly), Number(luggage?.large || 1));

    const createdBooking = withTransaction(() => {
      // Find matching active/forming pool on the same flight & airport
      let pool = db
        .prepare(`
          SELECT * FROM pools
          WHERE flight_number = ?
            AND airport_code = ?
            AND women_only = ?
            AND status IN ('forming', 'driver_assigned')
          ORDER BY created_at DESC
          LIMIT 1
        `)
        .get(flightNumber, airportCode, womenOnly ? 1 : 0);

      if (!pool) {
        // Assign an approved driver (preferring female driver for womenOnly)
        let driver = womenOnly
          ? db
              .prepare(`
                SELECT d.*, u.name
                FROM drivers d JOIN users u ON d.user_id = u.id
                WHERE d.kyc_status = 'approved' AND u.gender = 'Female'
                ORDER BY d.is_online DESC, d.rating DESC LIMIT 1
              `)
              .get()
          : null;

        if (!driver) {
          driver = db
            .prepare(`
              SELECT d.*, u.name
              FROM drivers d JOIN users u ON d.user_id = u.id
              WHERE d.kyc_status = 'approved'
              ORDER BY d.is_online DESC, d.rating DESC LIMIT 1
            `)
            .get();
        }

        const flight = db.prepare('SELECT * FROM flights WHERE flight_number = ?').get(flightNumber);
        const poolId = `POOL-${flightNumber.replace(/\s+/g, '')}-${crypto.randomUUID().slice(0, 4).toUpperCase()}`;
        const otp = String(Math.floor(1000 + Math.random() * 9000));

        db.prepare(`
          INSERT INTO pools (id, flight_number, airport_code, terminal, pickup_bay, driver_id, vehicle_number, vehicle_model, otp, status, women_only, total_distance_km, eta_minutes)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'driver_assigned', ?, ?, ?)
        `).run(
          poolId,
          flightNumber,
          airportCode,
          flight?.terminal || 'T2',
          flight?.pickup_zone || 'Pillar P7 (SkyPool Dedicated)',
          driver?.id || 'DRV-101',
          driver?.vehicle_number || 'MH 02 FJ 4819',
          driver?.vehicle_model || 'Maruti Suzuki Ertiga (7-Seater)',
          otp,
          womenOnly ? 1 : 0,
          Number(destination.baseDistKm || 12.5),
          8
        );

        pool = db.prepare('SELECT * FROM pools WHERE id = ?').get(poolId);
      } else if (pool.status === 'forming') {
        db.prepare(`UPDATE pools SET status = 'driver_assigned', updated_at = datetime('now') WHERE id = ?`).run(pool.id);
        pool = db.prepare('SELECT * FROM pools WHERE id = ?').get(pool.id);
      }

      const bookingId = `BKG-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

      db.prepare(`
        INSERT INTO bookings (
          id, user_id, pool_id, airport_code, flight_number, pnr,
          destination_id, destination_name, dest_lat, dest_lng,
          travel_date, departure_time, seats, luggage_large, luggage_cabin,
          women_only, silent_ride, ac_on, preferred_make,
          solo_fare, pool_fare, savings, gst_amount, total_amount,
          status, payment_status, boarding_otp
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'driver_assigned', 'unpaid', ?)
      `).run(
        bookingId,
        req.user.id,
        pool.id,
        airportCode,
        flightNumber,
        cleanPnr,
        destination.id || 'custom',
        destination.name,
        Number(destination.lat || 19.0607),
        Number(destination.lng || 72.8362),
        travelDate,
        departureTime,
        Number(seats) || 1,
        Number(luggage?.large ?? 1),
        Number(luggage?.cabin ?? 1),
        womenOnly ? 1 : 0,
        silentRide ? 1 : 0,
        acOn ? 1 : 0,
        preferredMake || '',
        fares.soloFare,
        fares.poolFare,
        fares.savings,
        fares.gstAmount,
        fares.totalAmount,
        pool.otp
      );

      db.prepare(`UPDATE users SET flight_number = ?, pnr = ?, updated_at = datetime('now') WHERE id = ?`).run(
        flightNumber,
        cleanPnr,
        req.user.id
      );

      logAudit(req.user.id, req.user.role, 'BOOKING_CREATED', 'booking', bookingId, `Flight ${flightNumber} -> ${destination.name}`);
      return db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId);
    });

    return res.status(201).json({ booking: hydrateBooking(createdBooking) });
  } catch (err) {
    console.error('Booking error:', err);
    return res.status(500).json({ error: 'Could not create ride booking.' });
  }
});

// POST /api/bookings/:id/cancel
router.post('/bookings/:id/cancel', requireAuth, (req, res) => {
  try {
    const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id);
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found.' });
    }
    if (booking.user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'You do not have authority to cancel this booking.' });
    }
    if (booking.status === 'completed') {
      return res.status(400).json({ error: 'Completed rides cannot be cancelled.' });
    }
    if (booking.status === 'cancelled') {
      return res.status(400).json({ error: 'Booking is already cancelled.' });
    }

    withTransaction(() => {
      const nextPaymentStatus = booking.payment_status === 'paid' ? 'refunded' : booking.payment_status;
      db.prepare(`
        UPDATE bookings SET status = 'cancelled', payment_status = ?, updated_at = datetime('now')
        WHERE id = ?
      `).run(nextPaymentStatus, booking.id);

      if (booking.payment_status === 'paid') {
        db.prepare(`
          UPDATE payments SET status = 'refunded' WHERE booking_id = ? AND status = 'captured'
        `).run(booking.id);
      }

      logAudit(req.user.id, req.user.role, 'BOOKING_CANCELLED', 'booking', booking.id, `Refunded: ${booking.payment_status === 'paid'}`);
    });

    const updated = db.prepare('SELECT * FROM bookings WHERE id = ?').get(booking.id);
    return res.json({ booking: hydrateBooking(updated) });
  } catch (err) {
    console.error('Cancel booking error:', err);
    return res.status(500).json({ error: 'Failed to cancel booking.' });
  }
});

// POST /api/bookings/:id/rating
router.post('/bookings/:id/rating', requireAuth, (req, res) => {
  try {
    const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id);
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found.' });
    }
    if (booking.user_id !== req.user.id) {
      return res.status(403).json({ error: 'You can only rate your own rides.' });
    }

    const { driverRating, comment = '', coPassengerBadges = {} } = req.body || {};
    const score = Number(driverRating);
    if (!score || score < 1 || score > 5) {
      return res.status(400).json({ error: 'Rating must be between 1 and 5 stars.' });
    }

    const pool = db.prepare('SELECT * FROM pools WHERE id = ?').get(booking.pool_id);
    const ratingId = `RAT-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

    withTransaction(() => {
      const existing = db.prepare('SELECT id FROM ratings WHERE booking_id = ?').get(booking.id);
      if (existing) {
        db.prepare(`
          UPDATE ratings SET driver_rating = ?, comment = ?, co_passenger_badges = ? WHERE booking_id = ?
        `).run(score, comment, JSON.stringify(coPassengerBadges), booking.id);
      } else {
        db.prepare(`
          INSERT INTO ratings (id, booking_id, user_id, driver_id, driver_rating, comment, co_passenger_badges)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run(ratingId, booking.id, req.user.id, pool?.driver_id || null, score, comment, JSON.stringify(coPassengerBadges));
      }

      if (pool?.driver_id) {
        const avgRow = db
          .prepare('SELECT AVG(driver_rating) AS avgRating FROM ratings WHERE driver_id = ?')
          .get(pool.driver_id);
        if (avgRow && avgRow.avgRating) {
          // Blend new rating softly with existing driver historical rating
          const drv = db.prepare('SELECT rating FROM drivers WHERE id = ?').get(pool.driver_id);
          const blended = Number(((drv.rating * 0.85) + (avgRow.avgRating * 0.15)).toFixed(2));
          db.prepare('UPDATE drivers SET rating = ? WHERE id = ?').run(blended, pool.driver_id);
        }
      }
    });

    return res.json({ ok: true, message: 'Thank you for rating your SkyPool trip!' });
  } catch (err) {
    console.error('Rating error:', err);
    return res.status(500).json({ error: 'Could not save rating.' });
  }
});

function canAccessPool(user, poolId) {
  if (!user || !poolId) return false;
  if (user.role === 'admin') return true;
  const rider = db
    .prepare(`SELECT id FROM bookings WHERE pool_id = ? AND user_id = ? AND status != 'cancelled' LIMIT 1`)
    .get(poolId, user.id);
  if (rider) return true;
  const driver = db
    .prepare(`
      SELECT p.id FROM pools p
      JOIN drivers d ON p.driver_id = d.id
      WHERE p.id = ? AND d.user_id = ?
    `)
    .get(poolId, user.id);
  return Boolean(driver);
}

// GET /api/pools/:poolId/messages
router.get('/pools/:poolId/messages', requireAuth, (req, res) => {
  const { poolId } = req.params;
  if (!canAccessPool(req.user, poolId)) {
    return res.status(403).json({ error: 'You are not authorized to view messages for this pool.' });
  }

  const messages = db
    .prepare(`
      SELECT id, pool_id, user_id, sender_name, sender_role, message, created_at
      FROM pool_messages
      WHERE pool_id = ?
      ORDER BY created_at ASC
      LIMIT 50
    `)
    .all(poolId)
    .map((m) => ({
      id: m.id,
      poolId: m.pool_id,
      userId: m.user_id,
      senderName: m.sender_name,
      senderRole: m.sender_role,
      message: m.message,
      createdAt: m.created_at,
      isMine: m.user_id === req.user.id
    }));

  return res.json({ messages });
});

// POST /api/pools/:poolId/messages
router.post('/pools/:poolId/messages', requireAuth, (req, res) => {
  try {
    const { poolId } = req.params;
    if (!canAccessPool(req.user, poolId)) {
      return res.status(403).json({ error: 'You are not authorized to post messages in this pool.' });
    }

    const text = String(req.body?.message || '').trim();
    if (!text || text.length > 300) {
      return res.status(400).json({ error: 'Message must be between 1 and 300 characters.' });
    }

    const msgId = `MSG-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    db.prepare(`
      INSERT INTO pool_messages (id, pool_id, user_id, sender_name, sender_role, message)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(msgId, poolId, req.user.id, req.user.name, req.user.role, text);

    const created = db.prepare('SELECT * FROM pool_messages WHERE id = ?').get(msgId);
    return res.status(201).json({
      message: {
        id: created.id,
        poolId: created.pool_id,
        userId: created.user_id,
        senderName: created.sender_name,
        senderRole: created.sender_role,
        message: created.message,
        createdAt: created.created_at,
        isMine: true
      }
    });
  } catch (err) {
    console.error('Pool message error:', err);
    return res.status(500).json({ error: 'Could not send message.' });
  }
});

export default router;
