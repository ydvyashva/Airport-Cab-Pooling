import React from 'react';
import {
  MapPin, Users, Car, CreditCard, ArrowRight,
  ShieldCheck, CheckCircle2, Sparkles, Navigation
} from 'lucide-react';

export default function HowItWorksSection({ onGetStarted = () => {} }) {
  const steps = [
    {
      number: '01',
      title: 'Enter your destination',
      subtitle: 'Set Terminal & Drop Zone',
      description: 'Select your arrival airport terminal and enter where you are heading in the city. We identify high-frequency travel corridors.',
      icon: MapPin,
      iconColor: 'text-rose-400',
      bgColor: 'bg-rose-500/10',
      borderColor: 'border-rose-500/20',
      badge: 'CSMIA T2 / DEL T3 / BLR',
      preview: {
        label: 'Pickup',
        detail: 'CSMIA Terminal 2',
        drop: 'Bandra / BKC Corridor'
      }
    },
    {
      number: '02',
      title: 'Find matching passengers',
      subtitle: 'Same-Flight AI Pairing',
      description: 'Our system groups travelers landing on the same flight heading along your route, ensuring verified co-passengers with zero detour delay.',
      icon: Users,
      iconColor: 'text-sky-400',
      bgColor: 'bg-sky-500/10',
      borderColor: 'border-sky-500/20',
      badge: 'Boarding Pass Verified',
      preview: {
        label: 'Flight Matched',
        detail: 'IndiGo 6E 204 • Gate 42',
        drop: '2 Co-flyers paired'
      }
    },
    {
      number: '03',
      title: 'Book your shared taxi',
      subtitle: 'Dedicated Pillar P7 Pickup',
      description: 'Walk straight out of baggage claim to our reserved airport pickup bay. A pre-verified commercial taxi and driver are ready.',
      icon: Car,
      iconColor: 'text-amber-400',
      bgColor: 'bg-amber-500/10',
      borderColor: 'border-amber-500/20',
      badge: 'Zero Waiting Queue',
      preview: {
        label: 'Vehicle Assigned',
        detail: 'Maruti Ertiga (MH 02 FJ 4819)',
        drop: 'Pillar P7 • Arrivals Level 2'
      }
    },
    {
      number: '04',
      title: 'Split the fare',
      subtitle: 'Transparent Fair Fare Split',
      description: 'Pay only for your share based on distance traveled with automatic UPI or card settlement. Enjoy savings of 40% to 50% every trip.',
      icon: CreditCard,
      iconColor: 'text-emerald-400',
      bgColor: 'bg-emerald-500/10',
      borderColor: 'border-emerald-500/20',
      badge: 'Save ~45% Every Ride',
      preview: {
        label: 'Fare Comparison',
        detail: 'Solo: ₹620 → SkyPool: ₹360',
        drop: 'Direct Instant UPI'
      }
    }
  ];

  return (
    <section id="how-it-works" className="py-20 bg-slate-950/60 border-t border-b border-slate-800/60 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto space-y-3 mb-16">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Effortless 4-Step Process</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
            How SkyPool Works
          </h2>
          <p className="text-slate-400 text-sm sm:text-base leading-relaxed">
            From the moment your flight touches down to your final doorstep in the city,
            SkyPool turns chaotic airport taxi lines into smooth, affordable shared journeys.
          </p>
        </div>

        {/* Steps Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 relative">
          {steps.map((step, idx) => {
            const Icon = step.icon;
            return (
              <div
                key={step.number}
                className="bg-slate-900/90 border border-slate-800 hover:border-slate-700/80 rounded-3xl p-6 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-950/30 group relative overflow-hidden"
              >
                {/* Step Number Watermark */}
                <span className="absolute top-3 right-4 text-4xl font-black text-slate-800/40 select-none group-hover:text-slate-700/50 transition">
                  {step.number}
                </span>

                <div className="space-y-4">
                  {/* Icon & Badge */}
                  <div className="flex items-center justify-between">
                    <div className={`w-12 h-12 rounded-2xl ${step.bgColor} border ${step.borderColor} flex items-center justify-center ${step.iconColor} shadow-md`}>
                      <Icon className="w-6 h-6" />
                    </div>
                  </div>

                  {/* Title & Subtitle */}
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Step {step.number}
                    </span>
                    <h3 className="text-lg font-bold text-white group-hover:text-sky-300 transition">
                      {step.title}
                    </h3>
                    <p className="text-xs font-semibold text-slate-400 mt-0.5">
                      {step.subtitle}
                    </p>
                  </div>

                  {/* Description */}
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {step.description}
                  </p>
                </div>

                {/* Step Mini Preview Widget */}
                <div className="mt-6 pt-4 border-t border-slate-800/80 bg-slate-950/60 -mx-2 -mb-2 p-3 rounded-2xl">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                    {step.preview.label}
                  </div>
                  <div className="text-xs font-bold text-slate-200 truncate">
                    {step.preview.detail}
                  </div>
                  <div className="text-[11px] text-sky-400 font-medium truncate mt-0.5">
                    {step.preview.drop}
                  </div>
                </div>

              </div>
            );
          })}
        </div>

        {/* Bottom CTA / Guarantee Bar */}
        <div className="mt-12 bg-gradient-to-r from-blue-950/40 via-slate-900 to-indigo-950/40 border border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-3 text-left">
            <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-white">Guaranteed Co-Passenger Verification</h4>
              <p className="text-xs text-slate-400">Only flyers arriving on validated flight numbers can enter the matching pool.</p>
            </div>
          </div>

          <button
            onClick={() => {
              const el = document.getElementById('booking-search');
              if (el) el.scrollIntoView({ behavior: 'smooth' });
            }}
            className="px-5 py-2.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs rounded-xl flex items-center space-x-2 transition shadow-lg shadow-sky-500/20 whitespace-nowrap cursor-pointer"
          >
            <span>Book Your Ride Now</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

      </div>
    </section>
  );
}
