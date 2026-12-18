import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = process.env.DB_PATH || path.join(dataDir, 'skypool.db');
export const db = new DatabaseSync(dbPath);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      phone TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'passenger' CHECK(role IN ('passenger', 'driver', 'admin')),
      gender TEXT DEFAULT 'Prefer not to say',
      avatar TEXT,
      flight_number TEXT DEFAULT '6E 204',
      pnr TEXT DEFAULT '',
      emergency_contact_name TEXT DEFAULT '',
      emergency_contact_phone TEXT DEFAULT '',
      is_verified INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_jti TEXT UNIQUE NOT NULL,
      user_agent TEXT DEFAULT '',
      ip_address TEXT DEFAULT '',
      last_active_at TEXT NOT NULL DEFAULT (datetime('now')),
      expires_at TEXT NOT NULL,
      revoked_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS verification_codes (
      id TEXT PRIMARY KEY,
      user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
      identifier TEXT NOT NULL,
      code_hash TEXT NOT NULL,
      purpose TEXT NOT NULL CHECK(purpose IN ('password_reset', 'email_verify')),
      attempts INTEGER NOT NULL DEFAULT 0,
      expires_at TEXT NOT NULL,
      consumed_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS pool_messages (
      id TEXT PRIMARY KEY,
      pool_id TEXT NOT NULL REFERENCES pools(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      sender_name TEXT NOT NULL,
      sender_role TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS drivers (
      id TEXT PRIMARY KEY,
      user_id TEXT UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      vehicle_make TEXT NOT NULL,
      vehicle_model TEXT NOT NULL,
      vehicle_number TEXT UNIQUE NOT NULL,
      vehicle_color TEXT DEFAULT 'Silver',
      category TEXT DEFAULT 'SkyPool XL / Prime',
      luggage_capacity TEXT DEFAULT '3 Large Bags + 3 Cabin Bags',
      seats_available INTEGER NOT NULL DEFAULT 4,
      license_number TEXT NOT NULL,
      permit_status TEXT DEFAULT 'Airport Commercial Permit Pending',
      kyc_status TEXT NOT NULL DEFAULT 'pending' CHECK(kyc_status IN ('pending', 'approved', 'rejected')),
      rejection_reason TEXT DEFAULT '',
      is_online INTEGER NOT NULL DEFAULT 0,
      terminal TEXT DEFAULT 'T2',
      airport_code TEXT DEFAULT 'BOM',
      rating REAL NOT NULL DEFAULT 4.9,
      total_trips INTEGER NOT NULL DEFAULT 0,
      earnings_today REAL NOT NULL DEFAULT 0,
      trips_today INTEGER NOT NULL DEFAULT 0,
      lat REAL DEFAULT 19.0902,
      lng REAL DEFAULT 72.8628,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS flights (
      id TEXT PRIMARY KEY,
      flight_number TEXT UNIQUE NOT NULL,
      airline TEXT NOT NULL,
      origin TEXT NOT NULL,
      destination TEXT NOT NULL,
      airport_code TEXT NOT NULL,
      terminal TEXT NOT NULL,
      gate TEXT NOT NULL,
      baggage_belt TEXT NOT NULL,
      pickup_zone TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Landed',
      scheduled_landing TEXT NOT NULL,
      estimated_landing TEXT NOT NULL,
      aircraft TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS pools (
      id TEXT PRIMARY KEY,
      flight_number TEXT NOT NULL,
      airport_code TEXT NOT NULL DEFAULT 'BOM',
      terminal TEXT NOT NULL DEFAULT 'T2',
      pickup_bay TEXT NOT NULL DEFAULT 'Pillar P7 (SkyPool Dedicated)',
      driver_id TEXT REFERENCES drivers(id),
      vehicle_number TEXT,
      vehicle_model TEXT,
      otp TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'driver_assigned' CHECK(status IN ('forming', 'driver_assigned', 'in_transit', 'drop_1_completed', 'completed', 'cancelled')),
      women_only INTEGER NOT NULL DEFAULT 0,
      total_distance_km REAL NOT NULL DEFAULT 18.2,
      eta_minutes INTEGER NOT NULL DEFAULT 12,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      pool_id TEXT NOT NULL REFERENCES pools(id) ON DELETE CASCADE,
      airport_code TEXT NOT NULL DEFAULT 'BOM',
      flight_number TEXT NOT NULL,
      pnr TEXT NOT NULL,
      destination_id TEXT NOT NULL,
      destination_name TEXT NOT NULL,
      dest_lat REAL NOT NULL,
      dest_lng REAL NOT NULL,
      travel_date TEXT NOT NULL,
      departure_time TEXT NOT NULL,
      seats INTEGER NOT NULL DEFAULT 1,
      luggage_large INTEGER NOT NULL DEFAULT 1,
      luggage_cabin INTEGER NOT NULL DEFAULT 1,
      women_only INTEGER NOT NULL DEFAULT 0,
      silent_ride INTEGER NOT NULL DEFAULT 1,
      ac_on INTEGER NOT NULL DEFAULT 1,
      preferred_make TEXT DEFAULT '',
      solo_fare REAL NOT NULL,
      pool_fare REAL NOT NULL,
      savings REAL NOT NULL,
      gst_amount REAL NOT NULL,
      total_amount REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'driver_assigned' CHECK(status IN ('confirmed', 'driver_assigned', 'in_transit', 'completed', 'cancelled')),
      payment_status TEXT NOT NULL DEFAULT 'unpaid' CHECK(payment_status IN ('unpaid', 'paid', 'refunded')),
      boarding_otp TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      booking_id TEXT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      gateway TEXT NOT NULL DEFAULT 'skypool_razorpay',
      order_id TEXT UNIQUE NOT NULL,
      payment_id TEXT,
      signature TEXT,
      method TEXT DEFAULT 'upi',
      method_details TEXT DEFAULT '',
      subtotal REAL NOT NULL,
      gst REAL NOT NULL,
      amount REAL NOT NULL,
      currency TEXT NOT NULL DEFAULT 'INR',
      status TEXT NOT NULL DEFAULT 'created' CHECK(status IN ('created', 'authorized', 'captured', 'failed', 'refunded')),
      auth_code_hash TEXT DEFAULT '',
      invoice_number TEXT UNIQUE NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      paid_at TEXT
    );

    CREATE TABLE IF NOT EXISTS ratings (
      id TEXT PRIMARY KEY,
      booking_id TEXT UNIQUE NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      driver_id TEXT REFERENCES drivers(id),
      driver_rating INTEGER NOT NULL CHECK(driver_rating BETWEEN 1 AND 5),
      comment TEXT DEFAULT '',
      co_passenger_badges TEXT DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sos_alerts (
      id TEXT PRIMARY KEY,
      booking_id TEXT REFERENCES bookings(id) ON DELETE SET NULL,
      user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      user_name TEXT NOT NULL,
      flight_number TEXT NOT NULL,
      vehicle_number TEXT NOT NULL,
      driver_name TEXT NOT NULL,
      location TEXT NOT NULL,
      lat REAL DEFAULT 19.0825,
      lng REAL DEFAULT 72.8510,
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'dispatched', 'resolved')),
      notes TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      resolved_at TEXT
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      actor_id TEXT,
      actor_role TEXT,
      action TEXT NOT NULL,
      target_type TEXT,
      target_id TEXT,
      details TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings(user_id);
    CREATE INDEX IF NOT EXISTS idx_bookings_pool ON bookings(pool_id);
    CREATE INDEX IF NOT EXISTS idx_payments_booking ON payments(booking_id);
    CREATE INDEX IF NOT EXISTS idx_payments_user ON payments(user_id);
    CREATE INDEX IF NOT EXISTS idx_sessions_jti ON sessions(token_jti);
    CREATE INDEX IF NOT EXISTS idx_sos_status ON sos_alerts(status);
    CREATE INDEX IF NOT EXISTS idx_pool_messages_pool ON pool_messages(pool_id);
    CREATE INDEX IF NOT EXISTS idx_verification_identifier ON verification_codes(identifier, purpose);
  `);

  // Safe migration for existing DBs
  const paymentCols = db.prepare("PRAGMA table_info(payments)").all().map((c) => c.name);
  if (!paymentCols.includes('auth_code_hash')) {
    db.exec("ALTER TABLE payments ADD COLUMN auth_code_hash TEXT DEFAULT ''");
  }
  const sessionCols = db.prepare("PRAGMA table_info(sessions)").all().map((c) => c.name);
  if (!sessionCols.includes('last_active_at')) {
    db.exec("ALTER TABLE sessions ADD COLUMN last_active_at TEXT DEFAULT ''");
    db.exec("UPDATE sessions SET last_active_at = created_at WHERE last_active_at = '' OR last_active_at IS NULL");
  }
}

export function withTransaction(fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function logAudit(actorId, actorRole, action, targetType, targetId, details = '') {
  const id = `AUD-${Date.now()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
  db.prepare(
    `INSERT INTO audit_logs (id, actor_id, actor_role, action, target_type, target_id, details)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(id, actorId || null, actorRole || 'system', action, targetType || '', targetId || '', details);
}
