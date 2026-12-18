import React, { useState } from 'react';
import {
  Plane, Car, Radio, UserCheck, LogOut, Menu, X, Sparkles, Receipt,
  Shield, LogIn, UserPlus
} from 'lucide-react';

export default function Header({
  activePage = 'home',
  onNavigate = () => {},
  activeFlight = '6E 204',
  isAuthenticated = false,
  user = null,
  onLogout = () => {}
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNav = (page) => {
    setMobileMenuOpen(false);
    onNavigate(page);
  };

  const role = user?.role || 'passenger';
  const roleBadge =
    role === 'admin'
      ? { label: 'Airport Ops Admin', color: 'text-purple-700 bg-purple-50 border-purple-200' }
      : role === 'driver'
      ? { label: 'Verified Driver', color: 'text-amber-700 bg-amber-50 border-amber-200' }
      : { label: 'Verified Flyer', color: 'text-emerald-700 bg-emerald-50 border-emerald-200' };

  const navItems = [
    { id: 'home', label: 'Home' },
    { id: 'find-a-ride', label: 'Find a Ride', icon: Sparkles, highlight: 'sky' },
    { id: 'fleet-makes', label: 'Cab Fleet', icon: Car },
    { id: 'how-it-works', label: 'How It Works' },
    ...(isAuthenticated
      ? [
          { id: 'my-rides', label: 'My Rides & Pay', icon: Receipt },
          { id: 'driver', label: 'Driver Hub', icon: Car, highlight: 'amber' },
          ...(role === 'admin' ? [{ id: 'admin', label: 'Ops Admin', icon: Shield, highlight: 'purple' }] : [])
        ]
      : [])
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 lg:px-8 py-3 shadow-sm">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        {/* Brand */}
        <div className="flex items-center space-x-3">
          <button
            onClick={() => handleNav('home')}
            className="flex items-center space-x-2.5 text-left cursor-pointer group"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-sky-500 to-blue-600 flex items-center justify-center text-white shadow-md shadow-sky-500/20 group-hover:scale-105 transition-transform">
              <Plane className="w-5 h-5 -rotate-45" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xl font-black tracking-tight text-slate-900">
                  Sky<span className="text-sky-600">Pool</span>
                </span>
                <span className="text-[10px] font-bold uppercase bg-sky-50 text-sky-700 border border-sky-200 px-2 py-0.5 rounded-full">
                  Airports
                </span>
              </div>
              <p className="text-[10px] text-slate-500 hidden sm:block">Same-Flight Verified Cab Pooling</p>
            </div>
          </button>

          {isAuthenticated && (
            <div className="hidden xl:flex items-center space-x-2 bg-slate-50 border border-slate-200 px-3 py-1 rounded-full text-xs">
              <Radio className="w-3 h-3 text-emerald-500 animate-pulse" />
              <span className="text-slate-500">Flight:</span>
              <span className="font-semibold text-slate-900 font-mono">{activeFlight || '6E 204'}</span>
            </div>
          )}
        </div>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center space-x-1 bg-slate-100/90 border border-slate-200 p-1 rounded-2xl">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              activePage === item.id || (item.id === 'my-rides' && activePage === 'account');
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer ${
                  isActive
                    ? item.highlight === 'amber'
                      ? 'bg-amber-500 text-white shadow-sm'
                      : item.highlight === 'purple'
                      ? 'bg-purple-600 text-white shadow-sm'
                      : 'bg-sky-600 text-white shadow-sm'
                    : item.highlight === 'sky'
                    ? 'text-sky-700 hover:bg-white'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/80'
                }`}
              >
                {Icon && <Icon className="w-3.5 h-3.5" />}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Auth Controls / User Profile */}
        <div className="flex items-center space-x-2">
          {isAuthenticated && user ? (
            <div className="flex items-center space-x-2 bg-slate-50 border border-slate-200 rounded-xl p-1 pr-2">
              <button
                onClick={() => handleNav('account')}
                title="Account & Security Settings"
                className="flex items-center space-x-2 text-left cursor-pointer hover:opacity-85"
              >
                <img
                  src={user.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
                  alt={user.name}
                  className="w-7 h-7 rounded-lg object-cover border border-slate-200"
                />
                <div className="hidden lg:block text-left text-[11px] leading-tight">
                  <span className="font-bold text-slate-900 block truncate max-w-[115px]">{user.name}</span>
                  <span className={`text-[9px] inline-flex items-center space-x-0.5 px-1.5 rounded border ${roleBadge.color}`}>
                    <UserCheck className="w-2.5 h-2.5" />
                    <span>{roleBadge.label}</span>
                  </span>
                </div>
              </button>
              <button
                onClick={onLogout}
                title="Sign Out"
                className="text-slate-500 hover:text-rose-600 p-1.5 rounded-lg hover:bg-rose-50 transition cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="hidden sm:flex items-center space-x-2">
              <button
                onClick={() => handleNav('login')}
                className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 flex items-center space-x-1.5 transition cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </button>
              <button
                onClick={() => handleNav('register')}
                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white shadow-sm flex items-center space-x-1.5 transition cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Create Account</span>
              </button>
            </div>
          )}

          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-1.5 rounded-xl text-slate-600 bg-slate-100 hover:bg-slate-200 border border-slate-200 transition cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden mt-3 pt-3 border-t border-slate-200 pb-2 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => handleNav(item.id)}
              className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-bold transition ${
                activePage === item.id ? 'bg-sky-600 text-white' : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              {item.label}
            </button>
          ))}
          {!isAuthenticated && (
            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                onClick={() => handleNav('login')}
                className="py-2.5 rounded-xl text-xs font-bold border border-slate-200 text-slate-800 bg-slate-50"
              >
                Sign In
              </button>
              <button
                onClick={() => handleNav('register')}
                className="py-2.5 rounded-xl text-xs font-bold bg-sky-600 text-white"
              >
                Create Account
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
