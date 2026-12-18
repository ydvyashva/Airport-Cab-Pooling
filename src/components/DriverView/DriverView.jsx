import React, { useState, useEffect, useCallback } from 'react';
import {
  Car, CheckCircle, Navigation, ShieldCheck, MapPin, Award,
  Clock, AlertCircle, FileCheck
} from 'lucide-react';
import MapView from '../MapView';
import PoolChat from '../PoolChat';
import { AIRPORTS } from '../../data/mockData';
import { driverApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import confetti from 'canvas-confetti';

export default function DriverView({
  mapProvider,
  googleApiKey,
  onOpenApiKeyModal = () => {}
}) {
  const { user, driverProfile, refreshSession } = useAuth();
  const { showToast } = useToast();
  const airport = AIRPORTS[0];

  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(false);
  const [enteredOtp, setEnteredOtp] = useState('');
  const [otpError, setOtpError] = useState('');

  const [vehicleMake, setVehicleMake] = useState('Maruti Suzuki');
  const [vehicleModel, setVehicleModel] = useState('');
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [vehicleColor, setVehicleColor] = useState('Silver Metallic');
  const [category, setCategory] = useState('SkyPool XL / Prime');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [submittingKyc, setSubmittingKyc] = useState(false);

  const hasDriverAuthority = user && (user.role === 'driver' || user.role === 'admin');

  const loadDashboard = useCallback(async (opts = {}) => {
    if (!hasDriverAuthority) return;
    if (!opts.silent) setLoading(true);
    try {
      const data = await driverApi.getDashboard();
      setDashboard(data);
    } catch (err) {
      if (!opts.silent) showToast(err.message || 'Could not load driver cockpit.', 'error');
    } finally {
      if (!opts.silent) setLoading(false);
    }
  }, [hasDriverAuthority, showToast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (!hasDriverAuthority) return;
    const timer = setInterval(() => {
      loadDashboard({ silent: true });
    }, 8000);
    return () => clearInterval(timer);
  }, [hasDriverAuthority, loadDashboard]);

  const handleToggleOnline = async () => {
    if (!dashboard?.driver) return;
    try {
      const next = !dashboard.driver.isOnline;
      await driverApi.toggleStatus(next);
      showToast(next ? 'You are now ONLINE at Terminal 2 queue.' : 'You are now OFFLINE.', 'info');
      loadDashboard();
    } catch (err) {
      showToast(err.message || 'Could not toggle status.', 'error');
    }
  };

  const handleVerifyOtp = async () => {
    if (!dashboard?.activePool) return;
    setOtpError('');
    try {
      const res = await driverApi.verifyOtp(dashboard.activePool.id, enteredOtp);
      showToast(res.message, 'success');
      setEnteredOtp('');
      loadDashboard();
    } catch (err) {
      setOtpError(err.message || 'Invalid boarding OTP.');
    }
  };

  const handleAdvanceTrip = async () => {
    if (!dashboard?.activePool) return;
    try {
      const res = await driverApi.advanceTrip(dashboard.activePool.id);
      showToast(res.message, 'success');
      if (res.status === 'completed') {
        try {
          confetti({ particleCount: 75, spread: 70 });
        } catch {}
      }
      loadDashboard();
    } catch (err) {
      showToast(err.message || 'Could not update trip step.', 'error');
    }
  };

  const handleApplyKyc = async (e) => {
    e.preventDefault();
    setSubmittingKyc(true);
    try {
      const res = await driverApi.applyKyc({
        vehicleMake,
        vehicleModel,
        vehicleNumber,
        vehicleColor,
        category,
        licenseNumber,
        airportCode: 'BOM',
        terminal: 'T2'
      });
      showToast(res.message, 'success');
      await refreshSession();
    } catch (err) {
      showToast(err.message || 'Could not submit application.', 'error');
    } finally {
      setSubmittingKyc(false);
    }
  };

  if (!hasDriverAuthority) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-10 space-y-6">
        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-5">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-amber-50 text-amber-600 rounded-2xl border border-amber-200">
              <Car className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-black text-slate-900">Become a Verified SkyPool Captain</h2>
              <p className="text-xs text-slate-500">
                Earn +22% higher payouts per pooled airport dispatch with priority Pillar P7 pickups.
              </p>
            </div>
          </div>

          {driverProfile && driverProfile.kyc_status === 'pending' && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 space-y-2 text-xs">
              <div className="flex items-center space-x-2 text-amber-800 font-bold">
                <Clock className="w-4 h-4" />
                <span>KYC Application Under Verification ({driverProfile.id})</span>
              </div>
              <p className="text-slate-700">
                Vehicle: <strong>{driverProfile.vehicle_model}</strong> ({driverProfile.vehicle_number}) • License:{' '}
                <span className="font-mono">{driverProfile.license_number}</span>
              </p>
            </div>
          )}

          {driverProfile && driverProfile.kyc_status === 'rejected' && (
            <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 text-xs text-rose-800 flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <strong>Previous Application Rejected:</strong> {driverProfile.rejection_reason || 'Please re-submit valid documents.'}
              </div>
            </div>
          )}

          {(!driverProfile || driverProfile.kyc_status === 'rejected') && (
            <form onSubmit={handleApplyKyc} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Vehicle Make</label>
                  <input
                    type="text"
                    required
                    value={vehicleMake}
                    onChange={(e) => setVehicleMake(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Vehicle Model</label>
                  <input
                    type="text"
                    required
                    value={vehicleModel}
                    onChange={(e) => setVehicleModel(e.target.value)}
                    placeholder="e.g. Toyota Innova Crysta"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Commercial Plate Number</label>
                  <input
                    type="text"
                    required
                    value={vehicleNumber}
                    onChange={(e) => setVehicleNumber(e.target.value.toUpperCase())}
                    placeholder="MH 02 AB 1234"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-900 font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Commercial Driving License No.</label>
                  <input
                    type="text"
                    required
                    value={licenseNumber}
                    onChange={(e) => setLicenseNumber(e.target.value.toUpperCase())}
                    placeholder="DL-MH02202012345"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-900 font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Fleet Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-900"
                  >
                    <option value="SkyPool XL / Prime">SkyPool XL / Prime (MPV)</option>
                    <option value="SkyPool Sedan">SkyPool Sedan</option>
                    <option value="SkyPool Electric">SkyPool Electric EV</option>
                    <option value="SkyPool Women-Only / Shield">Women-Only Shield</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Vehicle Color</label>
                  <input
                    type="text"
                    value={vehicleColor}
                    onChange={(e) => setVehicleColor(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-900"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submittingKyc}
                className="w-full py-3.5 bg-amber-500 hover:bg-amber-400 text-white font-black rounded-xl text-xs uppercase tracking-wider flex items-center justify-center space-x-2 transition cursor-pointer disabled:opacity-50"
              >
                <FileCheck className="w-4 h-4" />
                <span>{submittingKyc ? 'Submitting KYC...' : 'Submit Driver KYC Application'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  if (loading || !dashboard) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12 text-center text-xs text-slate-500">
        Loading Driver Dispatch Cockpit...
      </div>
    );
  }

  const { driver, activePool } = dashboard;
  const passengers = activePool?.passengers || [];
  const poolFareTotal = passengers.reduce((sum, p) => sum + p.fare, 0);
  const driverBonus = Math.round(poolFareTotal * 0.22);
  const totalTripPayout = poolFareTotal + driverBonus;
  const tripStep = activePool?.status || 'idle';

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center space-x-3.5">
            <div className="relative">
              <img
                src={driver.avatar}
                alt={driver.name}
                className="w-14 h-14 rounded-2xl object-cover border-2 border-amber-400"
              />
              <span
                className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-white ${
                  driver.isOnline ? 'bg-emerald-500' : 'bg-slate-400'
                }`}
              />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-base font-bold text-slate-900">{driver.name}</h2>
                <span className="text-[10px] font-mono bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded font-semibold flex items-center space-x-1">
                  <ShieldCheck className="w-3 h-3" />
                  <span>{driver.permit_status}</span>
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {driver.vehicle_model} • <strong className="text-slate-800 font-mono">{driver.vehicle_number}</strong> • Rating:{' '}
                <span className="text-amber-600 font-bold">{driver.rating} ★</span>
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-3 w-full md:w-auto justify-end">
            <div className="text-right">
              <span className="text-[11px] text-slate-500 block">Today's Earnings</span>
              <span className="text-base font-extrabold text-emerald-600 font-mono">₹{driver.earnings_today}</span>
            </div>
            <button
              onClick={handleToggleOnline}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 shadow-sm cursor-pointer ${
                driver.isOnline
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${driver.isOnline ? 'bg-white animate-pulse' : 'bg-slate-400'}`} />
              <span>{driver.isOnline ? `ONLINE AT ${driver.airport_code} ${driver.terminal}` : 'GO ONLINE'}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-5">
          {!activePool ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-500 shadow-sm">
              No active flight pools assigned right now. Stay online at {driver.terminal} to receive incoming wave dispatches.
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center space-x-2">
                  <Navigation className="w-4 h-4 text-amber-500" />
                  <h3 className="text-sm font-bold text-slate-900">Active Flight Dispatch</h3>
                </div>
                <span className="text-[11px] font-mono text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded font-bold">
                  Flight {activePool.flightNumber}
                </span>
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-900 flex items-center space-x-1">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>Assigned Bay: {activePool.pickupBay}</span>
                  </span>
                  <span className="text-[10px] bg-amber-500 text-white px-1.5 py-0.5 rounded font-black">
                    PRIORITY
                  </span>
                </div>
                <p className="text-[11px] text-amber-800">
                  Pool ID: <span className="font-mono font-bold">{activePool.id}</span>
                </p>
              </div>

              <div>
                <span className="text-xs font-bold text-slate-700 block mb-2">
                  Passenger Manifest ({passengers.length} Riders):
                </span>
                <div className="space-y-2">
                  {passengers.length === 0 ? (
                    <div className="p-3 bg-slate-50 rounded-xl text-xs text-slate-500 text-center">
                      Waiting for riders to join this flight pool.
                    </div>
                  ) : (
                    passengers.map((p, idx) => (
                      <div
                        key={p.id}
                        className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs"
                      >
                        <div className="flex items-center space-x-2.5">
                          <span className="w-5 h-5 rounded-full bg-amber-500 text-white flex items-center justify-center font-bold text-[11px]">
                            {idx + 1}
                          </span>
                          <div>
                            <span className="font-bold text-slate-900 block">{p.name}</span>
                            <span className="text-[10px] text-slate-500">{p.destination} • PNR {p.pnr}</span>
                          </div>
                        </div>
                        <span className="font-mono font-bold text-emerald-700">₹{p.fare}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200 space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Combined Passenger Fares:</span>
                  <span className="text-slate-900 font-mono font-semibold">₹{poolFareTotal}</span>
                </div>
                <div className="flex justify-between text-emerald-700">
                  <span>SkyPool Pooling Incentive (+22%):</span>
                  <span className="font-mono font-bold">+₹{driverBonus}</span>
                </div>
                <div className="border-t border-slate-200 pt-1.5 flex justify-between items-center text-sm font-bold">
                  <span className="text-slate-900">Guaranteed Trip Payout:</span>
                  <span className="text-emerald-700 font-mono text-base">₹{totalTripPayout}</span>
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Dispatch Progression
                </label>

                {(tripStep === 'driver_assigned' || tripStep === 'forming') && (
                  <div className="space-y-2">
                    <div className="flex space-x-2">
                      <input
                        type="text"
                        placeholder="Enter Rider 4-digit OTP"
                        value={enteredOtp}
                        onChange={(e) => setEnteredOtp(e.target.value)}
                        className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 font-mono focus:bg-white focus:outline-none focus:border-amber-500"
                      />
                      <button
                        onClick={handleVerifyOtp}
                        className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-white font-bold rounded-xl text-xs transition cursor-pointer"
                      >
                        Verify Boarding
                      </button>
                    </div>
                    {otpError && <p className="text-[11px] text-rose-600">{otpError}</p>}
                  </div>
                )}

                {tripStep === 'in_transit' && (
                  <button
                    onClick={handleAdvanceTrip}
                    className="w-full py-3 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-xl text-xs flex items-center justify-center space-x-2 transition cursor-pointer"
                  >
                    <MapPin className="w-4 h-4" />
                    <span>
                      {passengers.length > 1
                        ? 'Complete Stop 1 Drop-off'
                        : `Complete Drop & Credit ₹${totalTripPayout}`}
                    </span>
                  </button>
                )}

                {tripStep === 'drop_1_completed' && (
                  <button
                    onClick={handleAdvanceTrip}
                    className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs flex items-center justify-center space-x-2 transition cursor-pointer"
                  >
                    <CheckCircle className="w-4 h-4" />
                    <span>Complete Final Drop & Credit ₹{totalTripPayout}</span>
                  </button>
                )}

                {tripStep === 'completed' && (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-center space-y-1">
                    <span className="text-emerald-700 font-bold text-xs flex items-center justify-center space-x-1">
                      <Award className="w-4 h-4" />
                      <span>Pool Trip Completed! Payout Credited</span>
                    </span>
                    <p className="text-[10px] text-slate-500">Ready for next incoming flight dispatch.</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center space-x-2">
                <Navigation className="w-4 h-4 text-amber-500" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                  Driver Route Preview
                </h3>
              </div>
              <span className="text-[11px] text-emerald-700 font-mono font-semibold">
                {tripStep === 'completed' ? 'Trip Ended' : 'Navigation Active'}
              </span>
            </div>

            <MapView
              mapProvider={mapProvider}
              googleApiKey={googleApiKey}
              airport={airport}
              cabLocation={{ lat: driver.lat || 19.0902, lng: driver.lng || 72.8628 }}
              stops={passengers}
              onOpenApiKeyModal={onOpenApiKeyModal}
              className="h-[430px] w-full rounded-xl border border-slate-200"
            />

            <div className="grid grid-cols-3 gap-3 mt-4 pt-3 border-t border-slate-100 text-center">
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-500 block">Route Distance</span>
                <span className="text-sm font-bold text-slate-900 font-mono">{activePool?.totalDistanceKm || 0} km</span>
              </div>
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-500 block">Trips Today</span>
                <span className="text-sm font-bold text-amber-600 font-mono">{driver.trips_today} Pools</span>
              </div>
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-500 block">Pool Incentive</span>
                <span className="text-sm font-bold text-emerald-600 font-mono">+22%</span>
              </div>
            </div>
          </div>

          {activePool?.id && (
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
              <PoolChat poolId={activePool.id} title="Passenger Pickup Coordination Chat" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
