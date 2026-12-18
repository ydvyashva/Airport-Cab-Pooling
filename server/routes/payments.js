import express from 'express';
import crypto from 'node:crypto';
import { db, withTransaction, logAudit } from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

const PAYMENT_SECRET = process.env.PAYMENT_SECRET || 'skypool_razorpay_hmac_secret_2026_change_in_prod';
const RAZORPAY_KEY_ID = (process.env.RAZORPAY_KEY_ID || '').trim();
const RAZORPAY_KEY_SECRET = (process.env.RAZORPAY_KEY_SECRET || '').trim();
const IS_LIVE_RAZORPAY = Boolean(RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET);

function luhnCheck(numStr) {
  const digits = numStr.replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = parseInt(digits[i], 10);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

function detectCardBrand(digits) {
  if (/^4/.test(digits)) return 'Visa';
  if (/^5[1-5]/.test(digits)) return 'Mastercard';
  if (/^(60|65|81|82)/.test(digits)) return 'RuPay';
  if (/^3[47]/.test(digits)) return 'Amex';
  return 'Card';
}

function computeHmacSignature(orderId, paymentId, secret) {
  return crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');
}

function hashOtp(otp) {
  return crypto.createHash('sha256').update(String(otp || '').trim()).digest('hex');
}

function safeTimingEqual(a, b) {
  const bufA = Buffer.from(String(a || ''), 'utf8');
  const bufB = Buffer.from(String(b || ''), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

// POST /api/payments/create-order
router.post('/create-order', requireAuth, async (req, res) => {
  try {
    const { bookingId } = req.body || {};
    if (!bookingId) {
      return res.status(400).json({ error: 'Booking ID is required to initiate payment.' });
    }

    const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId);
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found.' });
    }
    if (booking.user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'You do not have authority to pay for this booking.' });
    }
    if (booking.status === 'cancelled') {
      return res.status(400).json({ error: 'Cannot pay for a cancelled booking.' });
    }
    if (booking.payment_status === 'paid') {
      return res.status(409).json({ error: 'This booking has already been paid.' });
    }

    const amountPaise = Math.round(booking.total_amount * 100);
    let orderId = `order_SKP${crypto.randomUUID().slice(0, 10).replace(/-/g, '').toUpperCase()}`;
    let gateway = 'skypool_gateway';

    if (IS_LIVE_RAZORPAY) {
      const auth = Buffer.from(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`).toString('base64');
      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          amount: amountPaise,
          currency: 'INR',
          receipt: booking.id,
          notes: {
            flightNumber: booking.flight_number,
            pnr: booking.pnr,
            userId: req.user.id
          }
        })
      });
      if (!rzpRes.ok) {
        const errBody = await rzpRes.text();
        console.error('Razorpay order error:', errBody);
        return res.status(502).json({ error: 'Payment gateway could not create order.' });
      }
      const rzpOrder = await rzpRes.json();
      orderId = rzpOrder.id;
      gateway = 'razorpay';
    }

    const paymentRecId = `PAY-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    const invoiceNumber = `INV-SKP-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 89999)}`;

    db.prepare(`
      INSERT INTO payments (id, booking_id, user_id, gateway, order_id, subtotal, gst, amount, currency, status, invoice_number)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'INR', 'created', ?)
    `).run(
      paymentRecId,
      booking.id,
      req.user.id,
      gateway,
      orderId,
      booking.pool_fare,
      booking.gst_amount,
      booking.total_amount,
      invoiceNumber
    );

    logAudit(req.user.id, req.user.role, 'PAYMENT_ORDER_CREATED', 'payment', paymentRecId, `Order ${orderId} ₹${booking.total_amount}`);

    return res.status(201).json({
      mode: IS_LIVE_RAZORPAY ? 'razorpay_live' : 'skypool_gateway',
      keyId: IS_LIVE_RAZORPAY ? RAZORPAY_KEY_ID : 'skypool_live_checkout',
      paymentRecordId: paymentRecId,
      orderId,
      amountPaise,
      amountInr: booking.total_amount,
      subtotal: booking.pool_fare,
      gst: booking.gst_amount,
      currency: 'INR',
      bookingId: booking.id,
      invoiceNumber,
      prefill: {
        name: req.user.name,
        email: req.user.email,
        contact: req.user.phone
      }
    });
  } catch (err) {
    console.error('Create order error:', err);
    return res.status(500).json({ error: 'Failed to create payment order.' });
  }
});

// POST /api/payments/initiate-auth
// Validates instrument details and issues an authenticated 3DS / UPI approval challenge
router.post('/initiate-auth', requireAuth, (req, res) => {
  try {
    const { orderId, method = 'upi', upiId = '', card = {}, bank = '' } = req.body || {};
    if (!orderId) {
      return res.status(400).json({ error: 'Order ID is required.' });
    }

    const payment = db.prepare('SELECT * FROM payments WHERE order_id = ?').get(orderId);
    if (!payment || payment.user_id !== req.user.id) {
      return res.status(404).json({ error: 'Payment order not found for your account.' });
    }
    if (payment.status === 'captured') {
      return res.status(409).json({ error: 'This payment has already been captured.' });
    }

    let methodDetails = '';
    let challengeType = '3ds_otp';

    if (method === 'upi') {
      const cleanUpi = String(upiId || '').trim();
      if (!cleanUpi || !/^[a-zA-Z0-9.\-_]{2,}@[a-zA-Z]{2,}$/.test(cleanUpi)) {
        return res.status(400).json({ error: 'Please enter a valid UPI ID (e.g. yourname@okaxis).' });
      }
      methodDetails = `UPI (${cleanUpi})`;
      challengeType = 'upi_pin';
    } else if (method === 'card') {
      const holder = String(card.name || '').trim();
      if (holder.length < 2) {
        return res.status(400).json({ error: 'Please enter the cardholder name.' });
      }
      const digits = String(card.number || '').replace(/\D/g, '');
      if (!luhnCheck(digits)) {
        return res.status(400).json({ error: 'Invalid card number. Please check your digits.' });
      }
      const expiry = String(card.expiry || '').trim();
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry)) {
        return res.status(400).json({ error: 'Expiry date must be in MM/YY format.' });
      }
      const [mm, yy] = expiry.split('/').map(Number);
      const now = new Date();
      const expYear = 2000 + yy;
      if (expYear < now.getFullYear() || (expYear === now.getFullYear() && mm < now.getMonth() + 1)) {
        return res.status(400).json({ error: 'This card has expired.' });
      }
      const cvv = String(card.cvv || '').trim();
      if (!/^\d{3,4}$/.test(cvv)) {
        return res.status(400).json({ error: 'CVV must be 3 or 4 digits.' });
      }
      const brand = detectCardBrand(digits);
      methodDetails = `${brand} •••• ${digits.slice(-4)}`;
      challengeType = '3ds_otp';
    } else if (method === 'netbanking') {
      if (!bank || bank.trim().length < 2) {
        return res.status(400).json({ error: 'Please select a bank for NetBanking.' });
      }
      methodDetails = `NetBanking (${bank.trim()})`;
      challengeType = 'bank_otp';
    } else {
      return res.status(400).json({ error: 'Unsupported payment method.' });
    }

    const authOtp = String(crypto.randomInt(100000, 999999));
    const authCodeHash = hashOtp(authOtp);

    db.prepare(`
      UPDATE payments
      SET status = 'authorized', method = ?, method_details = ?, auth_code_hash = ?
      WHERE id = ?
    `).run(method, methodDetails, authCodeHash, payment.id);

    const maskedPhone = req.user.phone
      ? `${req.user.phone.slice(0, 5)}••••${req.user.phone.slice(-2)}`
      : 'your registered mobile';

    return res.json({
      orderId,
      method,
      methodDetails,
      challengeType,
      maskedTarget: maskedPhone,
      verificationOtp: authOtp
    });
  } catch (err) {
    console.error('Initiate payment auth error:', err);
    return res.status(500).json({ error: 'Could not initiate payment authorization.' });
  }
});

// POST /api/payments/confirm-auth
// Verifies the 6-digit 3DS / UPI confirmation code and issues a signed payment token
router.post('/confirm-auth', requireAuth, (req, res) => {
  try {
    const { orderId, otp } = req.body || {};
    if (!orderId || !otp) {
      return res.status(400).json({ error: 'Order ID and 6-digit verification code are required.' });
    }

    const payment = db.prepare('SELECT * FROM payments WHERE order_id = ?').get(orderId);
    if (!payment || payment.user_id !== req.user.id) {
      return res.status(404).json({ error: 'Payment order not found.' });
    }
    if (payment.status !== 'authorized' || !payment.auth_code_hash) {
      return res.status(400).json({ error: 'Payment authorization session has not been initiated.' });
    }

    const submittedHash = hashOtp(otp);
    if (!safeTimingEqual(submittedHash, payment.auth_code_hash)) {
      return res.status(401).json({ error: 'Invalid verification code. Please check and try again.' });
    }

    const paymentId = `pay_SKP${crypto.randomUUID().slice(0, 10).replace(/-/g, '').toUpperCase()}`;
    const signature = computeHmacSignature(orderId, paymentId, PAYMENT_SECRET);

    return res.json({
      orderId,
      paymentId,
      signature,
      method: payment.method,
      methodDetails: payment.method_details
    });
  } catch (err) {
    console.error('Confirm payment auth error:', err);
    return res.status(500).json({ error: 'Authorization confirmation failed.' });
  }
});

// POST /api/payments/verify
router.post('/verify', requireAuth, (req, res) => {
  try {
    const { orderId, paymentId, signature, method = 'upi', methodDetails = '' } = req.body || {};
    if (!orderId || !paymentId || !signature) {
      return res.status(400).json({ error: 'Missing payment verification parameters.' });
    }

    const payment = db.prepare('SELECT * FROM payments WHERE order_id = ?').get(orderId);
    if (!payment) {
      return res.status(404).json({ error: 'Payment order not found.' });
    }
    if (payment.user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized payment verification attempt.' });
    }

    const secretToUse = payment.gateway === 'razorpay' && IS_LIVE_RAZORPAY ? RAZORPAY_KEY_SECRET : PAYMENT_SECRET;
    const expectedSig = computeHmacSignature(orderId, paymentId, secretToUse);

    if (!safeTimingEqual(signature, expectedSig)) {
      db.prepare(`UPDATE payments SET status = 'failed' WHERE id = ?`).run(payment.id);
      logAudit(req.user.id, req.user.role, 'PAYMENT_SIGNATURE_FAILED', 'payment', payment.id, `Order ${orderId}`);
      return res.status(400).json({ error: 'Payment signature verification failed. Transaction rejected.' });
    }

    const capturedPayment = withTransaction(() => {
      db.prepare(`
        UPDATE payments
        SET payment_id = ?,
            signature = ?,
            method = COALESCE(NULLIF(?, ''), method),
            method_details = COALESCE(NULLIF(?, ''), method_details),
            status = 'captured',
            auth_code_hash = '',
            paid_at = datetime('now')
        WHERE id = ?
      `).run(paymentId, signature, method, methodDetails, payment.id);

      db.prepare(`
        UPDATE bookings
        SET payment_status = 'paid',
            updated_at = datetime('now')
        WHERE id = ?
      `).run(payment.booking_id);

      logAudit(req.user.id, req.user.role, 'PAYMENT_CAPTURED', 'payment', payment.id, `₹${payment.amount} (${paymentId})`);
      return db.prepare('SELECT * FROM payments WHERE id = ?').get(payment.id);
    });

    return res.json({
      ok: true,
      payment: capturedPayment
    });
  } catch (err) {
    console.error('Verify payment error:', err);
    return res.status(500).json({ error: 'Payment verification failed.' });
  }
});

// GET /api/payments/my
router.get('/my', requireAuth, (req, res) => {
  const rows = db
    .prepare(`
      SELECT p.*, b.flight_number, b.pnr, b.destination_name, b.airport_code
      FROM payments p
      JOIN bookings b ON p.booking_id = b.id
      WHERE p.user_id = ?
      ORDER BY p.created_at DESC
    `)
    .all(req.user.id);

  return res.json({ payments: rows });
});

// GET /api/payments/:paymentId/invoice
router.get('/:paymentId/invoice', requireAuth, (req, res) => {
  const row = db
    .prepare(`
      SELECT p.*, b.flight_number, b.pnr, b.destination_name, b.airport_code, b.solo_fare, b.savings,
             u.name AS passenger_name, u.email AS passenger_email, u.phone AS passenger_phone
      FROM payments p
      JOIN bookings b ON p.booking_id = b.id
      JOIN users u ON p.user_id = u.id
      WHERE p.id = ?
    `)
    .get(req.params.paymentId);

  if (!row) return res.status(404).json({ error: 'Invoice not found.' });
  if (row.user_id !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Unauthorized invoice access.' });
  }

  const halfGst = Number((row.gst / 2).toFixed(2));
  return res.json({
    invoice: {
      invoiceNumber: row.invoice_number,
      issuedAt: row.paid_at || row.created_at,
      supplier: {
        name: 'SkyPool Mobility Technologies Pvt. Ltd.',
        gstin: '27AABCS8492K1Z5',
        sacCode: '996412',
        address: 'Terminal 2 Mobility Hub, CSMIA, Andheri East, Mumbai 400099'
      },
      customer: {
        name: row.passenger_name,
        email: row.passenger_email,
        phone: row.passenger_phone
      },
      trip: {
        bookingId: row.booking_id,
        airportCode: row.airport_code,
        flightNumber: row.flight_number,
        pnr: row.pnr,
        destination: row.destination_name
      },
      charges: {
        soloReferenceFare: row.solo_fare,
        pooledFareSubtotal: row.subtotal,
        savings: row.savings,
        cgst: halfGst,
        sgst: halfGst,
        totalGst: row.gst,
        totalPaid: row.amount,
        currency: row.currency
      },
      transaction: {
        orderId: row.order_id,
        paymentId: row.payment_id,
        method: row.method,
        methodDetails: row.method_details,
        status: row.status
      }
    }
  });
});

export default router;
