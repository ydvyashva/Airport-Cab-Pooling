import React, { useState, useEffect, useCallback } from 'react';
import {
  Plane, MapPin, Users, Phone, AlertTriangle, Share2,
  CheckCircle2, Navigation, CreditCard, Star, Ticket, XCircle, Luggage
} from 'lucide-react';
import BookingSearchForm from '../BookingSearchForm';
import MapView from '../MapView';
import SOSModal from '../SOSModal';
import PaymentModal from '../PaymentModal';
import RatingModal from '../RatingModal';
import PoolChat from '../PoolChat';
import { POPULAR_DESTINATIONS, AIRPORTS, MOCK_FLIGHTS } from '../../data/mockData';
import { calculateSoloFare } from '../../services/fareCalculator';
import { ridesApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import confetti from 'canvas-confetti';

export default function FindRidePage({
  googleApiKey,
  mapProvider,
  onOpenAuthModal = () => {},
  onOpenApiKeyModal = () => {},
  selectedVehicleMake = null,
  onClearVehicleMake = () => {},
  initialBookingDraft = null,
  onClearBookingDraft = () => {},
  onNavigate = () => {}
}) {
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [selectedAirportId, setSelectedAirportId] = useState(initialBookingDraft?.airportCode || 'BOM');
  const airport = AIRPORTS.find((a) => a.id === selectedAirportId) || AIRPORTS[0];

  const [flights, setFlights] = useState(MOCK_FLIGHTS);
  const [selectedFlight, setSelectedFlight] = useState(MOCK_FLIGHTS[0]);
  const [pnrInput, setPnrInput] = useState(user?.pnr || '');
  const [selectedDest, setSelectedDest] = useState(
    initialBookingDraft?.destination || POPULAR_DESTINATIONS[initialBookingDraft?.airportCode || 'BOM']?.[0] || POPULAR_DESTINATIONS.BOM[0]
  );
  const [womenOnlyPref, setWomenOnlyPref] = useState(Boolean(initialBookingDraft?.womenOnly));
  const [largeBags, setLargeBags] = useState(1);
  const [cabinBags, setCabinBags] = useState(1);
  const [waitingFlyers, setWaitingFlyers] = useState([]);

  const [activeBooking, setActiveBooking] = useState(null);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [isMatching, setIsMatching] = useState(false);

  const [sosOpen, setSosOpen] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [ratingOpen, setRatingOpen] = useState(false);
  const [tripSharedNotice, setTripSharedNotice] = useState(false);

  useEffect(() => {
    if (user?.pnr) setPnrInput(user.pnr);
  }, [user?.pnr]);

  useEffect(() => {
    if (initialBookingDraft?.airportCode) {
      setSelectedAirportId(initialBookingDraft.airportCode);
    }
    if (initialBookingDraft?.destination) {
      setSelectedDest(initialBookingDraft.destination);
    }
    if (initialBookingDraft?.womenOnly !== undefined) {
      setWomenOnlyPref(Boolean(initialBookingDraft.womenOnly));
    }
  }, [initialBookingDraft]);

  useEffect(() => {
    ridesApi
      .getFlights(selectedAirportId)
      .then((res) => {
        if (res.flights?.length > 0) {
          setFlights(res.flights);
          const preferred = initialBookingDraft?.flightNumber
            ? res.flights.find((f) => f.flightNumber === initialBookingDraft.flightNumber)
            : null;
          setSelectedFlight(preferred || res.flights[0]);
          if (preferred && onClearBookingDraft) {
            onClearBookingDraft();
          }
        }
      })
      .catch(() => {});
  }, [selectedAirportId]);

  useEffect(() => {
    if (!selectedFlight?.flightNumber) return;
    ridesApi
      .getPoolPreview(selectedFlight.flightNumber)
      .then((res) => setWaitingFlyers(res.waitingFlyers || []))
      .catch(() => setWaitingFlyers([]));
  }, [selectedFlight?.flightNumber]);

  const loadMyActiveBooking = useCallback(async (opts = {}) => {
    if (!isAuthenticated) {
      setActiveBooking(null);
      return;
    }
    if (!opts.silent) setLoadingBookings(true);
    try {
      const res = await ridesApi.getBookings();
      const active = (res.bookings || []).find(
        (b) => b.status === 'driver_assigned' || b.status === 'in_transit' || b.status === 'confirmed'
      );
      setActiveBooking(active || null);
    } catch {
      if (!opts.silent) setActiveBooking(null);
    } finally {
      if (!opts.silent) setLoadingBookings(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadMyActiveBooking();
  }, [loadMyActiveBooking]);

  useEffect(() => {
    if (!activeBooking?.id) return;
    const timer = setInterval(() => {
      loadMyActiveBooking({ silent: true });
    }, 8000);
    return () => clearInterval(timer);
  }, [activeBooking?.id, loadMyActiveBooking]);

  const soloFare = calculateSoloFare(selectedDest.baseDistKm || 12);
  const estimatedPoolFare = Math.round(soloFare * 0.58);

  const handleFindRidesFromForm = async (formData) => {
    if (!isAuthenticated) {
      onOpenAuthModal('login');
      return;
    }

    const effectivePnr = (pnrInput || '').trim().toUpperCase();
    if (effectivePnr.length < 4) {
      showToast('Please enter your Flight PNR (at least 4 characters) before booking.', 'error');
      return;
    }

    const dest = formData.destination || selectedDest;
    setSelectedDest(dest);
    setIsMatching(true);

    try {
      const res = await ridesApi.createBooking({
        airportCode: selectedAirportId,
        flightNumber: selectedFlight.flightNumber,
        pnr: effectivePnr,
        destination: dest,
        travelDate: formData.travelDate || new Date().toISOString().split('T')[0],
        departureTime: formData.departureTime || 'now',
        seats: formData.passengersCount || 1,
        luggage: { large: largeBags, cabin: cabinBags },
        womenOnly: Boolean(formData.womenOnly),
        silentRide: true,
        acOn: true,
        preferredMake: selectedVehicleMake ? `${selectedVehicleMake.brand} ${selectedVehicleMake.model}` : ''
      });

      setActiveBooking(res.booking);
      showToast(`Ride matched! Boarding OTP: ${res.booking.boardingOtp}. Complete payment to confirm.`, 'success');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      try {
        confetti({ particleCount: 70, spread: 65, origin: { y: 0.5 } });
      } catch {}
    } catch (err) {
      showToast(err.message || 'Could not create booking.', 'error');
    } finally {
      setIsMatching(false);
    }
  };

  const handleCancelRide = async () => {
    if (!activeBooking?.id) return;
    try {
      await ridesApi.cancelBooking(activeBooking.id);
      showToast(
        activeBooking.paymentStatus === 'paid'
          ? 'Ride cancelled & refund initiated automatically.'
          : 'Ride reservation cancelled.',
        'info'
      );
      setActiveBooking(null);
      loadMyActiveBooking();
    } catch (err) {
      showToast(err.message || 'Could not cancel ride.', 'error');
    }
  };

  const handleShareTrip = () => {
    setTripSharedNotice(true);
    const trackText = `SkyPool Live Ride • Flight ${activeBooking?.flightNumber} • Cab ${activeBooking?.pool?.vehicleNumber} • Pickup: ${activeBooking?.pool?.pickupBay}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(trackText);
    }
    showToast('Trip details copied to clipboard!', 'success');
    setTimeout(() => setTripSharedNotice(false), 3000);
  };

  const activePool = activeBooking?.pool;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2 text-xs font-bold text-sky-600 uppercase tracking-wider mb-1">
            <Plane className="w-3.5 h-3.5 -rotate-45" />
            <span>Same-Flight Verified Booking</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Find Your Airport Ride
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Enter your flight & PNR, choose your drop zone, and split the ride fairly.
          </p>
        </div>

        <div className="bg-white border border-slate-200 px-4 py-2.5 rounded-2xl flex items-center space-x-3 text-xs shadow-sm">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          <div>
            <span className="text-slate-500 block text-[10px]">Selected Flight:</span>
            <span className="font-bold text-slate-900">
              {selectedFlight.flightNumber} ({selectedFlight.origin})
            </span>
          </div>
          <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold px-2 py-0.5 rounded text-[10px]">
            {selectedFlight.status}
          </span>
        </div>
      </div>

      {/* Selected Vehicle Make Banner */}
      {selectedVehicleMake && (
        <div className="bg-sky-50 border border-sky-200 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
          <div className="flex items-center space-x-3.5">
            <img
              src={selectedVehicleMake.image}
              alt={selectedVehicleMake.model}
              className="w-16 h-12 rounded-xl object-cover border border-sky-200 shrink-0"
            />
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-sky-700 bg-white border border-sky-200 px-2 py-0.5 rounded-full">
                  Preferred: {selectedVehicleMake.brand}
                </span>
                <span className="text-xs font-bold text-slate-900">{selectedVehicleMake.model}</span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                {selectedVehicleMake.class} • {selectedVehicleMake.seats} • ₹{selectedVehicleMake.ratePerKm}/km
              </p>
            </div>
          </div>
          <button
            onClick={onClearVehicleMake}
            className="text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white px-3 py-1.5 rounded-lg border border-slate-200 cursor-pointer"
          >
            Clear Preference
          </button>
        </div>
      )}

      {loadingBookings ? (
        <div className="bg-white border border-slate-200 rounded-3xl p-10 text-center text-xs text-slate-500 shadow-sm">
          Loading your active airport rides...
        </div>
      ) : activeBooking ? (
        /* ACTIVE RIDE COCKPIT */
        <div className="bg-white border border-sky-200 rounded-3xl p-6 shadow-xl space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <div className="flex items-center space-x-3">
              <span className="flex h-3 w-3 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500" />
              </span>
              <div>
                <h2 className="text-lg font-black text-slate-900">
                  {activeBooking.status === 'in_transit' ? 'Trip In Progress' : 'Ride Confirmed & Driver Assigned'}
                </h2>
                <p className="text-xs text-slate-500">
                  Booking {activeBooking.id} • Flight {activeBooking.flightNumber} • PNR {activeBooking.pnr}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="bg-sky-50 border border-sky-200 text-sky-800 px-3.5 py-1.5 rounded-xl font-mono text-xs font-bold flex items-center space-x-1.5">
                <Ticket className="w-3.5 h-3.5" />
                <span>Boarding OTP: {activeBooking.boardingOtp}</span>
              </div>
              {activeBooking.paymentStatus === 'paid' ? (
                <span className="px-3 py-1.5 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl text-xs font-bold flex items-center space-x-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Paid ₹{activeBooking.totalAmount}</span>
                </span>
              ) : (
                <button
                  onClick={() => setPaymentOpen(true)}
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow-sm cursor-pointer"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>Complete Payment: ₹{activeBooking.totalAmount}</span>
                </button>
              )}
              <button
                onClick={handleCancelRide}
                className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 rounded-xl text-xs font-semibold flex items-center space-x-1 transition cursor-pointer"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Cancel</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 space-y-4">
              {activePool?.driver && (
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex items-center justify-between">
                  <div className="flex items-center space-x-3.5">
                    <img
                      src={activePool.driver.avatar}
                      alt={activePool.driver.name}
                      className="w-12 h-12 rounded-xl object-cover border border-slate-200"
                    />
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 flex items-center space-x-1.5">
                        <span>{activePool.driver.name}</span>
                        <span className="text-[11px] text-amber-600 flex items-center font-mono">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400 mr-0.5" />
                          {activePool.driver.rating}
                        </span>
                      </h4>
                      <p className="text-xs text-slate-600">{activePool.driver.vehicleModel}</p>
                      <span className="text-xs text-emerald-700 font-bold tracking-wider font-mono">
                        {activePool.driver.vehicleNumber}
                      </span>
                    </div>
                  </div>
                  <a
                    href={`tel:${activePool.driver.phone}`}
                    className="p-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-xl transition"
                    title="Call Driver"
                  >
                    <Phone className="w-4 h-4" />
                  </a>
                </div>
              )}

              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start space-x-3 text-xs">
                <MapPin className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-extrabold text-amber-900 block text-sm">
                    Meet at {activePool?.pickupBay || 'Pillar P7'}
                  </span>
                  <p className="text-amber-800 mt-1">
                    Share boarding OTP <strong className="font-mono">{activeBooking.boardingOtp}</strong> with your captain. Drop: {activeBooking.destinationName}.
                  </p>
                </div>
              </div>

              {activePool?.passengers?.length > 0 && (
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                    <span>Pool Manifest ({activePool.passengers.length} Flyers)</span>
                    <span className="text-emerald-700">Saved ₹{activeBooking.savings}</span>
                  </div>
                  {activePool.passengers.map((p) => (
                    <div key={p.id} className="flex items-center justify-between text-xs bg-white p-2.5 rounded-xl border border-slate-200">
                      <div className="flex items-center space-x-2">
                        <img src={p.avatar} alt={p.name} className="w-7 h-7 rounded-full object-cover" />
                        <div>
                          <span className="font-bold text-slate-900 block">
                            {p.name} {p.isCurrentRider ? '(You)' : ''}
                          </span>
                          <span className="text-[10px] text-slate-500">{p.destination}</span>
                        </div>
                      </div>
                      <span className="font-mono text-emerald-700 font-bold">₹{p.fare}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
                <div className="grid grid-cols-2 gap-2 text-center">
                  <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                    <span className="text-[10px] text-slate-500 block">Solo Cab Rate</span>
                    <span className="text-sm font-bold text-slate-400 line-through">₹{activeBooking.soloFare}</span>
                  </div>
                  <div className="bg-emerald-50 p-2.5 rounded-xl border border-emerald-200">
                    <span className="text-[10px] text-emerald-700 block font-semibold">Total Incl. GST</span>
                    <span className="text-base font-extrabold text-emerald-700">₹{activeBooking.totalAmount}</span>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => setSosOpen(true)}
                    className="flex-1 py-2.5 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 transition cursor-pointer"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>SOS</span>
                  </button>
                  <button
                    onClick={handleShareTrip}
                    className="flex-1 py-2.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 transition cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5 text-sky-600" />
                    <span>{tripSharedNotice ? 'Copied!' : 'Share'}</span>
                  </button>
                  <button
                    onClick={() => setPaymentOpen(true)}
                    className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs flex items-center justify-center space-x-1.5 shadow-sm transition cursor-pointer"
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    <span>{activeBooking.paymentStatus === 'paid' ? 'Receipt' : 'Pay Now'}</span>
                  </button>
                </div>

                {activeBooking.paymentStatus === 'paid' && !activeBooking.rating && (
                  <button
                    onClick={() => setRatingOpen(true)}
                    className="w-full py-2.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 transition cursor-pointer"
                  >
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    <span>Rate Driver & Co-Flyers</span>
                  </button>
                )}
              </div>
            </div>

            <div className="lg:col-span-7 space-y-4">
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4">
                <div className="flex items-center justify-between mb-3 text-xs">
                  <div className="flex items-center space-x-2">
                    <Navigation className="w-4 h-4 text-sky-600" />
                    <span className="font-bold text-slate-900 uppercase tracking-wider">Live Route Map</span>
                  </div>
                  <span className="text-slate-500 font-mono">
                    {activeBooking.airportCode} → {activeBooking.destinationName}
                  </span>
                </div>

                <MapView
                  mapProvider={mapProvider}
                  googleApiKey={googleApiKey}
                  airport={AIRPORTS.find((a) => a.id === activeBooking.airportCode) || airport}
                  cabLocation={activePool?.driver?.currentLocation}
                  stops={
                    activePool?.passengers?.length
                      ? activePool.passengers
                      : [{ lat: activeBooking.destLat, lng: activeBooking.destLng, name: activeBooking.destinationName }]
                  }
                  currentUserDrop={{ lat: activeBooking.destLat, lng: activeBooking.destLng, name: activeBooking.destinationName }}
                  onOpenApiKeyModal={onOpenApiKeyModal}
                  className="h-[360px] w-full rounded-xl border border-slate-200"
                />
              </div>

              <PoolChat poolId={activePool?.id || activeBooking.poolId} title="Live Cab & Co-Flyer Chat" />
            </div>
          </div>
        </div>
      ) : (
        /* BOOKING FLOW */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-5">
            <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                  <Ticket className="w-4 h-4 text-amber-500" />
                  <span>1. Flight & Baggage Details</span>
                </h3>
                <span className="text-[11px] text-emerald-700 font-semibold">Same-Flight Verification</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Arriving Flight</label>
                  <select
                    value={selectedFlight.flightNumber}
                    onChange={(e) => {
                      const found = flights.find((f) => f.flightNumber === e.target.value);
                      if (found) setSelectedFlight(found);
                    }}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-900 font-semibold focus:bg-white focus:outline-none focus:border-sky-500"
                  >
                    {flights.map((f) => (
                      <option key={f.id} value={f.flightNumber}>
                        {f.flightNumber} • {f.airline} ({f.origin} → {f.terminal})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Booking PNR (Required)</label>
                  <input
                    type="text"
                    value={pnrInput}
                    onChange={(e) => setPnrInput(e.target.value.toUpperCase())}
                    placeholder="Enter 6-char PNR (e.g. 6E88V9)"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-900 font-mono uppercase focus:bg-white focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 flex items-center justify-between text-xs">
                  <span className="text-slate-700 font-medium flex items-center space-x-1.5">
                    <Luggage className="w-3.5 h-3.5 text-sky-600" />
                    <span>Large Bags</span>
                  </span>
                  <div className="flex items-center space-x-2">
                    <button type="button" onClick={() => setLargeBags(Math.max(0, largeBags - 1))} className="w-6 h-6 rounded bg-white border border-slate-200 text-slate-900 font-bold cursor-pointer">-</button>
                    <span className="font-mono font-bold text-slate-900">{largeBags}</span>
                    <button type="button" onClick={() => setLargeBags(Math.min(3, largeBags + 1))} className="w-6 h-6 rounded bg-white border border-slate-200 text-slate-900 font-bold cursor-pointer">+</button>
                  </div>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 flex items-center justify-between text-xs">
                  <span className="text-slate-700 font-medium">Cabin Bags</span>
                  <div className="flex items-center space-x-2">
                    <button type="button" onClick={() => setCabinBags(Math.max(0, cabinBags - 1))} className="w-6 h-6 rounded bg-white border border-slate-200 text-slate-900 font-bold cursor-pointer">-</button>
                    <span className="font-mono font-bold text-slate-900">{cabinBags}</span>
                    <button type="button" onClick={() => setCabinBags(Math.min(3, cabinBags + 1))} className="w-6 h-6 rounded bg-white border border-slate-200 text-slate-900 font-bold cursor-pointer">+</button>
                  </div>
                </div>
              </div>
            </div>

            <BookingSearchForm
              selectedAirportId={selectedAirportId}
              onSelectAirport={(id) => {
                setSelectedAirportId(id);
                if (POPULAR_DESTINATIONS[id]?.length > 0) {
                  setSelectedDest(POPULAR_DESTINATIONS[id][0]);
                }
              }}
              initialDestination={selectedDest}
              initialWomenOnly={womenOnlyPref}
              onFindRides={handleFindRidesFromForm}
            />

            {isMatching && (
              <div className="bg-sky-50 border border-sky-200 rounded-2xl p-4 text-center text-xs text-sky-800 font-semibold">
                Matching your flight {selectedFlight.flightNumber} into an optimal SkyPool cab...
              </div>
            )}
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white border border-slate-200 rounded-3xl p-4 shadow-sm space-y-3">
              <div className="flex items-center justify-between text-xs px-1">
                <div className="flex items-center space-x-2">
                  <Navigation className="w-4 h-4 text-sky-600" />
                  <span className="font-bold text-slate-900 uppercase tracking-wider">Corridor Preview</span>
                </div>
                <span className="text-slate-500 font-mono text-[11px]">
                  {airport.code} → {selectedDest.name}
                </span>
              </div>

              <MapView
                mapProvider={mapProvider}
                googleApiKey={googleApiKey}
                airport={airport}
                cabLocation={airport}
                stops={[selectedDest]}
                currentUserDrop={selectedDest}
                onOpenApiKeyModal={onOpenApiKeyModal}
                className="h-[270px] w-full rounded-2xl border border-slate-200"
              />

              <div className="flex items-center justify-between text-[11px] text-slate-600 pt-1 px-1">
                <span>Est. Solo: <strong className="text-slate-400 line-through">₹{soloFare}</strong></span>
                <span>Pool Share: <strong className="text-emerald-700">~₹{estimatedPoolFare}</strong></span>
                <span>Max Detour: <strong className="text-emerald-700">&lt; 15 mins</strong></span>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-3xl p-4 space-y-3 shadow-sm">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-900 flex items-center space-x-1.5">
                  <Users className="w-4 h-4 text-sky-600" />
                  <span>Flyers on This Flight</span>
                </span>
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                  {selectedFlight.flightNumber}
                </span>
              </div>

              {waitingFlyers.length === 0 ? (
                <p className="text-xs text-slate-500 py-3 text-center">
                  Be the first verified flyer on {selectedFlight.flightNumber} to start a corridor pool!
                </p>
              ) : (
                <div className="space-y-2">
                  {waitingFlyers.map((flyer) => (
                    <div key={flyer.id} className="bg-slate-50 border border-slate-200 rounded-2xl p-2.5 flex items-center justify-between text-xs">
                      <div className="flex items-center space-x-2.5">
                        <img
                          src={flyer.avatar}
                          alt={flyer.name}
                          className="w-8 h-8 rounded-full object-cover border border-slate-200"
                        />
                        <div>
                          <div className="font-bold text-slate-900">{flyer.name} • PNR {flyer.pnr}</div>
                          <div className="text-[10px] text-slate-500">Drop: {flyer.destination}</div>
                        </div>
                      </div>
                      <span className="text-emerald-700 font-bold text-xs font-mono">₹{flyer.fare}</span>
                    </div>
                  ))}
                </div>
              )}

              <button
                onClick={() => onNavigate('my-rides')}
                className="w-full py-2 text-[11px] font-bold text-sky-700 hover:text-sky-800 bg-sky-50 border border-sky-200 rounded-xl cursor-pointer"
              >
                View Past Rides & Invoices →
              </button>
            </div>
          </div>
        </div>
      )}

      <SOSModal
        isOpen={sosOpen}
        onClose={() => setSosOpen(false)}
        booking={activeBooking}
        activePool={activePool}
        user={user}
      />

      <PaymentModal
        isOpen={paymentOpen}
        onClose={() => setPaymentOpen(false)}
        booking={activeBooking}
        user={user}
        onPaymentSuccess={() => {
          loadMyActiveBooking();
        }}
      />

      <RatingModal
        isOpen={ratingOpen}
        onClose={() => setRatingOpen(false)}
        booking={activeBooking}
        activePool={activePool}
        onSubmitRating={() => {
          loadMyActiveBooking();
        }}
      />
    </div>
  );
}
