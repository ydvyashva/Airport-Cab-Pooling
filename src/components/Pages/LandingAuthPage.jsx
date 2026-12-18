import React, { useState, useEffect } from 'react';
import {
  Plane, Car, Shield, CheckCircle2, ArrowRight, ArrowLeft,
  User, Mail, Lock, LogIn, UserPlus, KeyRound,
  ShieldCheck, Eye, EyeOff, AlertCircle, ChevronDown
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { VEHICLE_MAKES } from '../../data/mockData';
import { authApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const AIRPORT_TERMINAL_BG = 'https://images.unsplash.com/photo-1570710891163-6d3b5c47248b?w=2500&auto=format&fit=crop&q=95';

const SEEDED_ACCOUNTS = [
  { label: 'Passenger', email: 'aaditya@skypool.in', desc: 'Aaditya Verma (6E 204)' },
  { label: 'Women-Only', email: 'sneha@skypool.in', desc: 'Sneha Patel (Female Flyer)' },
  { label: 'Driver', email: 'driver@skypool.in', desc: 'Rajesh Sharma (Ertiga)' },
  { label: 'Admin Ops', email: 'admin@skypool.in', desc: 'Vikramaditya Rao (Control Room)' }
];

export default function LandingAuthPage({
  initialTab = 'login',
  redirectNotice = '',
  onBackHome = null,
  onLoginSuccess = () => {}
}) {
  const { login, register } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState(initialTab); // 'login' | 'signup' | 'forgot'
  const [showPassword, setShowPassword] = useState(false);

  // Login state
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showDemoAccounts, setShowDemoAccounts] = useState(false);

  // Sign up state
  const [accountType, setAccountType] = useState('passenger');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [gender, setGender] = useState('Male');
  const [flightNumber, setFlightNumber] = useState('6E 204');
  const [pnr, setPnr] = useState('');
  const [vehicleModel, setVehicleModel] = useState('');
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');

  // Forgot password state
  const [resetIdentifier, setResetIdentifier] = useState('');
  const [resetChallenge, setResetChallenge] = useState(null);
  const [resetCode, setResetCode] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setActiveTab(initialTab);
    setError('');
  }, [initialTab]);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      let data;
      if (activeTab === 'login') {
        data = await login(identifier, password);
        showToast(`Welcome back, ${data.user.name}!`, 'success');
      } else {
        data = await register({
          name,
          email,
          phone,
          password: signupPassword,
          gender,
          flightNumber,
          pnr,
          accountType,
          driverDetails:
            accountType === 'driver'
              ? { vehicleModel, vehicleNumber, licenseNumber }
              : null
        });
        showToast(`Account created! Welcome to SkyPool, ${data.user.name}.`, 'success');
      }

      try {
        confetti({ particleCount: 70, spread: 65, origin: { y: 0.6 } });
      } catch {}

      onLoginSuccess(data.user);
    } catch (err) {
      setError(err.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRequestReset = async (e) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      const res = await authApi.forgotPassword(resetIdentifier);
      setResetChallenge(res);
      showToast(`Reset code issued to ${res.maskedTarget}`, 'info');
    } catch (err) {
      setError(err.message || 'Could not initiate password reset.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmReset = async (e) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      const res = await authApi.resetPassword({
        identifier: resetIdentifier,
        code: resetCode,
        newPassword: resetNewPassword
      });
      showToast(res.message || 'Password reset! Sign in with your new password.', 'success');
      setIdentifier(resetIdentifier);
      setPassword('');
      setResetChallenge(null);
      setResetCode('');
      setResetNewPassword('');
      setActiveTab('login');
    } catch (err) {
      setError(err.message || 'Could not reset password.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col justify-between overflow-hidden font-sans bg-sky-50">
      <div className="absolute inset-0 z-0">
        <img
          src={AIRPORT_TERMINAL_BG}
          alt="International Airport Terminal"
          className="w-full h-full object-cover object-center opacity-20"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-sky-50/90 via-white/85 to-indigo-50/90" />
      </div>

      {/* Top Header */}
      <header className="relative z-20 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          {onBackHome && (
            <button
              type="button"
              onClick={onBackHome}
              className="bg-white/95 hover:bg-white border border-slate-200 px-3.5 py-2.5 rounded-2xl text-xs font-bold text-slate-700 flex items-center space-x-1.5 shadow-sm transition cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Home</span>
            </button>
          )}
          <div className="flex items-center space-x-3 bg-white/95 backdrop-blur-xl px-4 py-2 rounded-2xl border border-slate-200 shadow-sm">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-sky-500 to-blue-600 flex items-center justify-center text-white shadow-sm">
              <Plane className="w-5 h-5 -rotate-45" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xl font-black tracking-tight text-slate-900">
                  Sky<span className="text-sky-600">Pool</span>
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider bg-sky-50 text-sky-700 border border-sky-200 px-2 py-0.5 rounded-full">
                  Airport Cabs
                </span>
              </div>
              <p className="text-[10px] text-slate-500 font-semibold hidden sm:block">
                Same-Flight Verified Cab Pooling
              </p>
            </div>
          </div>
        </div>

        <div className="hidden sm:flex items-center space-x-2 bg-white/95 border border-slate-200 px-3.5 py-2 rounded-xl text-xs text-slate-700 font-semibold shadow-sm">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          <span>Mumbai T2 • Delhi T3 • Bengaluru T1</span>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-10 my-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Info Column */}
          <div className="lg:col-span-7 space-y-6 text-left">
            <div className="inline-flex items-center space-x-2.5 px-4 py-1.5 rounded-full bg-white border border-sky-200 shadow-sm">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <Car className="w-4 h-4 text-sky-600" />
              <span className="text-xs font-bold text-slate-800">
                Verified Airport Cabs at Dedicated Pickup Bays
              </span>
              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                ZERO SURGE
              </span>
            </div>

            <div className="space-y-3">
              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-slate-900 leading-[1.12]">
                Landed at the Airport? <br />
                <span className="bg-gradient-to-r from-sky-600 via-blue-600 to-indigo-600 bg-clip-text text-transparent">
                  Share Your Cab & Save 42%.
                </span>
              </h1>
              <p className="text-base sm:text-lg text-slate-600 font-medium max-w-xl leading-relaxed">
                Pair with verified travelers from your same flight heading along your corridor. Skip taxi queues, coordinate with your cab group, and pay securely with GST invoices.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {VEHICLE_MAKES.slice(0, 4).map((mk) => (
                <div
                  key={mk.id}
                  className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-800 shadow-sm"
                >
                  <span className="w-2 h-2 rounded-full bg-sky-500" />
                  <span>{mk.brand}</span>
                  <span className="text-slate-500 font-medium">{mk.model.split(' ')[0]}</span>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="flex items-center space-x-3 bg-white border border-slate-200 rounded-2xl p-3.5 shadow-sm">
                <div className="p-2.5 bg-emerald-50 rounded-xl border border-emerald-200">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                </div>
                <div className="text-xs">
                  <div className="text-slate-900 font-bold">Real HttpOnly Sessions</div>
                  <div className="text-slate-500">Multi-device revoke & RBAC</div>
                </div>
              </div>

              <div className="flex items-center space-x-3 bg-white border border-slate-200 rounded-2xl p-3.5 shadow-sm">
                <div className="p-2.5 bg-sky-50 rounded-xl border border-sky-200">
                  <ShieldCheck className="w-5 h-5 text-sky-600" />
                </div>
                <div className="text-xs">
                  <div className="text-slate-900 font-bold">Authenticated Checkout</div>
                  <div className="text-slate-500">UPI, Card 3DS, NetBanking & GST</div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Auth Card */}
          <div className="lg:col-span-5">
            <div className="mx-auto max-w-md w-full bg-white border border-slate-200 rounded-3xl p-6 sm:p-7 shadow-xl shadow-sky-900/5 space-y-5">
              {redirectNotice && (
                <div className="bg-sky-50 border border-sky-200 text-sky-800 px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center space-x-2">
                  <ShieldCheck className="w-4 h-4 text-sky-600 shrink-0" />
                  <span>{redirectNotice}</span>
                </div>
              )}

              <div className="flex items-center space-x-3">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-sky-500 to-blue-600 flex items-center justify-center text-white shadow-md shadow-sky-500/20">
                  {activeTab === 'login' ? (
                    <LogIn className="w-5 h-5" />
                  ) : activeTab === 'signup' ? (
                    <UserPlus className="w-5 h-5" />
                  ) : (
                    <KeyRound className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">
                    {activeTab === 'login'
                      ? 'Sign In to SkyPool'
                      : activeTab === 'signup'
                      ? 'Create Your Account'
                      : 'Reset Your Password'}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {activeTab === 'login'
                      ? 'Sign in with your registered email or mobile'
                      : activeTab === 'signup'
                      ? 'Join verified flyers or apply as a driver partner'
                      : 'Verify your identity via 6-digit reset OTP'}
                  </p>
                </div>
              </div>

              {activeTab !== 'forgot' && (
                <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 border border-slate-200 rounded-2xl">
                  <button
                    type="button"
                    onClick={() => { setActiveTab('login'); setError(''); }}
                    className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 transition cursor-pointer ${
                      activeTab === 'login'
                        ? 'bg-white text-sky-700 shadow-sm border border-slate-200'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Sign In</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setActiveTab('signup'); setError(''); }}
                    className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 transition cursor-pointer ${
                      activeTab === 'signup'
                        ? 'bg-white text-sky-700 shadow-sm border border-slate-200'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Create Account</span>
                  </button>
                </div>
              )}

              {error && (
                <div className="bg-rose-50 border border-rose-200 text-rose-700 px-3.5 py-2.5 rounded-xl text-xs font-medium flex items-start space-x-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
                  <span>{error}</span>
                </div>
              )}

              {activeTab === 'forgot' ? (
                !resetChallenge ? (
                  <form onSubmit={handleRequestReset} className="space-y-3.5">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Registered Email or Mobile Number
                      </label>
                      <input
                        type="text"
                        required
                        value={resetIdentifier}
                        onChange={(e) => setResetIdentifier(e.target.value)}
                        placeholder="you@example.com or +91 98200 12345"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-medium focus:bg-white focus:ring-2 focus:ring-sky-500 focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full py-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs cursor-pointer disabled:opacity-50"
                    >
                      {isSubmitting ? 'Issuing Reset Code...' : 'Send 6-Digit Reset OTP'}
                    </button>
                    <button
                      type="button"
                      onClick={() => { setActiveTab('login'); setError(''); }}
                      className="w-full py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                    >
                      ← Back to Sign In
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleConfirmReset} className="space-y-3.5">
                    <div className="bg-sky-50 border border-sky-200 rounded-xl p-3 text-xs text-sky-900 space-y-1">
                      <p className="font-semibold">
                        Reset OTP issued for <strong>{resetChallenge.maskedTarget}</strong> (expires in {resetChallenge.expiresInMinutes} mins).
                      </p>
                      {resetChallenge.verificationPreview && (
                        <p className="font-mono text-sky-700 font-bold">
                          Local Dev OTP Preview: {resetChallenge.verificationPreview}
                        </p>
                      )}
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">6-Digit OTP</label>
                      <input
                        type="text"
                        required
                        maxLength={6}
                        value={resetCode}
                        onChange={(e) => setResetCode(e.target.value.replace(/\D/g, ''))}
                        placeholder="Enter 6-digit OTP"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-mono font-bold tracking-widest text-slate-900 focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">New Password (min 6 chars)</label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={resetNewPassword}
                        onChange={(e) => setResetNewPassword(e.target.value)}
                        placeholder="Create a new password"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer disabled:opacity-50"
                    >
                      {isSubmitting ? 'Resetting Password...' : 'Verify OTP & Update Password'}
                    </button>
                    <button
                      type="button"
                      onClick={() => { setResetChallenge(null); setActiveTab('login'); setError(''); }}
                      className="w-full py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </form>
                )
              ) : (
                <form onSubmit={handleAuthSubmit} className="space-y-3.5">
                  {activeTab === 'login' ? (
                    <>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Email Address or Mobile Number
                        </label>
                        <div className="relative">
                          <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                          <input
                            type="text"
                            required
                            value={identifier}
                            onChange={(e) => setIdentifier(e.target.value)}
                            placeholder="you@example.com or +91 98200 12345"
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-3 py-2.5 text-xs text-slate-900 font-medium focus:bg-white focus:ring-2 focus:ring-sky-500 focus:border-sky-500 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="block text-xs font-bold text-slate-700">Password</label>
                          <button
                            type="button"
                            onClick={() => { setActiveTab('forgot'); setResetIdentifier(identifier); setError(''); }}
                            className="text-[11px] font-bold text-sky-600 hover:text-sky-700 cursor-pointer"
                          >
                            Forgot password?
                          </button>
                        </div>
                        <div className="relative">
                          <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                          <input
                            type={showPassword ? 'text' : 'password'}
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Enter your password"
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-10 py-2.5 text-xs text-slate-900 font-medium focus:bg-white focus:ring-2 focus:ring-sky-500 focus:border-sky-500 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                          >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setAccountType('passenger')}
                          className={`py-2 px-3 rounded-xl border text-xs font-bold transition cursor-pointer ${
                            accountType === 'passenger'
                              ? 'bg-sky-50 border-sky-400 text-sky-700'
                              : 'bg-slate-50 border-slate-200 text-slate-600'
                          }`}
                        >
                          Flyer / Traveler
                        </button>
                        <button
                          type="button"
                          onClick={() => setAccountType('driver')}
                          className={`py-2 px-3 rounded-xl border text-xs font-bold transition cursor-pointer ${
                            accountType === 'driver'
                              ? 'bg-amber-50 border-amber-400 text-amber-800'
                              : 'bg-slate-50 border-slate-200 text-slate-600'
                          }`}
                        >
                          Driver Partner (KYC)
                        </button>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Full Name</label>
                        <div className="relative">
                          <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                          <input
                            type="text"
                            required
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Full name as on ID / boarding pass"
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-3 py-2.5 text-xs text-slate-900 font-medium focus:bg-white focus:ring-2 focus:ring-sky-500 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Email</label>
                          <input
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="you@domain.com"
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-900 font-medium focus:bg-white focus:ring-2 focus:ring-sky-500 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Mobile Number</label>
                          <input
                            type="tel"
                            required
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="+91 98200 11223"
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-900 font-medium focus:bg-white focus:ring-2 focus:ring-sky-500 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Password (min 6 characters)</label>
                        <div className="relative">
                          <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                          <input
                            type={showPassword ? 'text' : 'password'}
                            required
                            minLength={6}
                            value={signupPassword}
                            onChange={(e) => setSignupPassword(e.target.value)}
                            placeholder="Create a secure password"
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-10 py-2.5 text-xs text-slate-900 font-medium focus:bg-white focus:ring-2 focus:ring-sky-500 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                          >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      {accountType === 'passenger' ? (
                        <div className="grid grid-cols-3 gap-2">
                          <div>
                            <label className="block text-[11px] font-bold text-slate-700 mb-1">Gender</label>
                            <select
                              value={gender}
                              onChange={(e) => setGender(e.target.value)}
                              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2 py-2.5 text-xs text-slate-900 font-medium focus:bg-white focus:outline-none"
                            >
                              <option value="Male">Male</option>
                              <option value="Female">Female</option>
                              <option value="Other">Other</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-slate-700 mb-1">Flight</label>
                            <input
                              type="text"
                              value={flightNumber}
                              onChange={(e) => setFlightNumber(e.target.value)}
                              placeholder="6E 204"
                              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2.5 text-xs text-slate-900 font-mono uppercase focus:bg-white focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-slate-700 mb-1">PNR (Opt.)</label>
                            <input
                              type="text"
                              value={pnr}
                              onChange={(e) => setPnr(e.target.value.toUpperCase())}
                              placeholder="6E99XP"
                              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2.5 text-xs text-slate-900 font-mono uppercase focus:bg-white focus:outline-none"
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="bg-amber-50/60 border border-amber-200 rounded-2xl p-3 space-y-2">
                          <p className="text-[11px] font-bold text-amber-800">
                            Driver KYC Details (reviewed by Airport Ops)
                          </p>
                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="text"
                              required
                              value={vehicleModel}
                              onChange={(e) => setVehicleModel(e.target.value)}
                              placeholder="Vehicle (e.g. Ertiga)"
                              className="bg-white border border-amber-200 rounded-xl px-2.5 py-2 text-xs text-slate-900"
                            />
                            <input
                              type="text"
                              required
                              value={vehicleNumber}
                              onChange={(e) => setVehicleNumber(e.target.value.toUpperCase())}
                              placeholder="Plate (MH 02 AB 1234)"
                              className="bg-white border border-amber-200 rounded-xl px-2.5 py-2 text-xs text-slate-900 font-mono uppercase"
                            />
                          </div>
                          <input
                            type="text"
                            required
                            value={licenseNumber}
                            onChange={(e) => setLicenseNumber(e.target.value.toUpperCase())}
                            placeholder="Commercial DL (e.g. DL-MH0220210045)"
                            className="w-full bg-white border border-amber-200 rounded-xl px-2.5 py-2 text-xs text-slate-900 font-mono uppercase"
                          />
                        </div>
                      )}
                    </>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-3.5 rounded-xl bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-500 hover:to-blue-500 text-white font-bold text-sm flex items-center justify-center space-x-2 shadow-lg shadow-sky-600/20 transition cursor-pointer disabled:opacity-50"
                  >
                    <span>
                      {isSubmitting
                        ? 'Please wait...'
                        : activeTab === 'login'
                        ? 'Sign In'
                        : accountType === 'driver'
                        ? 'Create Account & Submit KYC'
                        : 'Create Account'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              )}

              {activeTab === 'login' && (
                <div className="pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowDemoAccounts(!showDemoAccounts)}
                    className="w-full flex items-center justify-between text-[11px] font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    <span>Seeded Role Accounts (Password: SkyPool@2026)</span>
                    <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showDemoAccounts ? 'rotate-180' : ''}`} />
                  </button>
                  {showDemoAccounts && (
                    <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                      {SEEDED_ACCOUNTS.map((acc) => (
                        <button
                          key={acc.email}
                          type="button"
                          onClick={() => {
                            setIdentifier(acc.email);
                            setPassword('SkyPool@2026');
                          }}
                          className="text-left p-2 rounded-xl bg-slate-50 hover:bg-sky-50 border border-slate-200 hover:border-sky-200 transition cursor-pointer"
                        >
                          <span className="text-[10px] font-extrabold text-sky-700 uppercase block">{acc.label}</span>
                          <span className="text-[11px] font-semibold text-slate-800 block truncate">{acc.desc}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Bottom Strip */}
      <footer className="relative z-20 w-full border-t border-slate-200 bg-white/90 backdrop-blur-xl py-3.5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2.5 text-xs text-slate-600 font-semibold">
          <div className="flex items-center space-x-2">
            <Shield className="w-4 h-4 text-emerald-600" />
            <span>DPDP Act 2023 Compliant • Encrypted Authentication & Verified Payments</span>
          </div>
          <div className="flex items-center space-x-4 text-slate-500">
            <span>Dedicated Terminal Bays</span>
            <span>24/7 SOS Shield</span>
            <span>Instant GST Invoices</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
