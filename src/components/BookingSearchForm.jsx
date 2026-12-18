import React, { useState, useEffect } from 'react';
import {
  MapPin, Calendar, Clock, Users, ArrowRight, Plane,
  ChevronDown, Search, Sparkles, Shield
} from 'lucide-react';
import { AIRPORTS, POPULAR_DESTINATIONS } from '../data/mockData';
import { calculateSoloFare } from '../services/fareCalculator';

export default function BookingSearchForm({
  selectedAirportId = 'BOM',
  onSelectAirport = () => {},
  onFindRides = () => {},
  initialDestination = null,
  initialWomenOnly = false
}) {
  const [airportId, setAirportId] = useState(selectedAirportId);
  const [destination, setDestination] = useState(
    initialDestination?.name || POPULAR_DESTINATIONS.BOM[0].name
  );
  const [selectedDestObj, setSelectedDestObj] = useState(
    initialDestination || POPULAR_DESTINATIONS.BOM[0]
  );
  const [destDropdownOpen, setDestDropdownOpen] = useState(false);
  const [travelDate, setTravelDate] = useState('today');
  const [customDate, setCustomDate] = useState(new Date().toISOString().split('T')[0]);
  const [departureTime, setDepartureTime] = useState('now');
  const [customTime, setCustomTime] = useState('14:30');
  const [passengersCount, setPassengersCount] = useState(1);
  const [womenOnlyPool, setWomenOnlyPool] = useState(initialWomenOnly);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    setAirportId(selectedAirportId);
  }, [selectedAirportId]);

  useEffect(() => {
    if (initialDestination?.name) {
      setSelectedDestObj(initialDestination);
      setDestination(initialDestination.name);
    }
  }, [initialDestination]);

  useEffect(() => {
    setWomenOnlyPool(Boolean(initialWomenOnly));
  }, [initialWomenOnly]);

  const currentAirport = AIRPORTS.find((a) => a.id === airportId) || AIRPORTS[0];
  const airportDests = POPULAR_DESTINATIONS[airportId] || POPULAR_DESTINATIONS.BOM;

  const handleAirportChange = (newId) => {
    setAirportId(newId);
    onSelectAirport(newId);
    const newDests = POPULAR_DESTINATIONS[newId] || POPULAR_DESTINATIONS.BOM;
    if (newDests.length > 0) {
      setSelectedDestObj(newDests[0]);
      setDestination(newDests[0].name);
    }
  };

  const handleSelectDestination = (dest) => {
    setSelectedDestObj(dest);
    setDestination(dest.name);
    setDestDropdownOpen(false);
  };

  const soloFare = calculateSoloFare(selectedDestObj?.baseDistKm || 12);
  const poolFare = Math.round(soloFare * (womenOnlyPool ? 0.62 : 0.58));
  const estimatedSavings = soloFare - poolFare;

  const handleSubmit = (e) => {
    if (e) e.preventDefault();
    setIsSearching(true);
    setTimeout(() => {
      setIsSearching(false);
      onFindRides({
        airport: currentAirport,
        destination: selectedDestObj,
        travelDate: travelDate === 'custom' ? customDate : travelDate,
        departureTime: departureTime === 'custom' ? customTime : departureTime,
        passengersCount,
        womenOnly: womenOnlyPool,
        soloFare,
        poolFare,
        estimatedSavings
      });
    }, 300);
  };

  return (
    <div id="booking-search" className="bg-white border border-slate-200 rounded-3xl p-5 md:p-7 shadow-sm relative">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
        <div className="flex items-center space-x-2.5">
          <div className="p-2 rounded-xl bg-sky-50 text-sky-600 border border-sky-200">
            <Plane className="w-4 h-4 -rotate-45" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 tracking-tight">2. Route & Ride Preferences</h3>
            <p className="text-xs text-slate-500">Pair with verified flyers heading your way</p>
          </div>
        </div>

        <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-full text-xs font-bold flex items-center space-x-1">
          <Sparkles className="w-3 h-3" />
          <span>Save ~42%</span>
        </span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {/* Airport */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center space-x-1.5">
              <Plane className="w-3.5 h-3.5 text-sky-600" />
              <span>Airport</span>
            </label>
            <div className="relative">
              <select
                value={airportId}
                onChange={(e) => handleAirportChange(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm text-slate-900 font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 appearance-none cursor-pointer"
              >
                {AIRPORTS.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.city} • {a.code} ({a.terminals[0]?.name || 'All Terminals'})
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5 pointer-events-none" />
            </div>
            <p className="text-[11px] text-slate-500 mt-1 pl-1">
              Pickup: <span className="text-sky-700 font-semibold">{currentAirport.terminals[0]?.pickupPillars[2] || 'Dedicated SkyPool Pillar'}</span>
            </p>
          </div>

          {/* Destination */}
          <div className="relative">
            <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center space-x-1.5">
              <MapPin className="w-3.5 h-3.5 text-rose-500" />
              <span>Drop Destination</span>
            </label>
            <div className="relative">
              <input
                type="text"
                value={destination}
                onChange={(e) => {
                  setDestination(e.target.value);
                  setDestDropdownOpen(true);
                }}
                onFocus={() => setDestDropdownOpen(true)}
                placeholder="Where in the city are you heading?"
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm text-slate-900 font-semibold placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
              <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5 pointer-events-none" />
            </div>

            {destDropdownOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setDestDropdownOpen(false)} />
                <div className="absolute top-full left-0 right-0 mt-1 z-40 bg-white border border-slate-200 rounded-2xl shadow-xl max-h-56 overflow-y-auto p-1.5">
                  <div className="text-[10px] uppercase font-bold text-slate-400 px-3 py-1.5">
                    Popular Drop Zones ({currentAirport.city})
                  </div>
                  {airportDests
                    .filter((d) => d.name.toLowerCase().includes(destination.toLowerCase()) || d.zone.toLowerCase().includes(destination.toLowerCase()))
                    .map((dest) => (
                      <button
                        type="button"
                        key={dest.id}
                        onClick={() => handleSelectDestination(dest)}
                        className={`w-full text-left px-3 py-2 rounded-xl text-xs flex items-center justify-between transition cursor-pointer ${
                          selectedDestObj?.id === dest.id
                            ? 'bg-sky-50 text-sky-700 font-bold'
                            : 'text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <div>
                          <div className="font-semibold text-slate-900">{dest.name}</div>
                          <span className="text-[10px] text-slate-500">{dest.zone} • ~{dest.baseDistKm} km</span>
                        </div>
                        <span className="text-emerald-700 font-bold text-xs">
                          ~₹{Math.round(dest.estSoloFare * 0.58)}
                        </span>
                      </button>
                    ))}
                </div>
              </>
            )}
            <p className="text-[11px] text-slate-500 mt-1 pl-1">
              Solo: <span className="line-through text-slate-400">₹{soloFare}</span> → Pool: <span className="text-emerald-700 font-bold">₹{poolFare}</span>
            </p>
          </div>
        </div>

        {/* Date, Time, Seats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center space-x-1.5">
              <Calendar className="w-3.5 h-3.5 text-amber-500" />
              <span>Date</span>
            </label>
            <div className="flex bg-slate-100 border border-slate-200 rounded-2xl p-1">
              {[
                { id: 'today', label: 'Today' },
                { id: 'tomorrow', label: 'Tomorrow' },
                { id: 'custom', label: 'Pick' }
              ].map((d) => (
                <button
                  type="button"
                  key={d.id}
                  onClick={() => setTravelDate(d.id)}
                  className={`flex-1 py-2 text-xs font-bold rounded-xl transition cursor-pointer ${
                    travelDate === d.id ? 'bg-white text-sky-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
            {travelDate === 'custom' && (
              <input
                type="date"
                value={customDate}
                onChange={(e) => setCustomDate(e.target.value)}
                className="w-full mt-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900"
              />
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center space-x-1.5">
              <Clock className="w-3.5 h-3.5 text-emerald-600" />
              <span>Pickup Time</span>
            </label>
            <div className="relative">
              <select
                value={departureTime}
                onChange={(e) => setDepartureTime(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-2.5 text-xs text-slate-900 font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 appearance-none cursor-pointer"
              >
                <option value="now">Now (Flight Landed)</option>
                <option value="15m">In 15 Mins (Baggage Belt)</option>
                <option value="30m">In 30 Mins (Terminal Exit)</option>
                <option value="18:00">06:00 PM</option>
                <option value="20:00">08:00 PM</option>
                <option value="22:30">10:30 PM (Late Night)</option>
                <option value="custom">Custom Time...</option>
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
            </div>
            {departureTime === 'custom' && (
              <input
                type="time"
                value={customTime}
                onChange={(e) => setCustomTime(e.target.value)}
                className="w-full mt-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900"
              />
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center space-x-1.5">
              <Users className="w-3.5 h-3.5 text-indigo-600" />
              <span>Seats</span>
            </label>
            <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-2xl px-3 py-1.5">
              <span className="text-xs font-semibold text-slate-700">Needed:</span>
              <div className="flex items-center space-x-1.5">
                {[1, 2, 3].map((num) => (
                  <button
                    type="button"
                    key={num}
                    onClick={() => setPassengersCount(num)}
                    className={`w-7 h-7 rounded-lg text-xs font-bold transition cursor-pointer ${
                      passengersCount === num
                        ? 'bg-sky-600 text-white shadow-sm'
                        : 'text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {num}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between pt-2 gap-2 border-t border-slate-100">
          <label className="inline-flex items-center space-x-2 cursor-pointer text-xs text-slate-700">
            <input
              type="checkbox"
              checked={womenOnlyPool}
              onChange={(e) => setWomenOnlyPool(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-pink-600 focus:ring-pink-500"
            />
            <span className="text-pink-700 font-semibold">Women-Only Pool Preference</span>
          </label>

          <div className="text-xs text-slate-500 flex items-center space-x-1">
            <Shield className="w-3.5 h-3.5 text-emerald-600" />
            <span>Airport commercial licensed fleet</span>
          </div>
        </div>

        <button
          type="submit"
          disabled={isSearching}
          className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-500 hover:to-blue-500 text-white font-extrabold text-sm sm:text-base flex items-center justify-center space-x-2.5 shadow-lg shadow-sky-600/20 transition cursor-pointer disabled:opacity-75"
        >
          <Search className="w-5 h-5" />
          <span>{isSearching ? 'Matching Pool...' : 'Book Shared Ride'}</span>
          <ArrowRight className="w-5 h-5" />
        </button>
      </form>
    </div>
  );
}
