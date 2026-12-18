import React from 'react';
import {
  Plane, Car, Shield, Sparkles, Users, MapPin,
  TrendingDown, CheckCircle, ArrowRight, Star
} from 'lucide-react';
import BookingSearchForm from './BookingSearchForm';

export default function HeroSection({
  onFindRides = () => {},
  selectedAirportId = 'BOM',
  onSelectAirport = () => {},
  isAuthenticated = false,
  onOpenAuthModal = () => {}
}) {
  return (
    <section id="hero" className="relative pt-6 pb-16 lg:pt-12 lg:pb-24 overflow-hidden">
      {/* Background radial atmosphere */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-96 bg-gradient-to-b from-blue-600/15 via-sky-600/5 to-transparent blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          
          {/* Left Column: Headlines & Search Form */}
          <div className="lg:col-span-7 space-y-6">
            {/* Pill Tag */}
            <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-full bg-slate-900 border border-slate-700/80 shadow-lg shadow-sky-950/20">
              <span className="flex h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-xs font-semibold text-slate-300">Live at CSMIA Mumbai T2 & DEL T3</span>
              <span className="text-[11px] font-bold text-sky-400 bg-sky-500/15 px-2 py-0.5 rounded-full">
                Zero Surge Guarantee
              </span>
            </div>

            {/* Main Headline & Subtitle */}
            <div className="space-y-3">
              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white leading-[1.12]">
                Your Airport Ride,{' '}
                <span className="bg-gradient-to-r from-sky-400 via-blue-400 to-indigo-400 bg-clip-text text-transparent">
                  Shared & Affordable.
                </span>
              </h1>
              <p className="text-base sm:text-xl text-slate-300 font-medium max-w-2xl leading-relaxed">
                Find passengers heading your way. Share a taxi. Split the cost.
              </p>
            </div>

            {/* Quick Proof Badges */}
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400 pt-1">
              <div className="flex items-center space-x-1.5">
                <CheckCircle className="w-4 h-4 text-emerald-400" />
                <span className="text-slate-200 font-medium">100% Boarding Pass Verified</span>
              </div>
              <div className="flex items-center space-x-1.5">
                <CheckCircle className="w-4 h-4 text-emerald-400" />
                <span className="text-slate-200 font-medium">Dedicated Pillar P7 Pickup</span>
              </div>
              <div className="flex items-center space-x-1.5">
                <CheckCircle className="w-4 h-4 text-emerald-400" />
                <span className="text-slate-200 font-medium">Save Up to 50%</span>
              </div>
            </div>

            {/* Airport Pickup Search Form */}
            <div className="pt-2">
              <BookingSearchForm
                selectedAirportId={selectedAirportId}
                onSelectAirport={onSelectAirport}
                onFindRides={onFindRides}
                isAuthenticated={isAuthenticated}
                onOpenAuthModal={onOpenAuthModal}
              />
            </div>
          </div>

          {/* Right Column: Large Airport & Taxi Visual */}
          <div className="lg:col-span-5 relative">
            <div className="relative mx-auto max-w-md lg:max-w-none">
              
              {/* Glowing Background Rings */}
              <div className="absolute -inset-4 bg-gradient-to-tr from-sky-500/20 to-indigo-500/20 rounded-3xl blur-2xl opacity-60" />

              {/* Main Visual Card */}
              <div className="relative bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl overflow-hidden space-y-6">
                
                {/* Visual Airport Terminal Banner */}
                <div className="relative h-56 rounded-2xl overflow-hidden border border-slate-800 bg-gradient-to-b from-slate-950 via-slate-900 to-blue-950/60 p-4 flex flex-col justify-between">
                  {/* Background terminal illumination graphic */}
                  <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-600/20 via-sky-900/10 to-transparent" />
                  <div className="absolute -bottom-10 -right-10 w-44 h-44 bg-sky-500/15 rounded-full blur-2xl" />

                  {/* Top Airport Header in Visual */}
                  <div className="relative z-10 flex items-center justify-between">
                    <div className="flex items-center space-x-2 bg-slate-950/80 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-800">
                      <Plane className="w-4 h-4 text-sky-400 -rotate-45" />
                      <span className="text-xs font-bold text-white">CSMIA Terminal 2</span>
                    </div>
                    <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[11px] font-bold px-2.5 py-1 rounded-full flex items-center space-x-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                      <span>Pool Ready</span>
                    </span>
                  </div>

                  {/* Center Taxi & Route Visual Representation */}
                  <div className="relative z-10 text-center py-2">
                    <div className="inline-block relative">
                      {/* Cab Icon Illustration with Glow */}
                      <div className="w-20 h-20 mx-auto rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 p-0.5 shadow-xl shadow-amber-500/25 flex items-center justify-center transform hover:scale-105 transition-transform">
                        <div className="w-full h-full bg-slate-950 rounded-[14px] flex flex-col items-center justify-center">
                          <Car className="w-10 h-10 text-amber-400" />
                          <span className="text-[10px] font-bold text-amber-300 font-mono tracking-wider">TAXI</span>
                        </div>
                      </div>
                      
                      {/* Passenger Match Dots */}
                      <div className="absolute -top-2 -right-3 bg-blue-600 text-white rounded-full p-1 shadow-lg border border-white/40">
                        <Users className="w-3.5 h-3.5" />
                      </div>
                    </div>

                    <div className="mt-3">
                      <div className="text-sm font-bold text-white">Maruti Ertiga (Airport Fleet)</div>
                      <div className="text-xs text-slate-400">Pillar P7 • Bay 4 • Verified Driver Sunil K.</div>
                    </div>
                  </div>

                  {/* Route Corridor Preview Strip */}
                  <div className="relative z-10 bg-slate-950/90 backdrop-blur-md border border-slate-800 rounded-xl px-3 py-2 flex items-center justify-between text-xs">
                    <div className="flex items-center space-x-2">
                      <MapPin className="w-3.5 h-3.5 text-blue-400" />
                      <span className="text-slate-300 font-medium">BOM T2 → Bandra → BKC</span>
                    </div>
                    <span className="text-emerald-400 font-bold">2 Stops</span>
                  </div>
                </div>

                {/* Live Split Calculation Card */}
                <div className="bg-slate-950/70 border border-slate-800/80 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400 font-medium">Ride Fare Breakdown</span>
                    <span className="text-slate-400">3 Flyers Sharing</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="bg-slate-900 border border-slate-800 rounded-xl p-3">
                      <div className="text-[11px] text-slate-400">Standard Solo Taxi</div>
                      <div className="text-lg font-bold text-slate-300 line-through">₹620</div>
                      <div className="text-[10px] text-rose-400 font-medium">Full meter cost</div>
                    </div>

                    <div className="bg-gradient-to-br from-emerald-950/40 to-slate-900 border border-emerald-500/30 rounded-xl p-3">
                      <div className="text-[11px] text-emerald-400 font-semibold flex items-center space-x-1">
                        <TrendingDown className="w-3 h-3" />
                        <span>Your SkyPool Fare</span>
                      </div>
                      <div className="text-2xl font-black text-emerald-400">₹360</div>
                      <div className="text-[10px] text-emerald-300 font-bold">You Save ₹260 (~42%)</div>
                    </div>
                  </div>
                </div>

                {/* Floating Co-Passenger Avatars Preview */}
                <div className="flex items-center justify-between pt-1">
                  <div className="flex items-center space-x-2">
                    <div className="flex -space-x-2">
                      <img
                        className="inline-block h-8 w-8 rounded-full ring-2 ring-slate-900 object-cover"
                        src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80"
                        alt="Passenger 1"
                      />
                      <img
                        className="inline-block h-8 w-8 rounded-full ring-2 ring-slate-900 object-cover"
                        src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80"
                        alt="Passenger 2"
                      />
                      <img
                        className="inline-block h-8 w-8 rounded-full ring-2 ring-slate-900 object-cover"
                        src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=80"
                        alt="Passenger 3"
                      />
                    </div>
                    <div className="text-xs">
                      <div className="text-white font-bold">Same Flight 6E 204</div>
                      <div className="text-slate-400 text-[11px]">3 Co-passengers waiting</div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-1 bg-amber-400/10 text-amber-300 border border-amber-400/20 px-2 py-1 rounded-lg text-xs font-bold">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    <span>4.9 / 5</span>
                  </div>
                </div>

              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
