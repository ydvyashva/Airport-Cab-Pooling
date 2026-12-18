import React from 'react';
import {
  MapPin, Users, Car, CreditCard, ArrowRight,
  CheckCircle2, Sparkles, Navigation, HelpCircle
} from 'lucide-react';

export default function HowItWorksPage({ onNavigate = () => {} }) {
  const steps = [
    {
      number: '01',
      title: 'Choose flight & destination',
      tagline: 'Terminal & Drop Corridor',
      description: 'Select your arriving airport and flight number, confirm your PNR, and pick your city drop-off zone along with baggage counts.',
      icon: MapPin,
      color: 'text-rose-600',
      bgColor: 'bg-rose-50',
      borderColor: 'border-rose-200',
      features: [
        'All major city drop zones supported',
        'Automatic terminal pickup bay mapping',
        'Luggage-aware vehicle matching'
      ]
    },
    {
      number: '02',
      title: 'Match with same-flight flyers',
      tagline: 'Corridor Clustering',
      description: 'SkyPool pairs you with verified travelers landing on your same flight heading in the same direction, bounding detour under 15 minutes.',
      icon: Users,
      color: 'text-sky-600',
      bgColor: 'bg-sky-50',
      borderColor: 'border-sky-200',
      features: [
        'Verified co-flyers from your flight',
        'Minimal detour routing',
        'Optional Women-Only pooling filter'
      ]
    },
    {
      number: '03',
      title: 'Board at Pillar P7 with OTP',
      tagline: 'Zero Taxi Queue',
      description: 'Walk directly to your designated terminal rideshare pillar, verify your 4-digit boarding OTP with your licensed captain, and depart.',
      icon: Car,
      color: 'text-amber-600',
      bgColor: 'bg-amber-50',
      borderColor: 'border-amber-200',
      features: [
        'Skip congested airport cab lines',
        'Commercial permit verified fleet',
        'Live route map & 24/7 SOS Shield'
      ]
    },
    {
      number: '04',
      title: 'Pay securely & get GST invoice',
      tagline: 'Authenticated Checkout',
      description: 'Pay your pre-calculated split share via UPI, Card, or NetBanking with 3DS/UPI verification and instant GST Tax Invoice download.',
      icon: CreditCard,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-50',
      borderColor: 'border-emerald-200',
      features: [
        'Up to 42% cheaper than solo cabs',
        'Zero surge multipliers',
        'Instant downloadable GST invoice'
      ]
    }
  ];

  const faqs = [
    {
      q: 'How is luggage space guaranteed in a shared cab?',
      a: 'During booking you enter your large and cabin bags so SkyPool assigns spacious MPVs/SUVs with sufficient boot space.'
    },
    {
      q: 'How safe is sharing a ride from the airport?',
      a: 'Every user is authenticated, co-passengers are matched on the same flight, and every ride includes 4-digit OTP boarding and 1-tap SOS.'
    },
    {
      q: 'Can I book a Women-Only shared cab?',
      a: 'Yes! Select the Women-Only Pool option when booking to pair exclusively with verified female travelers.'
    },
    {
      q: 'What if I need to cancel my ride?',
      a: 'You can cancel anytime before trip completion from Find a Ride or My Rides & Pay. Paid bookings are refunded automatically.'
    }
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-14">
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-sky-50 border border-sky-200 text-sky-700 text-xs font-bold uppercase tracking-wider">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Step-by-Step Guide</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight">How SkyPool Works</h1>
        <p className="text-slate-600 text-sm sm:text-base">
          From landing at the terminal to your city doorstep in four simple steps.
        </p>
      </div>

      <div className="space-y-6">
        {steps.map((step, idx) => {
          const Icon = step.icon;
          const isEven = idx % 2 === 1;
          return (
            <div
              key={step.number}
              className={`bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm flex flex-col ${
                isEven ? 'lg:flex-row-reverse' : 'lg:flex-row'
              } gap-8 items-center`}
            >
              <div className="flex-1 space-y-3 text-left">
                <div className="flex items-center space-x-3">
                  <span className="text-xs font-mono font-bold px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-sky-700">
                    STEP {step.number}
                  </span>
                  <span className={`text-xs font-bold uppercase tracking-wider ${step.color}`}>{step.tagline}</span>
                </div>

                <h3 className="text-2xl font-extrabold text-slate-900">{step.title}</h3>
                <p className="text-slate-600 text-sm leading-relaxed">{step.description}</p>

                <div className="space-y-1.5 pt-2">
                  {step.features.map((feat, i) => (
                    <div key={i} className="flex items-center space-x-2 text-xs text-slate-700">
                      <CheckCircle2 className={`w-4 h-4 shrink-0 ${step.color}`} />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="w-full lg:w-80 bg-slate-50 rounded-2xl border border-slate-200 p-6 flex flex-col items-center justify-center text-center space-y-3">
                <div className={`w-16 h-16 rounded-2xl ${step.bgColor} border ${step.borderColor} flex items-center justify-center ${step.color}`}>
                  <Icon className="w-8 h-8" />
                </div>
                <div className="text-sm font-bold text-slate-900">Guaranteed &lt; 15 min detour</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Terminal Pickup Guide */}
      <section className="bg-white border border-slate-200 rounded-3xl p-8 space-y-6 shadow-sm">
        <div className="flex items-center space-x-3">
          <div className="p-3 bg-amber-50 border border-amber-200 text-amber-600 rounded-2xl">
            <Navigation className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-slate-900">Airport Pickup Bays</h3>
            <p className="text-xs text-slate-500">Walk straight to your designated terminal pillar</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { city: 'Mumbai CSMIA (BOM)', term: 'Terminal 2', bay: 'Pillar P7 (Arrivals Level 2)', desc: 'Exit Gate 3 after baggage reclaim and follow SkyPool signage to Pillar P7.' },
            { city: 'Delhi IGI (DEL)', term: 'Terminal 3', bay: 'MLCP Level 2, Bay 12', desc: 'Cross over via pedestrian concourse from T3 Arrivals into Multi-Level Car Park.' },
            { city: 'Bengaluru KIA (BLR)', term: 'Terminal 1 & 2', bay: 'Lane 3, Zone D', desc: 'Step outside terminal arrivals towards the designated Rideshare Plaza Zone D.' }
          ].map((hub) => (
            <div key={hub.city} className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900 text-sm">{hub.city}</span>
                <span className="text-[10px] font-bold bg-sky-50 text-sky-700 border border-sky-200 px-2 py-0.5 rounded-full">{hub.term}</span>
              </div>
              <p className="text-xs text-amber-700 font-bold">{hub.bay}</p>
              <p className="text-[11px] text-slate-600 leading-relaxed">{hub.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQs */}
      <section className="space-y-6">
        <h3 className="text-2xl font-bold text-slate-900 text-center">Frequently Asked Questions</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {faqs.map((faq, idx) => (
            <div key={idx} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2 shadow-sm">
              <h4 className="text-sm font-bold text-slate-900 flex items-start space-x-2">
                <HelpCircle className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                <span>{faq.q}</span>
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed pl-6">{faq.a}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="text-center">
        <button
          onClick={() => onNavigate('find-a-ride')}
          className="py-4 px-10 rounded-2xl bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-500 hover:to-blue-500 text-white font-black text-sm inline-flex items-center space-x-2 shadow-lg shadow-sky-600/20 cursor-pointer"
        >
          <span>Find a Ride Now</span>
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
