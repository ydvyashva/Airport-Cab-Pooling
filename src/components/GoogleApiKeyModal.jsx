import React, { useState } from 'react';
import { Key, CheckCircle, ExternalLink, X, ShieldCheck, MapPin } from 'lucide-react';
import { setStoredGoogleApiKey } from '../services/storage';

export default function GoogleApiKeyModal({ isOpen, onClose, currentKey, onSaveKey, mapProvider, onToggleProvider }) {
  const [apiKeyInput, setApiKeyInput] = useState(currentKey || '');
  const [savedSuccess, setSavedSuccess] = useState(false);

  if (!isOpen) return null;

  const handleSave = (e) => {
    e.preventDefault();
    const cleanKey = apiKeyInput.trim();
    setStoredGoogleApiKey(cleanKey);
    onSaveKey(cleanKey);
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 1000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-lg bg-white border border-slate-200 rounded-3xl p-6 shadow-2xl text-slate-900">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 transition cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center space-x-3 mb-4">
          <div className="p-3 bg-sky-50 text-sky-600 rounded-xl border border-sky-200">
            <Key className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-slate-900">Map Engine Settings</h3>
            <p className="text-xs text-slate-500">Choose OpenStreetMap or Google Maps</p>
          </div>
        </div>

        <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 mb-5 space-y-2">
          <label className="block text-xs font-bold text-slate-700">Active Map Provider:</label>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              onClick={() => onToggleProvider('leaflet')}
              className={`p-2.5 rounded-xl border font-bold flex items-center justify-center space-x-2 transition cursor-pointer ${
                mapProvider === 'leaflet'
                  ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <MapPin className="w-4 h-4" />
              <span>OpenStreetMap</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleProvider('google')}
              className={`p-2.5 rounded-xl border font-bold flex items-center justify-center space-x-2 transition cursor-pointer ${
                mapProvider === 'google'
                  ? 'bg-sky-600 border-sky-600 text-white shadow-sm'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <MapPin className="w-4 h-4" />
              <span>Google Maps API</span>
            </button>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Google Maps JavaScript API Key (Optional)
            </label>
            <input
              type="text"
              placeholder="AIzaSy..."
              value={apiKeyInput}
              onChange={(e) => setApiKeyInput(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-mono focus:bg-white focus:outline-none focus:border-sky-500"
            />
          </div>

          <div className="bg-sky-50 border border-sky-200 rounded-xl p-3 text-[11px] text-slate-600 space-y-1">
            <span className="font-semibold text-sky-700 flex items-center space-x-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>OpenStreetMap works out of the box with no API key.</span>
            </span>
          </div>

          <div className="flex space-x-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold rounded-xl transition flex items-center justify-center space-x-1.5 cursor-pointer"
            >
              {savedSuccess ? (
                <>
                  <CheckCircle className="w-4 h-4" />
                  <span>Saved!</span>
                </>
              ) : (
                <span>Save Settings</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
