/**
 * Global App State & Event Bus for SkyPool
 * Synchronizes Passenger, Driver, and Admin screens in real-time.
 */

import { MOCK_DRIVERS, MOCK_FLIGHTS, CO_PASSENGERS_POOL_CANDIDATES } from '../data/mockData';

const STORAGE_KEY = 'SKYPOOL_STATE_V3';
const GOOGLE_KEY_STORAGE = 'SKYPOOL_GOOGLE_API_KEY';
const DEFAULT_GOOGLE_KEY = 'AIzaSyDXvbCAcBCF706vmWGLky-A_46sU-r1w_o';

export function getStoredGoogleApiKey() {
  try {
    const saved = localStorage.getItem(GOOGLE_KEY_STORAGE);
    if (saved && saved.trim().length > 0) return saved.trim();
  } catch (e) {}
  return import.meta.env.VITE_GOOGLE_MAPS_API_KEY || DEFAULT_GOOGLE_KEY;
}

export function setStoredGoogleApiKey(key) {
  try {
    localStorage.setItem(GOOGLE_KEY_STORAGE, key || '');
  } catch (e) {}
}

const DEFAULT_GUEST_USER = {
  id: 'GUEST',
  name: 'Guest Traveler',
  phone: '',
  email: '',
  gender: '',
  avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
  flightNumber: '6E 204',
  pnr: '',
  seat: '',
  airline: 'IndiGo',
  origin: 'Delhi (DEL)',
  destinationAirport: 'Mumbai (BOM)',
  terminal: 'T2',
  pickupPillar: 'Pillar P7 (SkyPool Dedicated)',
  selectedDestination: {
    id: 'bandra',
    name: 'Bandra West (Linking Road / Carter Rd)',
    lat: 19.0607,
    lng: 72.8362,
    baseDistKm: 12.5,
    estSoloFare: 620,
    zone: 'Western Suburbs'
  },
  luggage: { large: 1, cabin: 1 },
  preferences: {
    womenOnly: false,
    silentRide: true,
    acOn: true,
    fastRoute: true
  },
  rideStatus: 'ready_to_book', // 'ready_to_book' | 'matching' | 'matched' | 'driver_assigned' | 'in_transit' | 'completed'
  soloFare: 620,
  poolFare: 360,
  savings: 260
};

const DEFAULT_STATE = {
  currentRole: 'passenger', // 'passenger' | 'driver' | 'admin' | 'simulator'
  isAuthenticated: false, // General public interface on first open
  googleApiKey: getStoredGoogleApiKey(),
  mapProvider: 'google', // 'google' | 'leaflet'
  user: DEFAULT_GUEST_USER,
  activePool: {
    id: 'POOL-6E204-BOM',
    flightNumber: '6E 204',
    terminal: 'T2',
    pickupBay: 'Pillar P7 (Arrivals Level 2)',
    driver: MOCK_DRIVERS[0],
    vehicleNumber: 'MH 02 FJ 4819',
    vehicleModel: 'Maruti Suzuki Ertiga',
    driverPhone: '+91 98201 44521',
    otp: '4821',
    status: 'ready_to_book',
    currentWaypointIndex: 0,
    totalDistanceKm: 18.2,
    etaMinutes: 12,
    passengers: []
  },
  driverState: {
    driverId: 'DRV-101',
    isOnline: true,
    terminal: 'T2',
    activeTrip: null,
    todayTrips: 4,
    todayEarnings: 3450
  },
  adminState: {
    drivers: MOCK_DRIVERS,
    pendingKYC: [
      {
        id: 'DRV-104',
        name: 'Amitabh Deshmukh',
        phone: '+91 99201 88320',
        vehicleModel: 'Toyota Innova Crysta',
        vehicleNumber: 'MH 04 ER 9931',
        licenseUrl: 'DL-MH042018892',
        permitStatus: 'Airport Commercial Permit Verified',
        experienceYears: 6,
        submittedAt: 'Today, 11:30 AM'
      }
    ],
    sosAlerts: []
  }
};

export function loadAppState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      parsed.googleApiKey = getStoredGoogleApiKey();
      return parsed;
    }
  } catch (e) {
    console.error('Error loading state from localStorage:', e);
  }
  return DEFAULT_STATE;
}

export function saveAppState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    window.dispatchEvent(new CustomEvent('skypool:state-updated', { detail: state }));
  } catch (e) {
    console.error('Error saving state:', e);
  }
}

export function resetAppState() {
  localStorage.removeItem(STORAGE_KEY);
  window.dispatchEvent(new CustomEvent('skypool:state-updated', { detail: DEFAULT_STATE }));
  return DEFAULT_STATE;
}
