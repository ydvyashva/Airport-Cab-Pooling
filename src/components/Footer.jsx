import React from 'react';
import { Plane, ShieldCheck, ArrowUpRight, Lock } from 'lucide-react';

export default function Footer({ onNavigate = () => {} }) {
  const handleNav = (page) => {
    onNavigate(page);
  };

  return (
    <footer className="bg-slate-50 border-t border-slate-200 text-slate-600 text-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="lg:col-span-2 space-y-3">
            <div className="flex items-center space-x-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-sky-500 to-blue-600 flex items-center justify-center text-white shadow-sm">
                <Plane className="w-4 h-4 -rotate-45" />
              </div>
              <div>
                <span className="text-lg font-black tracking-tight text-slate-900">
                  Sky<span className="text-sky-600">Pool</span>
                </span>
                <span className="text-[10px] font-bold uppercase bg-sky-50 text-sky-700 border border-sky-200 px-2 py-0.5 rounded-full ml-2">
                  Airports
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed max-w-md">
              Same-Flight Verified Airport Cab Pooling. Connecting travelers landing on the same flight to share licensed airport cabs, cut travel costs by up to 42%, and skip terminal taxi queues.
            </p>

            <div className="pt-1 flex flex-wrap items-center gap-2 text-[11px]">
              <span className="flex items-center space-x-1.5 text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg font-medium">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>DPDP Act 2023 Compliant</span>
              </span>
              <span className="flex items-center space-x-1.5 text-sky-700 bg-sky-50 border border-sky-200 px-2.5 py-1 rounded-lg font-medium">
                <Lock className="w-3.5 h-3.5" />
                <span>Authenticated Payments & GST</span>
              </span>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Explore</h4>
            <ul className="space-y-2">
              <li>
                <button onClick={() => handleNav('home')} className="hover:text-sky-600 transition cursor-pointer">
                  Home
                </button>
              </li>
              <li>
                <button onClick={() => handleNav('find-a-ride')} className="text-sky-600 font-semibold hover:text-sky-700 transition cursor-pointer">
                  Find a Ride
                </button>
              </li>
              <li>
                <button onClick={() => handleNav('fleet-makes')} className="hover:text-sky-600 transition cursor-pointer">
                  Cab Makes & Fleet
                </button>
              </li>
              <li>
                <button onClick={() => handleNav('how-it-works')} className="hover:text-sky-600 transition cursor-pointer">
                  How It Works
                </button>
              </li>
              <li>
                <button onClick={() => handleNav('account')} className="hover:text-sky-600 transition cursor-pointer">
                  Account & Security
                </button>
              </li>
              <li>
                <button onClick={() => handleNav('driver')} className="text-amber-600 hover:text-amber-700 font-semibold flex items-center space-x-1 transition cursor-pointer">
                  <span>Drive with SkyPool</span>
                  <ArrowUpRight className="w-3 h-3" />
                </button>
              </li>
            </ul>
          </div>

          {/* Active Hubs */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Active Hubs</h4>
            <ul className="space-y-2 text-xs">
              <li className="flex items-center space-x-2 text-slate-700">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span>Mumbai CSMIA (BOM T2 & T1)</span>
              </li>
              <li className="flex items-center space-x-2 text-slate-700">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span>Delhi IGI (DEL T3 & T2)</span>
              </li>
              <li className="flex items-center space-x-2 text-slate-700">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span>Bengaluru KIA (BLR T1 & T2)</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-5 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-slate-500">
          <div>© {new Date().getFullYear()} SkyPool Mobility Technologies Pvt. Ltd.</div>
          <div className="flex items-center space-x-4">
            <span>Terms of Service</span>
            <span>•</span>
            <span>Privacy Policy</span>
            <span>•</span>
            <span>Airport Safety Shield</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
