import React, { useState, useEffect, useCallback } from 'react';
import {
  Receipt, Car, User, Shield, CreditCard, FileText,
  XCircle, Save, Star, Monitor, LogOut, Activity
} from 'lucide-react';
import { ridesApi, paymentsApi, authApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import PaymentModal from '../PaymentModal';
import InvoiceModal from '../InvoiceModal';
import RatingModal from '../RatingModal';

export default function MyRidesPage({ initialTab = 'rides', onNavigate = () => {} }) {
  const { user, isAuthenticated, updateProfile, refreshSession } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState(initialTab);
  const [bookings, setBookings] = useState([]);
  const [payments, setPayments] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const [payBooking, setPayBooking] = useState(null);
  const [invoicePaymentId, setInvoicePaymentId] = useState(null);
  const [rateBooking, setRateBooking] = useState(null);

  const [name, setName] = useState(user?.name || '');
  const [gender, setGender] = useState(user?.gender || 'Male');
  const [flightNumber, setFlightNumber] = useState(user?.flightNumber || '6E 204');
  const [pnr, setPnr] = useState(user?.pnr || '');
  const [emergencyName, setEmergencyName] = useState(user?.emergencyContactName || '');
  const [emergencyPhone, setEmergencyPhone] = useState(user?.emergencyContactPhone || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setGender(user.gender || 'Male');
      setFlightNumber(user.flightNumber || '6E 204');
      setPnr(user.pnr || '');
      setEmergencyName(user.emergencyContactName || '');
      setEmergencyPhone(user.emergencyContactPhone || '');
    }
  }, [user]);

  const loadData = useCallback(async () => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [bRes, pRes, sRes, aRes] = await Promise.all([
        ridesApi.getBookings(),
        paymentsApi.getMyPayments(),
        authApi.getSessions(),
        authApi.getActivity()
      ]);
      setBookings(bRes.bookings || []);
      setPayments(pRes.payments || []);
      setSessions(sRes.sessions || []);
      setActivity(aRes.activity || []);
    } catch (err) {
      showToast(err.message || 'Could not load account history.', 'error');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, showToast]);

  const handleRevokeSession = async (sessionId) => {
    try {
      const res = await authApi.revokeSession(sessionId);
      if (res.revokedCurrent) {
        await refreshSession();
        return;
      }
      showToast('Device session revoked.', 'info');
      loadData();
    } catch (err) {
      showToast(err.message || 'Could not revoke session.', 'error');
    }
  };

  const handleLogoutOtherDevices = async () => {
    try {
      const res = await authApi.logoutAll(true);
      showToast(res.message || 'All other sessions signed out.', 'success');
      loadData();
    } catch (err) {
      showToast(err.message || 'Failed to sign out other sessions.', 'error');
    }
  };

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCancelBooking = async (bookingId) => {
    try {
      await ridesApi.cancelBooking(bookingId);
      showToast('Booking cancelled cleanly.', 'info');
      loadData();
    } catch (err) {
      showToast(err.message || 'Cancellation failed.', 'error');
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateProfile({
        name,
        gender,
        flightNumber,
        pnr,
        emergencyContactName: emergencyName,
        emergencyContactPhone: emergencyPhone
      });
      showToast('Profile & safety preferences saved.', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setSavingPassword(true);
    try {
      await authApi.changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      showToast('Password updated successfully.', 'success');
    } catch (err) {
      showToast(err.message || 'Could not update password.', 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900">My Rides, Billing & Profile</h1>
          <p className="text-xs text-slate-500 mt-1">
            Signed in as <strong className="text-slate-900">{user?.name}</strong> ({user?.email})
          </p>
        </div>

        <div className="flex items-center space-x-1.5 bg-slate-100 border border-slate-200 p-1 rounded-2xl">
          {[
            { id: 'rides', label: 'My Rides', icon: Car },
            { id: 'payments', label: 'Payments & Invoices', icon: Receipt },
            { id: 'profile', label: 'Profile & Security', icon: User }
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition cursor-pointer ${
                  tab === item.id ? 'bg-white text-sky-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-xs text-slate-500">
          Loading your account records...
        </div>
      ) : tab === 'rides' ? (
        <div className="space-y-4">
          {bookings.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-3xl p-10 text-center space-y-3 shadow-sm">
              <Car className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="text-lg font-bold text-slate-900">No Rides Booked Yet</h3>
              <p className="text-xs text-slate-500">Book your first shared airport cab to start saving up to 42%.</p>
              <button
                onClick={() => onNavigate('find-a-ride')}
                className="px-5 py-2.5 bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold rounded-xl cursor-pointer"
              >
                Find a Ride
              </button>
            </div>
          ) : (
            bookings.map((b) => (
              <div
                key={b.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-sm"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-sky-700">{b.id}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                      Flight {b.flightNumber} • PNR {b.pnr}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full uppercase bg-sky-50 text-sky-700 border border-sky-200">
                      {b.status.replace('_', ' ')}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase border ${
                        b.paymentStatus === 'paid'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : b.paymentStatus === 'refunded'
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : 'bg-rose-50 text-rose-700 border-rose-200'
                      }`}
                    >
                      {b.paymentStatus}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-slate-900">
                    {b.airportCode} → {b.destinationName}
                  </h4>
                  <p className="text-xs text-slate-600">
                    Pickup: {b.pool?.pickupBay || 'Pillar P7'} • Boarding OTP:{' '}
                    <span className="font-mono text-slate-900 font-bold">{b.boardingOtp}</span> • Total: ₹{b.totalAmount} (Saved ₹{b.savings})
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {b.status !== 'cancelled' && b.paymentStatus === 'unpaid' && (
                    <button
                      onClick={() => setPayBooking(b)}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl flex items-center space-x-1.5 cursor-pointer"
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      <span>Pay ₹{b.totalAmount}</span>
                    </button>
                  )}

                  {b.payment?.id && b.paymentStatus === 'paid' && (
                    <button
                      onClick={() => setInvoicePaymentId(b.payment.id)}
                      className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-xs font-bold rounded-xl flex items-center space-x-1.5 cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5 text-sky-600" />
                      <span>GST Invoice</span>
                    </button>
                  )}

                  {b.status !== 'cancelled' && !b.rating && (
                    <button
                      onClick={() => setRateBooking(b)}
                      className="px-3.5 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold rounded-xl flex items-center space-x-1 cursor-pointer"
                    >
                      <Star className="w-3.5 h-3.5" />
                      <span>Rate</span>
                    </button>
                  )}

                  {b.status !== 'cancelled' && b.status !== 'completed' && (
                    <button
                      onClick={() => handleCancelBooking(b.id)}
                      className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold rounded-xl flex items-center space-x-1 cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Cancel</span>
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      ) : tab === 'payments' ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 mb-4 flex items-center space-x-2">
            <Receipt className="w-4 h-4 text-emerald-600" />
            <span>Payment & Invoice Ledger</span>
          </h3>

          {payments.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">No payment transactions recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 text-[11px] uppercase">
                    <th className="pb-2.5">Invoice</th>
                    <th className="pb-2.5">Flight & Drop</th>
                    <th className="pb-2.5">Method</th>
                    <th className="pb-2.5">Amount</th>
                    <th className="pb-2.5">Status</th>
                    <th className="pb-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payments.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="py-3 font-mono font-bold text-sky-700">{p.invoice_number}</td>
                      <td className="py-3">
                        <span className="text-slate-900 font-semibold block">{p.flight_number} ({p.pnr})</span>
                        <span className="text-[11px] text-slate-500">{p.destination_name}</span>
                      </td>
                      <td className="py-3 text-slate-700">{p.method_details || p.method}</td>
                      <td className="py-3 font-mono font-bold text-slate-900">₹{p.amount}</td>
                      <td className="py-3">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {p.status}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        {p.status === 'captured' && (
                          <button
                            onClick={() => setInvoicePaymentId(p.id)}
                            className="px-3 py-1 bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 rounded-lg text-[11px] font-bold cursor-pointer"
                          >
                            Invoice
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={handleSaveProfile} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
              <User className="w-4 h-4 text-sky-600" />
              <span>Traveler & Emergency Contact Details</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Gender</label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Default Flight</label>
                <input
                  type="text"
                  value={flightNumber}
                  onChange={(e) => setFlightNumber(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Default PNR</label>
                <input
                  type="text"
                  value={pnr}
                  onChange={(e) => setPnr(e.target.value.toUpperCase())}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 font-mono uppercase"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Emergency Contact Name</label>
                <input
                  type="text"
                  value={emergencyName}
                  onChange={(e) => setEmergencyName(e.target.value)}
                  placeholder="Family / Friend"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Emergency Contact Phone</label>
                <input
                  type="tel"
                  value={emergencyPhone}
                  onChange={(e) => setEmergencyPhone(e.target.value)}
                  placeholder="+91 98200..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="px-5 py-2.5 bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold rounded-xl flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{savingProfile ? 'Saving...' : 'Save Profile'}</span>
            </button>
          </form>

          <form onSubmit={handleChangePassword} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
              <Shield className="w-4 h-4 text-emerald-600" />
              <span>Account Security & Password</span>
            </h3>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Current Password</label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">New Password (min 6 characters)</label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900"
              />
            </div>

            <button
              type="submit"
              disabled={savingPassword}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl cursor-pointer disabled:opacity-50"
            >
              {savingPassword ? 'Updating...' : 'Update Password'}
            </button>
          </form>

          {/* Active Sessions & Devices */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                <Monitor className="w-4 h-4 text-sky-600" />
                <span>Active Sessions ({sessions.length})</span>
              </h3>
              {sessions.length > 1 && (
                <button
                  type="button"
                  onClick={handleLogoutOtherDevices}
                  className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-[11px] font-bold flex items-center space-x-1 cursor-pointer"
                >
                  <LogOut className="w-3 h-3" />
                  <span>Sign Out Others</span>
                </button>
              )}
            </div>

            <div className="space-y-2.5 max-h-64 overflow-y-auto">
              {sessions.map((s) => (
                <div
                  key={s.id}
                  className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center space-x-2">
                      <span className="font-mono font-bold text-slate-800">{s.id}</span>
                      {s.isCurrent && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Current Browser
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">{s.userAgent}</p>
                    <p className="text-[10px] text-slate-400 font-mono">
                      Last active: {s.lastActiveAt} • IP: {s.ipAddress}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRevokeSession(s.id)}
                    className="px-2.5 py-1.5 bg-white hover:bg-rose-50 text-rose-700 border border-slate-200 hover:border-rose-200 rounded-lg text-[11px] font-bold shrink-0 cursor-pointer"
                  >
                    {s.isCurrent ? 'Sign Out' : 'Revoke'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Account Security Activity */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
              <Activity className="w-4 h-4 text-indigo-600" />
              <span>Security & Account Audit Log</span>
            </h3>
            {activity.length === 0 ? (
              <p className="text-xs text-slate-500">No recent activity logged.</p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {activity.map((ev) => (
                  <div
                    key={ev.id}
                    className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-mono font-bold text-sky-700 text-[11px]">{ev.action}</span>
                      {ev.details && <p className="text-[11px] text-slate-600 truncate">{ev.details}</p>}
                    </div>
                    <span className="text-[10px] font-mono text-slate-400 shrink-0">{ev.created_at}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <PaymentModal
        isOpen={Boolean(payBooking)}
        onClose={() => setPayBooking(null)}
        booking={payBooking}
        user={user}
        onPaymentSuccess={() => loadData()}
      />

      <InvoiceModal
        isOpen={Boolean(invoicePaymentId)}
        onClose={() => setInvoicePaymentId(null)}
        paymentId={invoicePaymentId}
      />

      <RatingModal
        isOpen={Boolean(rateBooking)}
        onClose={() => setRateBooking(null)}
        booking={rateBooking}
        activePool={rateBooking?.pool}
        onSubmitRating={() => loadData()}
      />
    </div>
  );
}
