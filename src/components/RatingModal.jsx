import React, { useState } from 'react';
import { Star, Sparkles, X, Award } from 'lucide-react';
import confetti from 'canvas-confetti';
import { ridesApi } from '../services/api';
import { useToast } from '../context/ToastContext';

export default function RatingModal({ isOpen, onClose, booking, activePool, onSubmitRating }) {
  const { showToast } = useToast();
  const [driverRating, setDriverRating] = useState(5);
  const [comment, setComment] = useState('');
  const [coPassengerBadges, setCoPassengerBadges] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);

  if (!isOpen || !booking) return null;

  const handleBadgeToggle = (passengerId, badge) => {
    setCoPassengerBadges((prev) => ({
      ...prev,
      [passengerId]: prev[passengerId] === badge ? null : badge
    }));
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      await ridesApi.submitRating(booking.id, {
        driverRating,
        comment,
        coPassengerBadges
      });
      setSubmitted(true);
      showToast('Thank you! Your ride rating was saved.', 'success');
      try {
        confetti({ particleCount: 50, spread: 70 });
      } catch {}
      setTimeout(() => {
        if (onSubmitRating) onSubmitRating({ driverRating, comment, coPassengerBadges });
        setSubmitted(false);
        onClose();
      }, 1000);
    } catch (err) {
      showToast(err.message || 'Could not save rating.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const otherPassengers = (activePool?.passengers || []).filter((p) => !p.isCurrentRider);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-md bg-white border border-slate-200 rounded-3xl p-6 shadow-2xl text-slate-900">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 transition cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {!submitted ? (
          <div>
            <div className="text-center mb-5">
              <div className="w-14 h-14 bg-sky-50 text-sky-600 rounded-2xl flex items-center justify-center mx-auto mb-2 border border-sky-200">
                <Sparkles className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-bold text-slate-900">Rate Your SkyPool Ride</h3>
              <p className="text-xs text-slate-500">
                Flight {booking.flightNumber} • Driver {activePool?.driver?.name || 'Verified Captain'}
              </p>
            </div>

            <div className="bg-slate-50 rounded-2xl p-4 mb-4 border border-slate-200 text-center">
              <span className="text-xs font-semibold text-slate-700 block mb-2">
                How was your driver?
              </span>
              <div className="flex justify-center space-x-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setDriverRating(star)}
                    className="p-1 transition transform hover:scale-110 cursor-pointer"
                  >
                    <Star
                      className={`w-8 h-8 ${
                        star <= driverRating ? 'text-amber-400 fill-amber-400' : 'text-slate-300'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={2}
                placeholder="Optional feedback on punctuality or comfort..."
                className="w-full mt-3 bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-sky-500"
              />
            </div>

            {otherPassengers.length > 0 && (
              <div className="bg-slate-50 rounded-2xl p-3.5 mb-5 border border-slate-200">
                <span className="text-xs font-semibold text-slate-700 block mb-2">
                  Recognize Co-Flyers:
                </span>
                <div className="space-y-2">
                  {otherPassengers.map((cop) => (
                    <div key={cop.id} className="flex items-center justify-between text-xs bg-white p-2.5 rounded-xl border border-slate-200">
                      <div>
                        <span className="font-semibold text-slate-900 block">{cop.name}</span>
                        <span className="text-[10px] text-slate-500">Seat {cop.seat}</span>
                      </div>
                      <div className="flex space-x-1.5">
                        <button
                          type="button"
                          onClick={() => handleBadgeToggle(cop.id, 'Punctual')}
                          className={`px-2 py-1 rounded text-[10px] font-semibold border transition cursor-pointer ${
                            coPassengerBadges[cop.id] === 'Punctual'
                              ? 'bg-sky-600 border-sky-600 text-white'
                              : 'bg-slate-100 border-slate-200 text-slate-600'
                          }`}
                        >
                          Punctual
                        </button>
                        <button
                          type="button"
                          onClick={() => handleBadgeToggle(cop.id, 'Friendly')}
                          className={`px-2 py-1 rounded text-[10px] font-semibold border transition cursor-pointer ${
                            coPassengerBadges[cop.id] === 'Friendly'
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'bg-slate-100 border-slate-200 text-slate-600'
                          }`}
                        >
                          Courteous
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <button
              onClick={handleSubmit}
              disabled={saving}
              className="w-full py-3 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-xl text-sm transition shadow-md disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Saving Rating...' : 'Submit Rating'}
            </button>
          </div>
        ) : (
          <div className="text-center py-6 space-y-3">
            <div className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
              <Award className="w-8 h-8" />
            </div>
            <h4 className="text-xl font-bold text-slate-900">Thank You!</h4>
            <p className="text-xs text-slate-500">Your feedback has been saved.</p>
          </div>
        )}
      </div>
    </div>
  );
}
