import React, { useState } from 'react';
import { AlertTriangle, PhoneCall, ShieldAlert, CheckCircle, Bell, X } from 'lucide-react';
import { sosApi } from '../services/api';
import { useToast } from '../context/ToastContext';

export default function SOSModal({ isOpen, onClose, booking, activePool, user }) {
  const { showToast } = useToast();
  const [triggeredAlert, setTriggeredAlert] = useState(null);
  const [isSending, setIsSending] = useState(false);

  if (!isOpen) return null;

  const flightNumber = booking?.flightNumber || activePool?.flightNumber || '6E 204';
  const vehicleNumber = activePool?.vehicleNumber || 'MH 02 FJ 4819';
  const driverName = activePool?.driver?.name || 'Verified Captain';

  const handleTriggerEmergency = async () => {
    setIsSending(true);
    try {
      const res = await sosApi.trigger({
        bookingId: booking?.id || null,
        flightNumber,
        vehicleNumber,
        driverName,
        location: `Corridor from ${booking?.airportCode || 'BOM'} towards ${booking?.destinationName || 'City'}`,
        lat: 19.0825,
        lng: 72.8510
      });
      setTriggeredAlert(res.alert);
      showToast('Emergency SOS alert transmitted!', 'error', 6000);
    } catch (err) {
      showToast(err.message || 'Could not transmit SOS.', 'error');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-md bg-white border-2 border-rose-500 rounded-3xl p-6 shadow-2xl text-slate-900">
        <button
          onClick={() => { setTriggeredAlert(null); onClose(); }}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 transition cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {!triggeredAlert ? (
          <div>
            <div className="flex items-center space-x-3 mb-4">
              <div className="p-3 bg-rose-50 text-rose-600 rounded-xl border border-rose-200">
                <AlertTriangle className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-rose-600">SkyPool Safety Shield (SOS)</h3>
                <p className="text-xs text-slate-500">In-Ride Emergency Assistance</p>
              </div>
            </div>

            <p className="text-sm text-slate-600 mb-5 leading-relaxed">
              Activating SOS transmits your ride telemetry and cab details to our 24/7 response desk and lets you dial Emergency Services (112) immediately.
            </p>

            <div className="bg-slate-50 rounded-xl p-3.5 mb-5 border border-slate-200 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Passenger:</span>
                <span className="font-semibold text-slate-900">{user?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Assigned Cab:</span>
                <span className="font-semibold text-slate-900 font-mono">{vehicleNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Driver:</span>
                <span className="font-semibold text-slate-900">{driverName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Flight:</span>
                <span className="font-semibold text-sky-600">{flightNumber}</span>
              </div>
            </div>

            <div className="space-y-3">
              <button
                onClick={handleTriggerEmergency}
                disabled={isSending}
                className="w-full py-3.5 bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white font-bold rounded-xl text-sm shadow-lg shadow-rose-600/25 flex items-center justify-center space-x-2 transition disabled:opacity-50 cursor-pointer"
              >
                <ShieldAlert className="w-5 h-5" />
                <span>{isSending ? 'TRANSMITTING SOS...' : 'ACTIVATE EMERGENCY SOS'}</span>
              </button>

              <a
                href="tel:112"
                className="w-full py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-xl text-sm border border-slate-200 flex items-center justify-center space-x-2 transition"
              >
                <PhoneCall className="w-4 h-4 text-emerald-600" />
                <span>Call Emergency Services (112)</span>
              </a>
            </div>
          </div>
        ) : (
          <div className="text-center py-4 space-y-4">
            <div className="w-16 h-16 bg-rose-50 border-2 border-rose-500 rounded-full flex items-center justify-center mx-auto text-rose-600 animate-pulse">
              <Bell className="w-8 h-8" />
            </div>

            <div>
              <h3 className="text-2xl font-extrabold text-rose-600">SOS ACTIVATED</h3>
              <p className="text-xs font-mono text-slate-500 mt-1">Incident ID: {triggeredAlert.id}</p>
            </div>

            <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 text-xs text-left space-y-2 text-slate-700">
              <div className="flex items-center space-x-2 text-emerald-700 font-medium">
                <CheckCircle className="w-4 h-4" />
                <span>High-priority safety alert logged</span>
              </div>
              <div className="flex items-center space-x-2 text-emerald-700 font-medium">
                <CheckCircle className="w-4 h-4" />
                <span>Vehicle {vehicleNumber} flagged for priority response</span>
              </div>
              {user?.emergencyContactPhone && (
                <div className="flex items-center space-x-2 text-emerald-700 font-medium">
                  <CheckCircle className="w-4 h-4" />
                  <span>Emergency contact: {user.emergencyContactName} ({user.emergencyContactPhone})</span>
                </div>
              )}
            </div>

            <button
              onClick={() => { setTriggeredAlert(null); onClose(); }}
              className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold rounded-xl border border-slate-200 cursor-pointer"
            >
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
