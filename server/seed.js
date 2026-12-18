import bcrypt from 'bcryptjs';
import { db, withTransaction } from './db.js';

export function seedDatabase() {
  const userCount = db.prepare('SELECT COUNT(*) AS cnt FROM users').get().cnt;
  if (userCount > 0) {
    return;
  }

  const demoPasswordHash = bcrypt.hashSync('SkyPool@2026', 10);

  withTransaction(() => {
    const insertUser = db.prepare(`
      INSERT INTO users (id, name, email, phone, password_hash, role, gender, avatar, flight_number, pnr, emergency_contact_name, emergency_contact_phone, is_verified)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `);

    // Passengers
    insertUser.run(
      'USR-ME',
      'Aaditya Verma',
      'aaditya@skypool.in',
      '+91 98200 12345',
      demoPasswordHash,
      'passenger',
      'Male',
      'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
      '6E 204',
      '6E88V9',
      'Rohan Verma',
      '+91 98200 99881'
    );

    insertUser.run(
      'USR-SNEHA',
      'Sneha Patel',
      'sneha@skypool.in',
      '+91 98199 87654',
      demoPasswordHash,
      'passenger',
      'Female',
      'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
      '6E 204',
      '6E91SP',
      'Meera Patel',
      '+91 98199 11223'
    );

    insertUser.run(
      'USR-PRIYANKA',
      'Priyanka Sen',
      'priyanka@skypool.in',
      '+91 98201 77412',
      demoPasswordHash,
      'passenger',
      'Female',
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      '6E 204',
      '6EX90L',
      'Anil Sen',
      '+91 98201 00112'
    );

    // Drivers
    insertUser.run(
      'USR-DRV-101',
      'Rajesh Sharma',
      'driver@skypool.in',
      '+91 98201 44521',
      demoPasswordHash,
      'driver',
      'Male',
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
      '6E 204',
      '',
      'Operations Desk',
      '+91 22 6685 1010'
    );

    insertUser.run(
      'USR-DRV-102',
      'Suresh Patil',
      'suresh.driver@skypool.in',
      '+91 98702 33190',
      demoPasswordHash,
      'driver',
      'Male',
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
      'AI 805',
      '',
      'Operations Desk',
      '+91 22 6685 1010'
    );

    insertUser.run(
      'USR-DRV-103',
      'Sunita Gaikwad',
      'sunita.driver@skypool.in',
      '+91 98199 12345',
      demoPasswordHash,
      'driver',
      'Female',
      'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
      'UK 975',
      '',
      'Operations Desk',
      '+91 22 6685 1010'
    );

    // Pending KYC Applicant
    insertUser.run(
      'USR-DRV-104',
      'Amitabh Deshmukh',
      'amitabh.applicant@skypool.in',
      '+91 99201 88320',
      demoPasswordHash,
      'passenger',
      'Male',
      'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80',
      '6E 204',
      '',
      '',
      ''
    );

    // Airport Operations Admin
    insertUser.run(
      'USR-ADMIN-1',
      'Vikramaditya Rao (Airport Ops)',
      'admin@skypool.in',
      '+91 98200 00001',
      demoPasswordHash,
      'admin',
      'Male',
      'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=150&auto=format&fit=crop&q=80',
      'ALL',
      '',
      'CSMIA Security Command',
      '112'
    );

    // Drivers table
    const insertDriver = db.prepare(`
      INSERT INTO drivers (id, user_id, vehicle_make, vehicle_model, vehicle_number, vehicle_color, category, luggage_capacity, seats_available, license_number, permit_status, kyc_status, is_online, terminal, airport_code, rating, total_trips, earnings_today, trips_today, lat, lng)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertDriver.run('DRV-101', 'USR-DRV-101', 'Maruti Suzuki', 'Maruti Suzuki Ertiga (7-Seater)', 'MH 02 FJ 4819', 'Silver Metallic', 'SkyPool XL / Prime', '3 Large Bags + 3 Cabin Bags', 4, 'DL-MH0220174819', 'Airport Commercial Permit Verified', 'approved', 1, 'T2', 'BOM', 4.92, 1840, 3450, 4, 19.0902, 72.8628);
    insertDriver.run('DRV-102', 'USR-DRV-102', 'Hyundai', 'Hyundai Aura Sedan', 'MH 03 CN 7721', 'Polar White', 'SkyPool Sedan', '2 Large Bags + 2 Cabin Bags', 3, 'DL-MH0320197721', 'Airport Commercial Permit Verified', 'approved', 1, 'T2', 'BOM', 4.88, 1210, 2680, 3, 19.0910, 72.8640);
    insertDriver.run('DRV-103', 'USR-DRV-103', 'Honda', 'Honda Amaze (Women-Only Shield)', 'MH 01 DK 9023', 'Golden Pearl', 'SkyPool Women-Only / Shield', '2 Large Bags + 2 Cabin Bags', 3, 'DL-MH0120189023', 'Airport Commercial Permit Verified', 'approved', 1, 'T2', 'BOM', 4.97, 940, 3120, 3, 19.0895, 72.8615);
    insertDriver.run('DRV-104', 'USR-DRV-104', 'Toyota', 'Toyota Innova Crysta', 'MH 04 ER 9931', 'Attitude Black', 'SkyPool XL / Prime', '4 Large Bags + 4 Cabin Bags', 6, 'DL-MH042018892', 'Airport Commercial Permit Verified', 'pending', 0, 'T2', 'BOM', 4.85, 420, 0, 0, 19.0900, 72.8620);

    // Flights
    const insertFlight = db.prepare(`
      INSERT INTO flights (id, flight_number, airline, origin, destination, airport_code, terminal, gate, baggage_belt, pickup_zone, status, scheduled_landing, estimated_landing, aircraft)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertFlight.run('6E-204', '6E 204', 'IndiGo', 'Delhi (DEL)', 'Mumbai (BOM)', 'BOM', 'T2', '42B', 'Belt 04', 'Pillar P7 (SkyPool Dedicated)', 'Landed', '14:15', '14:10', 'Airbus A321neo');
    insertFlight.run('AI-805', 'AI 805', 'Air India', 'Bengaluru (BLR)', 'Mumbai (BOM)', 'BOM', 'T2', '36A', 'Belt 06', 'Pillar P7 (SkyPool Dedicated)', 'Taxiing', '14:25', '14:22', 'Airbus A320neo');
    insertFlight.run('UK-975', 'UK 975', 'Vistara', 'Delhi (DEL)', 'Mumbai (BOM)', 'BOM', 'T2', '48', 'Belt 02', 'Pillar P6 (Rideshare)', 'Approaching', '14:40', '14:40', 'Boeing 737-800');
    insertFlight.run('QP-1311', 'QP 1311', 'Akasa Air', 'Goa (GOI)', 'Mumbai (BOM)', 'BOM', 'T1', '12', 'Belt 01', 'Terminal 1 Bay 3', 'Scheduled', '14:55', '15:02', 'Boeing 737 MAX 8');
    insertFlight.run('6E-512', '6E 512', 'IndiGo', 'Mumbai (BOM)', 'Delhi (DEL)', 'DEL', 'T3', '19A', 'Belt 07', 'Pillar 12 (Multi-Level)', 'Landed', '15:10', '15:05', 'Airbus A321neo');
    insertFlight.run('AI-503', 'AI 503', 'Air India', 'Delhi (DEL)', 'Bengaluru (BLR)', 'BLR', 'T2', '08', 'Belt 03', 'Pillar G5 (Garden Terminal)', 'Landed', '15:30', '15:25', 'Airbus A320neo');

    // Seed Active Pools
    const insertPool = db.prepare(`
      INSERT INTO pools (id, flight_number, airport_code, terminal, pickup_bay, driver_id, vehicle_number, vehicle_model, otp, status, women_only, total_distance_km, eta_minutes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertPool.run('POOL-6E204-BOM', '6E 204', 'BOM', 'T2', 'Pillar P7 (Arrivals Level 2)', 'DRV-101', 'MH 02 FJ 4819', 'Maruti Suzuki Ertiga (7-Seater)', '4821', 'driver_assigned', 0, 18.2, 8);
    insertPool.run('POOL-AI805-BOM', 'AI 805', 'BOM', 'T2', 'Pillar P6 (Rideshare)', 'DRV-102', 'MH 03 CN 7721', 'Hyundai Aura Sedan', '7319', 'forming', 0, 14.5, 11);
    insertPool.run('POOL-UK975-WOMEN', 'UK 975', 'BOM', 'T2', 'Pillar P7 (Women-Only Shield)', 'DRV-103', 'MH 01 DK 9023', 'Honda Amaze (Women-Only Shield)', '6190', 'forming', 1, 15.8, 14);

    // Seed Co-Passenger Booking in POOL-6E204-BOM so driver manifest has realistic co-riders
    db.prepare(`
      INSERT INTO bookings (id, user_id, pool_id, airport_code, flight_number, pnr, destination_id, destination_name, dest_lat, dest_lng, travel_date, departure_time, seats, luggage_large, luggage_cabin, women_only, silent_ride, ac_on, preferred_make, solo_fare, pool_fare, savings, gst_amount, total_amount, status, payment_status, boarding_otp)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      'BKG-SEED-001',
      'USR-PRIYANKA',
      'POOL-6E204-BOM',
      'BOM',
      '6E 204',
      '6EX90L',
      'bkc',
      'BKC (Bandra Kurla Complex - Financial Centre)',
      19.0657,
      72.8683,
      new Date().toISOString().split('T')[0],
      'now',
      1,
      0,
      1,
      0,
      1,
      1,
      'Maruti Suzuki Ertiga',
      510,
      295,
      215,
      15,
      310,
      'driver_assigned',
      'paid',
      '4821'
    );

    db.prepare(`
      INSERT INTO payments (id, booking_id, user_id, gateway, order_id, payment_id, signature, method, method_details, subtotal, gst, amount, currency, status, invoice_number, paid_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'INR', 'captured', ?, datetime('now'))
    `).run(
      'PAY-SEED-001',
      'BKG-SEED-001',
      'USR-PRIYANKA',
      'skypool_razorpay',
      'order_SKPSEED001',
      'pay_SKPSEED001',
      'verified_seed_sig',
      'upi',
      'priyanka.sen@okicici',
      295,
      15,
      310,
      'INV-SKP-2026-0001'
    );
  });
}
