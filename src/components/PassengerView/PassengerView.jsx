import React, { useState } from 'react';
import {
  Plane, MapPin, Luggage, Users, Shield, Clock,
  ArrowRight, Phone, MessageSquare, AlertTriangle, Share2,
  CheckCircle, Sparkles, Navigation, CreditCard, Star, ChevronDown,
  Search, LogIn, Lock, Ticket, HelpCircle, XCircle, RotateCcw
} from 'lucide-react';
import MapView from '../MapView';
import SOSModal from '../SOSModal';
import PaymentModal from '../PaymentModal';
import RatingModal from '../RatingModal';
import HeroSection from '../HeroSection';
import HowItWorksSection from '../HowItWorksSection';
import BenefitsSection from '../BenefitsSection';
import TestimonialsSection from '../TestimonialsSection';
import { MOCK_FLIGHTS, POPULAR_DESTINATIONS, AIRPORTS } from '../../data/mockData';
import { calculateSoloFare, calculatePoolFareSplit } from '../../services/fareCalculator';
import confetti from 'canvas-confetti';

export default function PassengerView({
  appState,
  onUpdateState,
  onOpenAuthModal = () => {},
  onOpenApiKeyModal = () => {}
}) {
  const { user, activePool, isAuthenticated, googleApiKey, mapProvider } = appState;
  const airport = AIRPORTS.find(a => a.id === user.selectedDestination?.airportId) || AIRPORTS[0];

  const [selectedFlight, setSelectedFlight] = useState(
    MOCK_FLIGHTS.find(f => f.id === user.flightNumber) || MOCK_FLIGHTS[0]
  );
  const [selectedDest, setSelectedDest] = useState(user.selectedDestination || POPULAR_DESTINATIONS.BOM[0]);
  const [largeBags, setLargeBags] = useState(user.luggage?.large || 1);
  const [cabinBags, setCabinBags] = useState(user.luggage?.cabin || 1);
  const [womenOnly, setWomenOnly] = useState(user.preferences?.womenOnly || false);
  const [isMatching, setIsMatching] = useState(false);
  const [sosOpen, setSosOpen] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [ratingOpen, setRatingOpen] = useState(false);
  const [tripSharedNotice, setTripSharedNotice] = useState(false);

  // Dynamic solo & pool fare calculations
  const soloFare = calculateSoloFare(selectedDest.baseDistKm);
  const estimatedPoolFare = Math.round(soloFare * (womenOnly ? 0.62 : 0.58));
  const estimatedSavings = soloFare - estimatedPoolFare;

  // Booking Flow Triggered from Search Form
  const handleFindRidesFromForm = (formData) => {
    if (!isAuthenticated) {
      onOpenAuthModal('login');
      return;
    }

    if (formData.destination) {
      setSelectedDest(formData.destination);
    }

    setIsMatching(true);

    // Scroll to top to see matching animation
    window.scrollTo({ top: 0, behavior: 'smooth' });

    setTimeout(() => {
      setIsMatching(false);
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.5 }
      });

      onUpdateState({
        ...appState,
        user: {
          ...user,
          flightNumber: selectedFlight.id,
          selectedDestination: formData.destination || selectedDest,
          luggage: formData.luggage || { large: largeBags, cabin: cabinBags },
          preferences: { ...user.preferences, womenOnly: formData.womenOnly ?? womenOnly },
          rideStatus: 'driver_assigned',
          soloFare: formData.soloFare || soloFare,
          poolFare: formData.poolFare || estimatedPoolFare,
          savings: formData.estimatedSavings || estimatedSavings
        },
        activePool: {
          ...activePool,
          flightNumber: selectedFlight.id,
          status: 'driver_assigned',
          pickupBay: selectedFlight.pickupZone || 'Pillar P7 (SkyPool Dedicated)'
        }
      });
    }, 1200);
  };

  const handleCancelRide = () => {
    onUpdateState({
      ...appState,
      user: {
        ...user,
        rideStatus: 'ready_to_book'
      },
      activePool: {
        ...activePool,
        status: 'ready_to_book'
      }
    });
  };

  const handleShareTrip = () => {
    setTripSharedNotice(true);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(`https://skypool.airport/track/${activePool?.id || 'POOL-6E204'}`);
    }
    setTimeout(() => setTripSharedNotice(false), 3000);
  };

  const isRideActive = user.rideStatus === 'driver_assigned' || user.rideStatus === 'in_transit';

  return (
    <div className="space-y-12">
      
      {/* If Ride is Active: Display the Live Airport Cab Tracker */}
      {isRideActive && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
          <div className="bg-gradient-to-r from-blue-950 via-slate-900 to-indigo-950 border border-blue-500/40 rounded-3xl p-6 shadow-2xl space-y-6 animate-in fade-in duration-300">
            
            {/* Top Active Status Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
              <div className="flex items-center space-x-3">
                <span className="flex h-3 w-3 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500" />
                </span>
                <div>
                  <h2 className="text-lg font-black text-white">Active Airport Cab Pool</h2>
                  <p className="text-xs text-slate-300">Same-Flight Pool • {activePool.flightNumber || '6E 204'}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="bg-sky-500/20 border border-sky-500/30 text-sky-300 px-3 py-1.5 rounded-xl font-mono text-xs font-bold flex items-center space-x-1.5">
                  <Ticket className="w-3.5 h-3.5" />
                  <span>Boarding OTP: {activePool.otp || '4821'}</span>
                </div>
                <button
                  onClick={handleCancelRide}
                  className="px-3 py-1.5 bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 rounded-xl text-xs font-semibold flex items-center space-x-1 transition"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Cancel Ride</span>
                </button>
              </div>
            </div>

            {/* Split Grid: Driver & Pickup Info vs Live Route Map */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              
              {/* Left Column: Driver, Pillar, Split breakdown */}
              <div className="lg:col-span-5 space-y-4">
                
                {/* Driver Profile */}
                <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 flex items-center justify-between">
                  <div className="flex items-center space-x-3.5">
                    <img
                      src={activePool.driver.avatar}
                      alt={activePool.driver.name}
                      className="w-12 h-12 rounded-xl object-cover border border-slate-700 shadow"
                    />
                    <div>
                      <h4 className="text-sm font-bold text-white flex items-center space-x-1.5">
                        <span>{activePool.driver.name}</span>
                        <span className="text-[11px] text-amber-400 flex items-center font-mono">
                          <Star className="w-3 h-3 fill-amber-400 mr-0.5" />
                          {activePool.driver.rating}
                        </span>
                      </h4>
                      <p className="text-xs text-slate-300 font-mono">{activePool.driver.vehicleModel}</p>
                      <span className="text-xs text-emerald-400 font-bold tracking-wider font-mono">
                        {activePool.driver.vehicleNumber}
                      </span>
                    </div>
                  </div>

                  <a
                    href={`tel:${activePool.driverPhone}`}
                    className="p-3 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 border border-emerald-500/30 rounded-xl transition"
                    title="Call Driver"
                  >
                    <Phone className="w-4 h-4" />
                  </a>
                </div>

                {/* Pickup Pillar Zone */}
                <div className="bg-amber-500/10 border border-amber-500/25 rounded-2xl p-4 flex items-start space-x-3 text-xs">
                  <MapPin className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-extrabold text-amber-200 block text-sm">
                      Meet at {activePool.pickupBay}
                    </span>
                    <p className="text-slate-300 mt-1">
                      Exit Arrivals Level 2. Follow SkyPool blue overhead signage to Pillar P7. Your driver Sunil is waiting.
                    </p>
                  </div>
                </div>

                {/* Fair Fare Split Summary */}
                <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
                    <span>Fare Split</span>
                    <span className="text-emerald-400 font-bold">You Saved ₹{user.savings || estimatedSavings}</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-center">
                    <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800">
                      <span className="text-[10px] text-slate-500 block">Solo Cab Rate</span>
                      <span className="text-sm font-bold text-slate-400 line-through">₹{user.soloFare || soloFare}</span>
                    </div>
                    <div className="bg-emerald-950/40 p-2.5 rounded-xl border border-emerald-500/30">
                      <span className="text-[10px] text-emerald-400 block font-semibold">Your Split Fare</span>
                      <span className="text-base font-extrabold text-emerald-400">₹{user.poolFare || estimatedPoolFare}</span>
                    </div>
                  </div>

                  {/* Actions: SOS, Share Trip, Pay */}
                  <div className="flex items-center space-x-2 pt-1">
                    <button
                      onClick={() => setSosOpen(true)}
                      className="flex-1 py-2.5 bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/40 text-rose-300 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 transition"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>SOS Alert</span>
                    </button>
                    <button
                      onClick={handleShareTrip}
                      className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 transition"
                    >
                      <Share2 className="w-3.5 h-3.5 text-sky-400" />
                      <span>{tripSharedNotice ? 'Link Copied!' : 'Share Trip'}</span>
                    </button>
                    <button
                      onClick={() => setPaymentOpen(true)}
                      className="flex-1 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold rounded-xl text-xs flex items-center justify-center space-x-1.5 shadow transition"
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      <span>Pay / End</span>
                    </button>
                  </div>
                </div>

              </div>

              {/* Right Column: Live Map */}
              <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl">
                <div className="flex items-center justify-between mb-3 text-xs">
                  <div className="flex items-center space-x-2">
                    <Navigation className="w-4 h-4 text-sky-400" />
                    <span className="font-bold text-white uppercase tracking-wider">Live Corridor Route</span>
                  </div>
                  <span className="text-slate-400 font-mono">BOM T2 → {selectedDest.name}</span>
                </div>

                <MapView
                  mapProvider={mapProvider}
                  googleApiKey={googleApiKey}
                  airport={airport}
                  cabLocation={activePool?.driver?.currentLocation}
                  stops={activePool?.passengers || [selectedDest]}
                  currentUserDrop={selectedDest}
                  onOpenApiKeyModal={onOpenApiKeyModal}
                  className="h-[360px] w-full rounded-xl border border-slate-800"
                />
              </div>

            </div>
          </div>
        </section>
      )}

      {/* 2. Hero Section (Includes Headline, Subtitle, Airport Pickup Search Form, Visual) */}
      <HeroSection
        onFindRides={handleFindRidesFromForm}
        selectedAirportId={airport.id}
        onSelectAirport={(id) => {
          const found = AIRPORTS.find(a => a.id === id);
          if (found && POPULAR_DESTINATIONS[id]?.length > 0) {
            setSelectedDest(POPULAR_DESTINATIONS[id][0]);
          }
        }}
        isAuthenticated={isAuthenticated}
        onOpenAuthModal={onOpenAuthModal}
      />

      {/* 4. How It Works Section */}
      <HowItWorksSection
        onGetStarted={() => {
          const el = document.getElementById('booking-search');
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }}
      />

      {/* 5. Benefits Section */}
      <BenefitsSection />

      {/* 6. Testimonials Section */}
      <TestimonialsSection />

      {/* Modals */}
      <SOSModal
        isOpen={sosOpen}
        onClose={() => setSosOpen(false)}
        activePool={activePool}
        user={user}
      />

      <PaymentModal
        isOpen={paymentOpen}
        onClose={() => setPaymentOpen(false)}
        user={user}
        activePool={activePool}
        onPaymentSuccess={() => {
          onUpdateState({
            ...appState,
            user: { ...user, isPaid: true, rideStatus: 'completed' }
          });
          setRatingOpen(true);
        }}
      />

      <RatingModal
        isOpen={ratingOpen}
        onClose={() => {
          setRatingOpen(false);
          handleCancelRide();
        }}
        activePool={activePool}
        onSubmitRating={(result) => {
          setRatingOpen(false);
          handleCancelRide();
        }}
      />

    </div>
  );
}
