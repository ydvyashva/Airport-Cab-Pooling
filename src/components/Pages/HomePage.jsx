import React, { useState, useEffect } from 'react';
import {
  Car, CheckCircle, ArrowRight, Navigation
} from 'lucide-react';
import BenefitsSection from '../BenefitsSection';
import TestimonialsSection from '../TestimonialsSection';
import FeaturedMakesSection from '../FeaturedMakesSection';
import { ridesApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const AIRPORT_TERMINAL_BG =
  'https://images.unsplash.com/photo-1570710891163-6d3b5c47248b?w=2500&auto=format&fit=crop&q=95';

export default function HomePage({
  onNavigate = () => {},
  onSelectMake = () => {}
}) {
  const { isAuthenticated } = useAuth();
  const [activeBooking, setActiveBooking] = useState(null);

  useEffect(() => {
    if (!isAuthenticated) {
      setActiveBooking(null);
      return;
    }
    ridesApi
      .getBookings()
      .then((res) => {
        const active = (res.bookings || []).find(
          (b) => b.status === 'driver_assigned' || b.status === 'in_transit' || b.status === 'confirmed'
        );
        setActiveBooking(active || null);
      })
      .catch(() => {});
  }, [isAuthenticated]);

  return (
    <div className="space-y-16 pb-12">
      {/* 1. Hero Section */}
      <section className="relative pt-12 pb-16 lg:pt-20 lg:pb-24 overflow-hidden bg-slate-100 border-b border-slate-200">
        <div className="absolute inset-0 z-0 pointer-events-none">
          <img
            src={AIRPORT_TERMINAL_BG}
            alt="International Airport Terminal"
            className="w-full h-full object-cover object-center opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-white/45 to-slate-50/90" />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          {activeBooking && (
            <div className="mb-10 bg-white border border-emerald-200 rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center space-x-3">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                <div className="text-xs">
                  <span className="font-bold text-slate-900">
                    Active Ride: {activeBooking.airportCode} → {activeBooking.destinationName}
                  </span>
                  <span className="text-slate-500 block sm:inline sm:ml-2">
                    Flight {activeBooking.flightNumber} • Pickup: {activeBooking.pool?.pickupBay || 'Dedicated Bay'} • OTP:{' '}
                    <strong className="font-mono text-sky-700">{activeBooking.boardingOtp}</strong>
                  </span>
                </div>
              </div>
              <button
                onClick={() => onNavigate('find-a-ride')}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl flex items-center justify-center space-x-1.5 cursor-pointer shrink-0"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>Open Live Trip</span>
              </button>
            </div>
          )}

          <div className="max-w-4xl mx-auto text-center space-y-6">
            <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-white border border-sky-200 shadow-sm">
              <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-semibold text-slate-700">Mumbai BOM • Delhi DEL • Bengaluru BLR</span>
              <span className="text-[10px] font-bold text-sky-700 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-full">
                Zero Surge
              </span>
            </div>

            <div className="space-y-4">
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-slate-900 leading-[1.12] drop-shadow-[0_2px_12px_rgba(255,255,255,0.95)]">
                Your Airport Ride,{' '}
                <span className="bg-gradient-to-r from-sky-600 via-blue-600 to-indigo-600 bg-clip-text text-transparent">
                  Shared & Affordable.
                </span>
              </h1>
              <p className="text-base sm:text-xl text-slate-800 font-semibold max-w-2xl mx-auto leading-relaxed drop-shadow-[0_1px_8px_rgba(255,255,255,0.95)]">
                Match with verified flyers arriving on your same flight heading along your corridor. Split the fare upfront, verify boarding with a 4-digit OTP, and download instant GST invoices.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-slate-800">
              <div className="flex items-center space-x-1.5 bg-white/85 backdrop-blur-sm px-3 py-1.5 rounded-full border border-white shadow-sm">
                <CheckCircle className="w-4 h-4 text-emerald-600" />
                <span className="font-semibold">Same-Flight PNR Verification</span>
              </div>
              <div className="flex items-center space-x-1.5 bg-white/85 backdrop-blur-sm px-3 py-1.5 rounded-full border border-white shadow-sm">
                <CheckCircle className="w-4 h-4 text-emerald-600" />
                <span className="font-semibold">Live Cab Chat & Route Map</span>
              </div>
              <div className="flex items-center space-x-1.5 bg-white/85 backdrop-blur-sm px-3 py-1.5 rounded-full border border-white shadow-sm">
                <CheckCircle className="w-4 h-4 text-emerald-600" />
                <span className="font-semibold">Save Up to 42% vs Solo Cabs</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-2">
              <button
                onClick={() => onNavigate('find-a-ride')}
                className="py-4 px-8 rounded-2xl bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-500 hover:to-blue-500 text-white font-extrabold text-sm sm:text-base flex items-center justify-center space-x-2 shadow-lg shadow-sky-600/25 transition cursor-pointer"
              >
                <span>Find a Shared Ride</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                onClick={() => onNavigate('how-it-works')}
                className="py-4 px-6 rounded-2xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 font-bold text-sm flex items-center justify-center space-x-2 shadow-sm transition cursor-pointer"
              >
                <span>How It Works</span>
              </button>

              <button
                onClick={() => onNavigate('fleet-makes')}
                className="py-4 px-6 rounded-2xl bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 font-bold text-sm flex items-center justify-center space-x-2 transition cursor-pointer"
              >
                <Car className="w-4 h-4 text-sky-600" />
                <span>Explore Fleet</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <FeaturedMakesSection onNavigate={onNavigate} onSelectMake={onSelectMake} />
      <BenefitsSection />
      <TestimonialsSection />

      {/* Bottom Action Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-r from-sky-600 to-blue-700 rounded-3xl p-8 sm:p-12 text-center shadow-xl shadow-sky-600/20 text-white">
          <div className="max-w-2xl mx-auto space-y-4">
            <h3 className="text-2xl sm:text-3xl font-black">
              Ready for Your Next Airport Transfer?
            </h3>
            <p className="text-sky-100 text-sm leading-relaxed">
              No surge pricing. No waiting in congested taxi queues. Verify your flight PNR and share your airport ride cleanly.
            </p>
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                onClick={() => onNavigate('find-a-ride')}
                className="py-3.5 px-8 rounded-xl bg-white hover:bg-sky-50 text-sky-700 font-extrabold text-sm flex items-center space-x-2 transition shadow-md cursor-pointer"
              >
                <span>Find Available Rides</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => onNavigate('how-it-works')}
                className="py-3.5 px-6 rounded-xl bg-sky-500/40 hover:bg-sky-500/60 text-white border border-white/30 font-bold text-sm transition cursor-pointer"
              >
                Read How It Works
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
